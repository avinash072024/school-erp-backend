class ApiError extends Error {
    constructor(statusCode, message, errors = null) {
        super(message);
        this.statusCode = statusCode;
        this.errors = errors;
        this.isOperational = true;
        Error.captureStackTrace(this, this.constructor);
    }
}

const sendSuccess = (res, { statusCode = 200, message = 'Success', data = null, meta = null } = {}) => {
    const payload = {
        success: true,
        message,
        data,
    };
    if (meta) payload.meta = meta;
    return res.status(statusCode).json(payload);
};

module.exports = { ApiError, sendSuccess };