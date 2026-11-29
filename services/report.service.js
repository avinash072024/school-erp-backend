const Student = require('../models/Student.model');
const FeeInvoice = require('../models/FeeInvoice.model');
const Attendance = require('../models/Attendance.model');

const getDashboardSummary = async (tenantId) => {
    const [totalStudents, activeStudents, feeAgg, recentAttendanceCount] = await Promise.all([
        Student.countDocuments({ tenantId }),
        Student.countDocuments({ tenantId, status: 'ACTIVE' }),
        FeeInvoice.aggregate([
            { $match: { tenantId } },
            {
                $group: {
                    _id: null,
                    totalBilled: { $sum: '$totalAmount' },
                    totalCollected: { $sum: '$paidAmount' },
                    totalPending: { $sum: '$balanceAmount' },
                },
            },
        ]),
        Attendance.countDocuments({ tenantId }),
    ]);

    const fees = feeAgg[0] || { totalBilled: 0, totalCollected: 0, totalPending: 0 };

    return {
        students: { total: totalStudents, active: activeStudents },
        fees,
        attendanceSheetsCount: recentAttendanceCount,
    };
};

module.exports = { getDashboardSummary };