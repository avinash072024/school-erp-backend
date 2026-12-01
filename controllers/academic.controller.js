const { z } = require('zod');
const Subject = require('../models/Subject.model');
const Exam = require('../models/Exam.model');
const ExamResult = require('../models/ExamResult.model');
const Student = require('../models/Student.model');
const { getIO } = require('../config/socket');
const { ApiError, sendSuccess } = require('../utils/apiResponse');

const subjectSchema = z.object({
    name: z.string().min(1),
    code: z.string().min(1),
    className: z.string().min(1),
    maxMarks: z.number().positive().default(100),
    passMarks: z.number().min(0).default(35),
    teacherId: z.string().optional(),
});

const examSchema = z.object({
    title: z.string().min(1),
    academicYear: z.string().min(1),
    className: z.string().min(1),
    section: z.string().optional(),
    startDate: z.string().min(1),
    endDate: z.string().min(1),
    isPublished: z.boolean().optional(),
});

const bulkMarksSchema = z.object({
    examId: z.string().min(1),
    subjectId: z.string().min(1),
    entries: z
        .array(
            z.object({
                studentId: z.string().min(1),
                marksObtained: z.number().min(0),
                remarks: z.string().optional(),
            })
        )
        .min(1),
});

const computeGrade = (obtained, maxMarks, passMarks) => {
    const pct = (obtained / maxMarks) * 100;
    const isPassed = obtained >= passMarks;
    let grade = 'F';
    if (!isPassed) grade = 'F';
    else if (pct >= 90) grade = 'A+';
    else if (pct >= 80) grade = 'A';
    else if (pct >= 70) grade = 'B+';
    else if (pct >= 60) grade = 'B';
    else if (pct >= 50) grade = 'C';
    else grade = 'D';
    return { grade, isPassed };
};

// --- SUBJECTS ---
const listSubjects = async (req, res, next) => {
    try {
        const filter = { tenantId: req.tenantId };
        if (req.query.className) filter.className = req.query.className;

        const subjects = await Subject.find(filter)
            .populate('teacherId', 'name email')
            .sort({ className: 1, name: 1 });

        return sendSuccess(res, { data: subjects });
    } catch (err) {
        next(err);
    }
};

const createSubject = async (req, res, next) => {
    try {
        const parsed = subjectSchema.parse(req.body);
        const subject = await Subject.create({
            ...parsed,
            tenantId: req.tenantId,
            code: parsed.code.toUpperCase(),
        });
        return sendSuccess(res, { statusCode: 201, message: 'Subject created', data: subject });
    } catch (err) {
        next(err);
    }
};

// --- EXAMS ---
const listExams = async (req, res, next) => {
    try {
        const filter = { tenantId: req.tenantId };
        if (req.query.className) filter.className = req.query.className;
        if (req.user.role === 'PARENT') filter.isPublished = true;

        const exams = await Exam.find(filter).sort({ startDate: -1 });
        return sendSuccess(res, { data: exams });
    } catch (err) {
        next(err);
    }
};

const createExam = async (req, res, next) => {
    try {
        const parsed = examSchema.parse(req.body);
        const exam = await Exam.create({
            ...parsed,
            tenantId: req.tenantId,
            startDate: new Date(parsed.startDate),
            endDate: new Date(parsed.endDate),
        });
        return sendSuccess(res, { statusCode: 201, message: 'Exam scheduled', data: exam });
    } catch (err) {
        next(err);
    }
};

const togglePublishExam = async (req, res, next) => {
    try {
        const exam = await Exam.findOne({ _id: req.params.id, tenantId: req.tenantId });
        if (!exam) return next(new ApiError(404, 'Exam not found'));

        exam.isPublished = !exam.isPublished;
        await exam.save();

        if (exam.isPublished) {
            try {
                const io = getIO();
                io.to(`tenant:${req.tenantId}`).emit('notification:new', {
                    type: 'EXAM_RESULT',
                    title: 'Exam Results Published',
                    message: `${exam.title} (${exam.className}) results are now available.`,
                    createdAt: new Date(),
                });
            } catch (_) { }
        }

        return sendSuccess(res, {
            message: exam.isPublished ? 'Exam results published' : 'Exam unpublished',
            data: exam,
        });
    } catch (err) {
        next(err);
    }
};

// --- MARKS & REPORT CARDS ---
const submitBulkMarks = async (req, res, next) => {
    try {
        const { examId, subjectId, entries } = bulkMarksSchema.parse(req.body);

        const [exam, subject] = await Promise.all([
            Exam.findOne({ _id: examId, tenantId: req.tenantId }),
            Subject.findOne({ _id: subjectId, tenantId: req.tenantId }),
        ]);

        if (!exam) return next(new ApiError(404, 'Exam not found'));
        if (!subject) return next(new ApiError(404, 'Subject not found'));

        const ops = entries.map((entry) => {
            if (entry.marksObtained > subject.maxMarks) {
                throw new ApiError(400, `Marks cannot exceed maxMarks (${subject.maxMarks})`);
            }
            const { grade, isPassed } = computeGrade(
                entry.marksObtained,
                subject.maxMarks,
                subject.passMarks
            );

            return {
                updateOne: {
                    filter: {
                        tenantId: req.tenantId,
                        examId: exam._id,
                        studentId: entry.studentId,
                        subjectId: subject._id,
                    },
                    update: {
                        $set: {
                            tenantId: req.tenantId,
                            examId: exam._id,
                            studentId: entry.studentId,
                            subjectId: subject._id,
                            marksObtained: entry.marksObtained,
                            maxMarks: subject.maxMarks,
                            grade,
                            isPassed,
                            remarks: entry.remarks || '',
                            evaluatedBy: req.user._id,
                        },
                    },
                    upsert: true,
                },
            };
        });

        await ExamResult.bulkWrite(ops);
        return sendSuccess(res, { statusCode: 201, message: 'Marks saved successfully' });
    } catch (err) {
        next(err);
    }
};

const getExamResults = async (req, res, next) => {
    try {
        const filter = { tenantId: req.tenantId };
        if (req.query.examId) filter.examId = req.query.examId;
        if (req.query.subjectId) filter.subjectId = req.query.subjectId;
        if (req.query.studentId) filter.studentId = req.query.studentId;

        // Parents can only view results for their own linked children on published exams
        if (req.user.role === 'PARENT') {
            const children = await Student.find({
                tenantId: req.tenantId,
                parentUserId: req.user._id,
            }).select('_id');
            const childIds = children.map((c) => c._id);
            filter.studentId = req.query.studentId
                ? childIds.find((id) => id.toString() === req.query.studentId) || null
                : { $in: childIds };
        }

        const results = await ExamResult.find(filter)
            .populate('studentId', 'firstName lastName admissionNo className section')
            .populate('subjectId', 'name code maxMarks passMarks')
            .populate('examId', 'title academicYear isPublished')
            .sort({ createdAt: -1 });

        const visibleResults =
            req.user.role === 'PARENT'
                ? results.filter((r) => r.examId && r.examId.isPublished)
                : results;

        return sendSuccess(res, { data: visibleResults });
    } catch (err) {
        next(err);
    }
};

module.exports = {
    listSubjects,
    createSubject,
    listExams,
    createExam,
    togglePublishExam,
    submitBulkMarks,
    getExamResults,
};