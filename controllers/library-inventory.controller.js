const { z } = require('zod');
const LibraryBook = require('../models/LibraryBook.model');
const BookIssue = require('../models/BookIssue.model');
const InventoryItem = require('../models/InventoryItem.model');
const { ApiError, sendSuccess } = require('../utils/apiResponse');

const bookSchema = z.object({
    title: z.string().min(1),
    author: z.string().min(1),
    isbn: z.string().min(1),
    category: z.string().optional(),
    rackLocation: z.string().optional(),
    totalCopies: z.number().int().min(1),
});

const issueBookSchema = z.object({
    bookId: z.string().min(1),
    borrowerType: z.enum(['STUDENT', 'STAFF']),
    studentId: z.string().optional(),
    userId: z.string().optional(),
    dueDate: z.string().min(1),
});

const inventorySchema = z.object({
    itemCode: z.string().min(1),
    name: z.string().min(1),
    category: z.string().optional(),
    quantity: z.number().min(0),
    unit: z.string().optional(),
    minThreshold: z.number().min(0).optional(),
    location: z.string().optional(),
});

// --- LIBRARY BOOKS ---
const listBooks = async (req, res, next) => {
    try {
        const filter = { tenantId: req.tenantId };
        if (req.query.search) {
            const regex = new RegExp(req.query.search.trim(), 'i');
            filter.$or = [{ title: regex }, { author: regex }, { isbn: regex }];
        }

        const books = await LibraryBook.find(filter).sort({ title: 1 });
        return sendSuccess(res, { data: books });
    } catch (err) {
        next(err);
    }
};

const createBook = async (req, res, next) => {
    try {
        const parsed = bookSchema.parse(req.body);
        const book = await LibraryBook.create({
            ...parsed,
            tenantId: req.tenantId,
            availableCopies: parsed.totalCopies,
        });
        return sendSuccess(res, { statusCode: 201, message: 'Book added to catalog', data: book });
    } catch (err) {
        next(err);
    }
};

// --- BOOK CIRCULATION (ISSUE & RETURN) ---
const listBookIssues = async (req, res, next) => {
    try {
        const filter = { tenantId: req.tenantId };
        if (req.query.status) filter.status = req.query.status;

        const issues = await BookIssue.find(filter)
            .populate('bookId', 'title isbn author')
            .populate('studentId', 'firstName lastName admissionNo')
            .populate('userId', 'name email role')
            .sort({ createdAt: -1 });

        return sendSuccess(res, { data: issues });
    } catch (err) {
        next(err);
    }
};

const issueBook = async (req, res, next) => {
    try {
        const parsed = issueBookSchema.parse(req.body);

        if (parsed.borrowerType === 'STUDENT' && !parsed.studentId) {
            return next(new ApiError(400, 'studentId is required when borrowerType is STUDENT'));
        }
        if (parsed.borrowerType === 'STAFF' && !parsed.userId) {
            return next(new ApiError(400, 'userId is required when borrowerType is STAFF'));
        }

        const book = await LibraryBook.findOneAndUpdate(
            { _id: parsed.bookId, tenantId: req.tenantId, availableCopies: { $gt: 0 } },
            { $inc: { availableCopies: -1 } },
            { new: true }
        );

        if (!book) {
            return next(new ApiError(400, 'Book not found or no copies currently available'));
        }

        const issue = await BookIssue.create({
            tenantId: req.tenantId,
            bookId: book._id,
            borrowerType: parsed.borrowerType,
            studentId: parsed.borrowerType === 'STUDENT' ? parsed.studentId : undefined,
            userId: parsed.borrowerType === 'STAFF' ? parsed.userId : undefined,
            dueDate: new Date(parsed.dueDate),
            issuedBy: req.user._id,
        });

        return sendSuccess(res, { statusCode: 201, message: 'Book issued successfully', data: issue });
    } catch (err) {
        next(err);
    }
};

const returnBook = async (req, res, next) => {
    try {
        const issue = await BookIssue.findOne({
            _id: req.params.id,
            tenantId: req.tenantId,
            status: 'ISSUED',
        });

        if (!issue) {
            return next(new ApiError(404, 'Active book issue record not found'));
        }

        issue.status = 'RETURNED';
        issue.returnedDate = new Date();
        await issue.save();

        await LibraryBook.findOneAndUpdate(
            { _id: issue.bookId, tenantId: req.tenantId },
            { $inc: { availableCopies: 1 } }
        );

        return sendSuccess(res, { message: 'Book returned to library', data: issue });
    } catch (err) {
        next(err);
    }
};

// --- INVENTORY & ASSETS ---
const listInventory = async (req, res, next) => {
    try {
        const filter = { tenantId: req.tenantId };
        if (req.query.category) filter.category = req.query.category;

        const items = await InventoryItem.find(filter).sort({ name: 1 });
        return sendSuccess(res, { data: items });
    } catch (err) {
        next(err);
    }
};

const createInventoryItem = async (req, res, next) => {
    try {
        const parsed = inventorySchema.parse(req.body);
        const item = await InventoryItem.create({
            ...parsed,
            tenantId: req.tenantId,
            itemCode: parsed.itemCode.toUpperCase(),
        });
        return sendSuccess(res, { statusCode: 201, message: 'Inventory item added', data: item });
    } catch (err) {
        next(err);
    }
};

const adjustInventoryStock = async (req, res, next) => {
    try {
        const { delta } = z.object({ delta: z.number() }).parse(req.body);
        const item = await InventoryItem.findOne({ _id: req.params.id, tenantId: req.tenantId });
        if (!item) return next(new ApiError(404, 'Inventory item not found'));

        const nextQty = item.quantity + delta;
        if (nextQty < 0) return next(new ApiError(400, 'Stock quantity cannot go below zero'));

        item.quantity = nextQty;
        await item.save();

        return sendSuccess(res, { message: 'Stock updated', data: item });
    } catch (err) {
        next(err);
    }
};

module.exports = {
    listBooks,
    createBook,
    listBookIssues,
    issueBook,
    returnBook,
    listInventory,
    createInventoryItem,
    adjustInventoryStock,
};