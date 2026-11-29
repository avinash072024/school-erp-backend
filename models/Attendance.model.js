const mongoose = require('mongoose');

const recordItemSchema = new mongoose.Schema(
    {
        studentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Student', required: true },
        status: {
            type: String,
            enum: ['PRESENT', 'ABSENT', 'LATE', 'EXCUSED'],
            required: true,
        },
        remarks: { type: String, trim: true },
    },
    { _id: false }
);

const attendanceSchema = new mongoose.Schema(
    {
        tenantId: { type: mongoose.Schema.Types.ObjectId, ref: 'Tenant', required: true, index: true },
        className: { type: String, required: true, trim: true },
        section: { type: String, required: true, trim: true },
        date: { type: Date, required: true },
        markedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
        records: [recordItemSchema],
    },
    { timestamps: true }
);

attendanceSchema.index({ tenantId: 1, className: 1, section: 1, date: 1 }, { unique: true });

module.exports = mongoose.model('Attendance', attendanceSchema);