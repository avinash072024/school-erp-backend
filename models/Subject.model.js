const mongoose = require('mongoose');

const subjectSchema = new mongoose.Schema(
    {
        tenantId: { type: mongoose.Schema.Types.ObjectId, ref: 'Tenant', required: true, index: true },
        name: { type: String, required: true, trim: true },
        code: { type: String, required: true, uppercase: true, trim: true },
        className: { type: String, required: true, trim: true },
        maxMarks: { type: Number, default: 100, min: 1 },
        passMarks: { type: Number, default: 35, min: 0 },
        teacherId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    },
    { timestamps: true }
);

subjectSchema.index({ tenantId: 1, className: 1, code: 1 }, { unique: true });

module.exports = mongoose.model('Subject', subjectSchema);