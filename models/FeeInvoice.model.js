const mongoose = require('mongoose');

const feeItemSchema = new mongoose.Schema(
    {
        title: { type: String, required: true, trim: true },
        amount: { type: Number, required: true, min: 0 },
    },
    { _id: false }
);

const paymentSchema = new mongoose.Schema(
    {
        amount: { type: Number, required: true, min: 0.01 },
        method: { type: String, enum: ['CASH', 'UPI', 'CARD', 'BANK_TRANSFER'], default: 'UPI' },
        transactionRef: { type: String, trim: true },
        paidAt: { type: Date, default: Date.now },
        collectedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    },
    { _id: false }
);

const feeInvoiceSchema = new mongoose.Schema(
    {
        tenantId: { type: mongoose.Schema.Types.ObjectId, ref: 'Tenant', required: true, index: true },
        studentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Student', required: true, index: true },
        invoiceNo: { type: String, required: true, trim: true },
        dueDate: { type: Date, required: true },
        items: [feeItemSchema],
        discount: { type: Number, default: 0, min: 0 },
        totalAmount: { type: Number, required: true, min: 0 },
        paidAmount: { type: Number, default: 0, min: 0 },
        balanceAmount: { type: Number, required: true, min: 0 },
        status: {
            type: String,
            enum: ['PENDING', 'PARTIAL', 'PAID', 'OVERDUE'],
            default: 'PENDING',
        },
        payments: [paymentSchema],
    },
    { timestamps: true }
);

feeInvoiceSchema.index({ tenantId: 1, invoiceNo: 1 }, { unique: true });

module.exports = mongoose.model('FeeInvoice', feeInvoiceSchema);