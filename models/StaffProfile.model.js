const mongoose = require('mongoose');

const staffProfileSchema = new mongoose.Schema(
    {
        tenantId: { type: mongoose.Schema.Types.ObjectId, ref: 'Tenant', required: true, index: true },
        userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
        employeeCode: { type: String, required: true, uppercase: true, trim: true },
        department: { type: String, required: true, trim: true }, // e.g. "Academics", "Transport", "Admin"
        designation: { type: String, required: true, trim: true }, // e.g. "Senior Teacher", "Bus Driver"
        joiningDate: { type: Date, default: Date.now },
        basicSalary: { type: Number, required: true, min: 0 },
        allowances: { type: Number, default: 0, min: 0 },
        deductions: { type: Number, default: 0, min: 0 },
        bankAccountNo: { type: String, trim: true },
        isActive: { type: Boolean, default: true },
    },
    { timestamps: true }
);

staffProfileSchema.index({ tenantId: 1, employeeCode: 1 }, { unique: true });
staffProfileSchema.index({ tenantId: 1, userId: 1 }, { unique: true });

module.exports = mongoose.model('StaffProfile', staffProfileSchema);