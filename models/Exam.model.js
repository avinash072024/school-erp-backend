const mongoose = require('mongoose');

const examSchema = new mongoose.Schema(
    {
        tenantId: { type: mongoose.Schema.Types.ObjectId, ref: 'Tenant', required: true, index: true },
        title: { type: String, required: true, trim: true }, // e.g. "Mid-Term Exam 2026"
        academicYear: { type: String, required: true, trim: true }, // e.g. "2026-27"
        className: { type: String, required: true, trim: true },
        section: { type: String, trim: true }, // Optional: empty applies to all sections of className
        startDate: { type: Date, required: true },
        endDate: { type: Date, required: true },
        isPublished: { type: Boolean, default: false },
    },
    { timestamps: true }
);

examSchema.index({ tenantId: 1, academicYear: 1, className: 1, title: 1 });

module.exports = mongoose.model('Exam', examSchema);