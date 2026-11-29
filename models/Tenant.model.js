const mongoose = require('mongoose');

const tenantSchema = new mongoose.Schema(
    {
        name: { type: String, required: true, trim: true },
        code: { type: String, required: true, unique: true, uppercase: true, trim: true },
        email: { type: String, required: true, lowercase: true, trim: true },
        phone: { type: String, trim: true },
        address: { type: String, trim: true },
        plan: { type: String, enum: ['starter', 'pro', 'enterprise'], default: 'pro' },
        isActive: { type: Boolean, default: true },
    },
    { timestamps: true }
);

module.exports = mongoose.model('Tenant', tenantSchema);