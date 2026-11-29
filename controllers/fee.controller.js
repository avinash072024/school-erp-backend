const { z } = require('zod');
const FeeInvoice = require('../models/FeeInvoice.model');
const { recalculateInvoice } = require('../services/fee.service');
const { ApiError, sendSuccess } = require('../utils/apiResponse');

const createInvoiceSchema = z.object({
    studentId: z.string().min(1),
    invoiceNo: z.string().min(1),
    dueDate: z.string().min(1),
    discount: z.number().min(0).optional(),
    items: z
        .array(
            z.object({
                title: z.string().min(1),
                amount: z.number().min(0),
            })
        )
        .min(1),
});

const recordPaymentSchema = z.object({
    amount: z.number().positive(),
    method: z.enum(['CASH', 'UPI', 'CARD', 'BANK_TRANSFER']).default('UPI'),
    transactionRef: z.string().optional(),
});

const listInvoices = async (req, res, next) => {
    try {
        const filter = { tenantId: req.tenantId };
        if (req.query.studentId) filter.studentId = req.query.studentId;
        if (req.query.status) filter.status = req.query.status;

        const invoices = await FeeInvoice.find(filter)
            .populate('studentId', 'firstName lastName admissionNo className section')
            .sort({ createdAt: -1 });

        return sendSuccess(res, { data: invoices });
    } catch (err) {
        next(err);
    }
};

const createInvoice = async (req, res, next) => {
    try {
        const parsed = createInvoiceSchema.parse(req.body);
        const invoice = new FeeInvoice({
            tenantId: req.tenantId,
            studentId: parsed.studentId,
            invoiceNo: parsed.invoiceNo,
            dueDate: new Date(parsed.dueDate),
            discount: parsed.discount || 0,
            items: parsed.items,
            totalAmount: 0,
            balanceAmount: 0,
        });

        recalculateInvoice(invoice);
        await invoice.save();

        return sendSuccess(res, { statusCode: 201, message: 'Fee invoice created', data: invoice });
    } catch (err) {
        next(err);
    }
};

const recordPayment = async (req, res, next) => {
    try {
        const paymentData = recordPaymentSchema.parse(req.body);
        const invoice = await FeeInvoice.findOne({ _id: req.params.id, tenantId: req.tenantId });
        if (!invoice) return next(new ApiError(404, 'Invoice not found'));

        recalculateInvoice(invoice, {
            ...paymentData,
            collectedBy: req.user._id,
        });

        await invoice.save();
        return sendSuccess(res, { message: 'Payment recorded', data: invoice });
    } catch (err) {
        next(err);
    }
};

module.exports = { listInvoices, createInvoice, recordPayment };