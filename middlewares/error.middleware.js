const env = require('../config/env');

const notFound = (req, res, next) => {
    res.status(404).json({
        success: false,
        message: `Route not found: ${req.method} ${req.originalUrl}`,
    });
};

const errorHandler = (err, req, res, next) => {
    let statusCode = err.statusCode || 500;
    let message = err.message || 'Internal Server Error';
    let errors = err.errors || null;

    // Mongoose invalid ObjectId
    if (err.name === 'CastError') {
        statusCode = 400;
        message = `Invalid ${err.path}: ${err.value}`;
    }

    // Mongoose duplicate key
    if (err.code === 11000) {
        statusCode = 409;
        const fields = Object.keys(err.keyValue || {}).join(', ');
        message = `Duplicate value for field(s): ${fields}`;
    }

    // Mongoose validation error
    if (err.name === 'ValidationError') {
        statusCode = 400;
        message = 'Validation failed';
        errors = Object.values(err.errors).map((e) => ({ field: e.path, message: e.message }));
    }

    // Zod validation error
    if (err.name === 'ZodError') {
        statusCode = 400;
        message = 'Invalid request payload';
        errors = (err.issues || err.errors || []).map((e) => ({
            field: e.path.join('.'),
            message: e.message,
        }));
    }

    if (env.NODE_ENV === 'development') {
        console.error('❌ Error:', err);
    }

    res.status(statusCode).json({
        success: false,
        message,
        ...(errors ? { errors } : {}),
        ...(env.NODE_ENV === 'development' && err.stack ? { stack: err.stack } : {}),
    });
};

module.exports = { notFound, errorHandler };