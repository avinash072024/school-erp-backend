const mongoose = require('mongoose');

const examResultSchema = new mongoose.Schema(
    {
        tenantId: { type: mongoose.Schema.Types.ObjectId, ref: 'Tenant', required: true, index: true },
        examId: { type: mongoose.Schema.Types.ObjectId, ref: 'Exam', required: true, index: true },
        studentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Student', required: true, index: true },
        subjectId: { type: mongoose.Schema.Types.ObjectId, ref: 'Subject', required: true },
        marksObtained: { type: Number, required: true, min: 0 },
        maxMarks: { type: Number, required: true, min: 1 },
        grade: { type: String, trim: true },
        isPassed: { type: Boolean, default: true },
        remarks: { type: String, trim: true },
        evaluatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    },
    { timestamps: true }
);

examResultSchema.index({ tenantId: 1, examId: 1, studentId: 1, subjectId: 1 }, { unique: true });

module.exports = mongoose.model('ExamResult', examResultSchema);