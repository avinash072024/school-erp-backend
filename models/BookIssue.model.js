const mongoose = require('mongoose');

const bookIssueSchema = new mongoose.Schema(
    {
        tenantId: { type: mongoose.Schema.Types.ObjectId, ref: 'Tenant', required: true, index: true },
        bookId: { type: mongoose.Schema.Types.ObjectId, ref: 'LibraryBook', required: true, index: true },
        borrowerType: { type: String, enum: ['STUDENT', 'STAFF'], required: true },
        studentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Student' },
        userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
        issuedDate: { type: Date, default: Date.now },
        dueDate: { type: Date, required: true },
        returnedDate: { type: Date },
        status: { type: String, enum: ['ISSUED', 'RETURNED'], default: 'ISSUED' },
        issuedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    },
    { timestamps: true }
);

module.exports = mongoose.model('BookIssue', bookIssueSchema);