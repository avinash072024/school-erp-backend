const mongoose = require('mongoose');

const studentSchema = new mongoose.Schema(
    {
        tenantId: { type: mongoose.Schema.Types.ObjectId, ref: 'Tenant', required: true, index: true },
        admissionNo: { type: String, required: true, trim: true },
        firstName: { type: String, required: true, trim: true },
        lastName: { type: String, required: true, trim: true },
        gender: { type: String, enum: ['Male', 'Female', 'Other'], required: true },
        dateOfBirth: { type: Date },
        className: { type: String, required: true, trim: true },
        section: { type: String, required: true, trim: true },
        parentUserId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
        guardianName: { type: String, trim: true },
        guardianPhone: { type: String, trim: true },
        transportRouteId: { type: mongoose.Schema.Types.ObjectId, ref: 'TransportRoute' },
        status: { type: String, enum: ['ACTIVE', 'INACTIVE', 'ALUMNI'], default: 'ACTIVE' },
    },
    { timestamps: true }
);

studentSchema.index({ tenantId: 1, admissionNo: 1 }, { unique: true });
studentSchema.index({ tenantId: 1, className: 1, section: 1 });

module.exports = mongoose.model('Student', studentSchema);