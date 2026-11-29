const jwt = require('jsonwebtoken');
const env = require('../config/env');
const User = require('../models/User.model');
const { ApiError } = require('../utils/apiResponse');

const protect = async (req, res, next) => {
    try {
        const authHeader = req.headers.authorization;
        if (!authHeader || !authHeader.startsWith('Bearer ')) {
            return next(new ApiError(401, 'Authentication required'));
        }

        const token = authHeader.split(' ')[1];
        const decoded = jwt.verify(token, env.JWT_ACCESS_SECRET);

        const user = await User.findById(decoded.sub);
        if (!user || !user.isActive) {
            return next(new ApiError(401, 'User account not found or inactive'));
        }

        req.user = user;
        next();
    } catch (err) {
        next(new ApiError(401, 'Invalid or expired access token'));
    }
};

module.exports = { protect };