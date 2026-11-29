const { z } = require('zod');
const Attendance = require('../models/Attendance.model');
const Student = require('../models/Student.model');
const { getIO } = require('../config/socket');
const { sendSuccess } = require('../utils/apiResponse');

const markAttendanceSchema = z.object({
    className: z.string().min(1),
    section: z.string().min(1),
    date: z.string().min(1),
    records: z.array(
        z.object({
            studentId: z.string().min(1),
            status: z.enum(['PRESENT', 'ABSENT', 'LATE', 'EXCUSED']),
            remarks: z.string().optional(),
        })
    ),
});

const markAttendance = async (req, res, next) => {
    try {
        const parsed = markAttendanceSchema.parse(req.body);
        const normalizedDate = new Date(parsed.date);
        normalizedDate.setUTCHours(0, 0, 0, 0);

        const attendance = await Attendance.findOneAndUpdate(
            {
                tenantId: req.tenantId,
                className: parsed.className,
                section: parsed.section,
                date: normalizedDate,
            },
            {
                tenantId: req.tenantId,
                className: parsed.className,
                section: parsed.section,
                date: normalizedDate,
                markedBy: req.user._id,
                records: parsed.records,
            },
            { upsert: true, new: true, runValidators: true }
        );

        // Notify parents & tenant dashboard via Socket.io
        try {
            const io = getIO();
            io.to(`tenant:${req.tenantId}`).emit('attendance:updated', {
                className: parsed.className,
                section: parsed.section,
                date: normalizedDate,
                totalMarked: parsed.records.length,
            });

            const students = await Student.find({
                _id: { $in: parsed.records.map((r) => r.studentId) },
                parentUserId: { $exists: true, $ne: null },
            });

            const statusMap = new Map(parsed.records.map((r) => [r.studentId, r.status]));
            for (const stu of students) {
                io.to(`user:${stu.parentUserId}`).emit('notification:new', {
                    type: 'ATTENDANCE',
                    title: 'Daily Attendance Update',
                    message: `${stu.firstName} ${stu.lastName} marked ${statusMap.get(stu._id.toString())}`,
                    createdAt: new Date(),
                });
            }
        } catch (_) {
            // Ignore socket emit errors if socket isn't active in tests
        }

        return sendSuccess(res, { statusCode: 201, message: 'Attendance saved', data: attendance });
    } catch (err) {
        next(err);
    }
};

const getAttendance = async (req, res, next) => {
    try {
        const filter = { tenantId: req.tenantId };
        if (req.query.className) filter.className = req.query.className;
        if (req.query.section) filter.section = req.query.section;
        if (req.query.date) {
            const d = new Date(req.query.date);
            d.setUTCHours(0, 0, 0, 0);
            filter.date = d;
        }

        const sheets = await Attendance.find(filter)
            .populate('records.studentId', 'firstName lastName admissionNo')
            .sort({ date: -1 });

        return sendSuccess(res, { data: sheets });
    } catch (err) {
        next(err);
    }
};

module.exports = { markAttendance, getAttendance };