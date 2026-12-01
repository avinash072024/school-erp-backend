const mongoose = require('mongoose');

const noticeSchema = new mongoose.Schema(
    {
        tenantId: { type: mongoose.Schema.Types.ObjectId, ref: 'Tenant', required: true, index: true },
        title: { type: String, required: true, trim: true },
        content: { type: String, required: true, trim: true },
        category: {
            type: String,
            enum: ['GENERAL', 'ACADEMIC', 'FEE', 'TRANSPORT', 'EVENT'],
            default: 'GENERAL',
        },
        targetRole: {
            type: String,
            enum: ['ALL', 'SCHOOL_ADMIN', 'TEACHING STAFF', 'NON-TEACHING STAFF', 'PARENT', 'DRIVER'],
            default: 'ALL',
        },
        isPinned: { type: Boolean, default: false },
        createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    },
    { timestamps: true }
);

noticeSchema.index({ tenantId: 1, createdAt: -1 });

module.exports = mongoose.model('Notice', noticeSchema);