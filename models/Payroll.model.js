const mongoose = require('mongoose');

const payrollSchema = new mongoose.Schema(
    {
        tenantId: { type: mongoose.Schema.Types.ObjectId, ref: 'Tenant', required: true, index: true },
        staffProfileId: { type: mongoose.Schema.Types.ObjectId, ref: 'StaffProfile', required: true },
        userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
        month: { type: String, required: true, trim: true }, // Format: "YYYY-MM", e.g. "2026-12"
        basicSalary: { type: Number, required: true, min: 0 },
        allowances: { type: Number, default: 0, min: 0 },
        deductions: { type: Number, default: 0, min: 0 },
        unpaidLeaveDays: { type: Number, default: 0, min: 0 },
        netSalary: { type: Number, required: true, min: 0 },
        status: { type: String, enum: ['DRAFT', 'PAID'], default: 'DRAFT' },
        paidAt: { type: Date },
        paymentRef: { type: String, trim: true },
    },
    { timestamps: true }
);

payrollSchema.index({ tenantId: 1, staffProfileId: 1, month: 1 }, { unique: true });

module.exports = mongoose.model('Payroll', payrollSchema);