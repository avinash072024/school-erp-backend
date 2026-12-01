const mongoose = require('mongoose');

const leaveRequestSchema = new mongoose.Schema(
    {
        tenantId: { type: mongoose.Schema.Types.ObjectId, ref: 'Tenant', required: true, index: true },
        userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
        leaveType: {
            type: String,
            enum: ['CASUAL', 'SICK', 'EARNED', 'UNPAID'],
            required: true,
        },
        startDate: { type: Date, required: true },
        endDate: { type: Date, required: true },
        days: { type: Number, required: true, min: 0.5 },
        reason: { type: String, required: true, trim: true },
        status: {
            type: String,
            enum: ['PENDING', 'APPROVED', 'REJECTED'],
            default: 'PENDING',
        },
        reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    },
    { timestamps: true }
);

module.exports = mongoose.model('LeaveRequest', leaveRequestSchema);