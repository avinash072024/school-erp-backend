const mongoose = require('mongoose');

const libraryBookSchema = new mongoose.Schema(
    {
        tenantId: { type: mongoose.Schema.Types.ObjectId, ref: 'Tenant', required: true, index: true },
        title: { type: String, required: true, trim: true },
        author: { type: String, required: true, trim: true },
        isbn: { type: String, required: true, trim: true },
        category: { type: String, default: 'General', trim: true },
        rackLocation: { type: String, trim: true },
        totalCopies: { type: Number, required: true, min: 1, default: 1 },
        availableCopies: { type: Number, required: true, min: 0, default: 1 },
    },
    { timestamps: true }
);

libraryBookSchema.index({ tenantId: 1, isbn: 1 }, { unique: true });

module.exports = mongoose.model('LibraryBook', libraryBookSchema);