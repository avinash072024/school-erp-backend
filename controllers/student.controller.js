const { z } = require('zod');
const Student = require('../models/Student.model');
const { ApiError, sendSuccess } = require('../utils/apiResponse');

const createStudentSchema = z.object({
    admissionNo: z.string().min(1),
    firstName: z.string().min(1),
    lastName: z.string().min(1),
    gender: z.enum(['Male', 'Female', 'Other']),
    dateOfBirth: z.string().optional(),
    className: z.string().min(1),
    section: z.string().min(1),
    guardianName: z.string().optional(),
    guardianPhone: z.string().optional(),
    transportRouteId: z.string().optional(),
});

const listStudents = async (req, res, next) => {
    try {
        const page = Math.max(1, Number(req.query.page) || 1);
        const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 20));
        const filter = { tenantId: req.tenantId };

        if (req.query.className) filter.className = req.query.className;
        if (req.query.section) filter.section = req.query.section;
        if (req.query.search) {
            const regex = new RegExp(req.query.search.trim(), 'i');
            filter.$or = [{ firstName: regex }, { lastName: regex }, { admissionNo: regex }];
        }

        const [students, total] = await Promise.all([
            Student.find(filter)
                .sort({ createdAt: -1 })
                .skip((page - 1) * limit)
                .limit(limit),
            Student.countDocuments(filter),
        ]);

        return sendSuccess(res, {
            data: students,
            meta: { page, limit, total, totalPages: Math.ceil(total / limit) },
        });
    } catch (err) {
        next(err);
    }
};

const getStudentById = async (req, res, next) => {
    try {
        const student = await Student.findOne({ _id: req.params.id, tenantId: req.tenantId });
        if (!student) return next(new ApiError(404, 'Student not found'));
        return sendSuccess(res, { data: student });
    } catch (err) {
        next(err);
    }
};

const createStudent = async (req, res, next) => {
    try {
        const parsed = createStudentSchema.parse(req.body);
        const student = await Student.create({
            ...parsed,
            tenantId: req.tenantId,
            dateOfBirth: parsed.dateOfBirth ? new Date(parsed.dateOfBirth) : undefined,
        });
        return sendSuccess(res, { statusCode: 201, message: 'Student enrolled', data: student });
    } catch (err) {
        next(err);
    }
};

const updateStudent = async (req, res, next) => {
    try {
        const parsed = createStudentSchema.partial().parse(req.body);
        const student = await Student.findOneAndUpdate(
            { _id: req.params.id, tenantId: req.tenantId },
            parsed,
            { new: true, runValidators: true }
        );
        if (!student) return next(new ApiError(404, 'Student not found'));
        return sendSuccess(res, { message: 'Student updated', data: student });
    } catch (err) {
        next(err);
    }
};

const deleteStudent = async (req, res, next) => {
    try {
        const student = await Student.findOneAndDelete({ _id: req.params.id, tenantId: req.tenantId });
        if (!student) return next(new ApiError(404, 'Student not found'));
        return sendSuccess(res, { message: 'Student deleted' });
    } catch (err) {
        next(err);
    }
};

module.exports = {
    listStudents,
    getStudentById,
    createStudent,
    updateStudent,
    deleteStudent,
};