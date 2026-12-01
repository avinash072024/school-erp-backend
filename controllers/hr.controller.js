const { z } = require('zod');
const StaffProfile = require('../models/StaffProfile.model');
const LeaveRequest = require('../models/LeaveRequest.model');
const Payroll = require('../models/Payroll.model');
const { getIO } = require('../config/socket');
const { ApiError, sendSuccess } = require('../utils/apiResponse');

const staffProfileSchema = z.object({
    userId: z.string().min(1),
    employeeCode: z.string().min(1),
    department: z.string().min(1),
    designation: z.string().min(1),
    joiningDate: z.string().optional(),
    basicSalary: z.number().min(0),
    allowances: z.number().min(0).default(0),
    deductions: z.number().min(0).default(0),
    bankAccountNo: z.string().optional(),
});

const leaveSchema = z.object({
    leaveType: z.enum(['CASUAL', 'SICK', 'EARNED', 'UNPAID']),
    startDate: z.string().min(1),
    endDate: z.string().min(1),
    days: z.number().positive(),
    reason: z.string().min(2),
});

const generatePayrollSchema = z.object({
    month: z.string().regex(/^\d{4}-\d{2}$/, 'Month must be in YYYY-MM format'),
});

// --- STAFF PROFILES ---
const listStaffProfiles = async (req, res, next) => {
    try {
        const filter = { tenantId: req.tenantId };
        if (!['SUPER_ADMIN', 'SCHOOL_ADMIN'].includes(req.user.role)) {
            filter.userId = req.user._id;
        }

        const profiles = await StaffProfile.find(filter)
            .populate('userId', 'name email phone role')
            .sort({ employeeCode: 1 });

        return sendSuccess(res, { data: profiles });
    } catch (err) {
        next(err);
    }
};

const upsertStaffProfile = async (req, res, next) => {
    try {
        const parsed = staffProfileSchema.parse(req.body);
        const profile = await StaffProfile.findOneAndUpdate(
            { tenantId: req.tenantId, userId: parsed.userId },
            {
                ...parsed,
                tenantId: req.tenantId,
                employeeCode: parsed.employeeCode.toUpperCase(),
                joiningDate: parsed.joiningDate ? new Date(parsed.joiningDate) : new Date(),
            },
            { upsert: true, new: true, runValidators: true }
        ).populate('userId', 'name email phone role');

        return sendSuccess(res, { statusCode: 201, message: 'Staff profile saved', data: profile });
    } catch (err) {
        next(err);
    }
};

// --- LEAVE REQUESTS ---
const listLeaves = async (req, res, next) => {
    try {
        const filter = { tenantId: req.tenantId };
        if (!['SUPER_ADMIN', 'SCHOOL_ADMIN'].includes(req.user.role)) {
            filter.userId = req.user._id;
        } else if (req.query.status) {
            filter.status = req.query.status;
        }

        const leaves = await LeaveRequest.find(filter)
            .populate('userId', 'name email role')
            .populate('reviewedBy', 'name')
            .sort({ createdAt: -1 });

        return sendSuccess(res, { data: leaves });
    } catch (err) {
        next(err);
    }
};

const applyLeave = async (req, res, next) => {
    try {
        const parsed = leaveSchema.parse(req.body);
        const leave = await LeaveRequest.create({
            ...parsed,
            tenantId: req.tenantId,
            userId: req.user._id,
            startDate: new Date(parsed.startDate),
            endDate: new Date(parsed.endDate),
        });

        try {
            const io = getIO();
            io.to(`tenant:${req.tenantId}:role:SCHOOL_ADMIN`).emit('notification:new', {
                type: 'LEAVE_APPLIED',
                title: 'New Leave Application',
                message: `${req.user.name} requested ${parsed.days} day(s) of ${parsed.leaveType} leave.`,
                createdAt: new Date(),
            });
        } catch (_) { }

        return sendSuccess(res, { statusCode: 201, message: 'Leave request submitted', data: leave });
    } catch (err) {
        next(err);
    }
};

const reviewLeave = async (req, res, next) => {
    try {
        const { status } = z.object({ status: z.enum(['APPROVED', 'REJECTED']) }).parse(req.body);
        const leave = await LeaveRequest.findOneAndUpdate(
            { _id: req.params.id, tenantId: req.tenantId },
            { status, reviewedBy: req.user._id },
            { new: true }
        );

        if (!leave) return next(new ApiError(404, 'Leave request not found'));

        try {
            const io = getIO();
            io.to(`user:${leave.userId}`).emit('notification:new', {
                type: 'LEAVE_REVIEWED',
                title: `Leave Request ${status}`,
                message: `Your ${leave.leaveType} leave request (${leave.days} day(s)) was ${status.toLowerCase()}.`,
                createdAt: new Date(),
            });
        } catch (_) { }

        return sendSuccess(res, { message: `Leave ${status.toLowerCase()}`, data: leave });
    } catch (err) {
        next(err);
    }
};

// --- PAYROLL ---
const listPayrolls = async (req, res, next) => {
    try {
        const filter = { tenantId: req.tenantId };
        if (req.query.month) filter.month = req.query.month;
        if (!['SUPER_ADMIN', 'SCHOOL_ADMIN'].includes(req.user.role)) {
            filter.userId = req.user._id;
        }

        const slips = await Payroll.find(filter)
            .populate('userId', 'name email role')
            .populate('staffProfileId', 'employeeCode department designation')
            .sort({ month: -1, createdAt: -1 });

        return sendSuccess(res, { data: slips });
    } catch (err) {
        next(err);
    }
};

const generateMonthlyPayroll = async (req, res, next) => {
    try {
        const { month } = generatePayrollSchema.parse(req.body);
        const [yearStr, monthStr] = month.split('-');
        const monthStart = new Date(Date.UTC(Number(yearStr), Number(monthStr) - 1, 1));
        const monthEnd = new Date(Date.UTC(Number(yearStr), Number(monthStr), 0, 23, 59, 59));

        const staffList = await StaffProfile.find({ tenantId: req.tenantId, isActive: true });
        if (staffList.length === 0) {
            return next(new ApiError(400, 'No active staff profiles found to generate payroll'));
        }

        const unpaidLeaves = await LeaveRequest.find({
            tenantId: req.tenantId,
            leaveType: 'UNPAID',
            status: 'APPROVED',
            startDate: { $lte: monthEnd },
            endDate: { $gte: monthStart },
        });

        const unpaidByUser = new Map();
        for (const lv of unpaidLeaves) {
            const uid = lv.userId.toString();
            unpaidByUser.set(uid, (unpaidByUser.get(uid) || 0) + Number(lv.days || 0));
        }

        const ops = staffList.map((staff) => {
            const unpaidDays = unpaidByUser.get(staff.userId.toString()) || 0;
            const perDayPay = staff.basicSalary / 30;
            const leaveDeduction = Math.round(perDayPay * unpaidDays);
            const totalDeductions = Number(staff.deductions || 0) + leaveDeduction;
            const netSalary = Math.max(
                0,
                Number(staff.basicSalary) + Number(staff.allowances || 0) - totalDeductions
            );

            return {
                updateOne: {
                    filter: { tenantId: req.tenantId, staffProfileId: staff._id, month },
                    update: {
                        $setOnInsert: {
                            tenantId: req.tenantId,
                            staffProfileId: staff._id,
                            userId: staff.userId,
                            month,
                            basicSalary: staff.basicSalary,
                            allowances: staff.allowances,
                            deductions: totalDeductions,
                            unpaidLeaveDays: unpaidDays,
                            netSalary,
                            status: 'DRAFT',
                        },
                    },
                    upsert: true,
                },
            };
        });

        await Payroll.bulkWrite(ops);
        return sendSuccess(res, { statusCode: 201, message: `Payroll generated for ${month}` });
    } catch (err) {
        next(err);
    }
};

const markPayrollPaid = async (req, res, next) => {
    try {
        const { paymentRef } = req.body;
        const slip = await Payroll.findOneAndUpdate(
            { _id: req.params.id, tenantId: req.tenantId },
            { status: 'PAID', paidAt: new Date(), paymentRef: paymentRef || '' },
            { new: true }
        );
        if (!slip) return next(new ApiError(404, 'Payslip not found'));

        try {
            const io = getIO();
            io.to(`user:${slip.userId}`).emit('notification:new', {
                type: 'PAYROLL_PAID',
                title: 'Salary Disbursed',
                message: `Your payslip for ${slip.month} (₹${slip.netSalary}) has been marked PAID.`,
                createdAt: new Date(),
            });
        } catch (_) { }

        return sendSuccess(res, { message: 'Payslip marked as PAID', data: slip });
    } catch (err) {
        next(err);
    }
};

module.exports = {
    listStaffProfiles,
    upsertStaffProfile,
    listLeaves,
    applyLeave,
    reviewLeave,
    listPayrolls,
    generateMonthlyPayroll,
    markPayrollPaid,
};