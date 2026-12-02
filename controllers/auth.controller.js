const { z } = require('zod');
const jwt = require('jsonwebtoken');
const env = require('../config/env');
const Tenant = require('../models/Tenant.model');
const User = require('../models/User.model');
const { ApiError, sendSuccess } = require('../utils/apiResponse');

const registerSchoolSchema = z.object({
    schoolName: z.string().min(2),
    schoolCode: z.string().min(2),
    adminName: z.string().min(2),
    email: z.string().email(),
    password: z.string().min(6),
    phone: z.string().optional(),
});

const loginSchema = z.object({
    email: z.string().email(),
    password: z.string().min(1),
    schoolCode: z.string().optional(),
});

const signTokens = (user) => {
    const payload = { sub: user._id.toString(), role: user.role, tenantId: user.tenantId.toString() };
    const accessToken = jwt.sign(payload, env.JWT_ACCESS_SECRET, {
        expiresIn: env.JWT_ACCESS_EXPIRES_IN,
    });
    const refreshToken = jwt.sign(payload, env.JWT_REFRESH_SECRET, {
        expiresIn: env.JWT_REFRESH_EXPIRES_IN,
    });
    return { accessToken, refreshToken };
};

const registerSchool = async (req, res, next) => {
    try {
        const data = registerSchoolSchema.parse(req.body);

        const tenant = await Tenant.create({
            name: data.schoolName,
            code: data.schoolCode.toUpperCase(),
            email: data.email,
            phone: data.phone,
        });

        const adminUser = await User.create({
            tenantId: tenant._id,
            name: data.adminName,
            email: data.email,
            password: data.password,
            role: 'SCHOOL_ADMIN',
            phone: data.phone,
        });

        const tokens = signTokens(adminUser);
        adminUser.refreshToken = tokens.refreshToken;
        await adminUser.save({ validateBeforeSave: false });

        return sendSuccess(res, {
            statusCode: 201,
            message: 'School and admin account created',
            data: {
                tenant: { id: tenant._id, name: tenant.name, code: tenant.code },
                user: {
                    id: adminUser._id,
                    name: adminUser.name,
                    email: adminUser.email,
                    role: adminUser.role,
                    tenantId: adminUser.tenantId,
                },
                ...tokens,
            },
        });
    } catch (err) {
        next(err);
    }
};

const login = async (req, res, next) => {
    try {
        const { email, password, schoolCode } = loginSchema.parse(req.body);

        const query = { email: email.toLowerCase() };
        if (schoolCode) {
            const tenant = await Tenant.findOne({ code: schoolCode.toUpperCase() });
            if (!tenant) return next(new ApiError(404, 'School not found'));
            query.tenantId = tenant._id;
        }

        const user = await User.findOne(query).select('+password');
        if (!user || !(await user.comparePassword(password))) {
            return next(new ApiError(401, 'Invalid email or password'));
        }

        if (!user.isActive) {
            return next(new ApiError(403, 'Account is deactivated'));
        }

        const tokens = signTokens(user);
        user.refreshToken = tokens.refreshToken;
        await user.save({ validateBeforeSave: false });

        // Inside login (after finding user and verifying password):
        const tenant = await Tenant.findById(user.tenantId).select('name code');

        return sendSuccess(res, {
            message: 'Login successful',
            data: {
                tenant: tenant ? { id: tenant._id, name: tenant.name, code: tenant.code } : null,
                user: {
                    id: user._id,
                    name: user.name,
                    email: user.email,
                    role: user.role,
                    tenantId: user.tenantId,
                },
                ...tokens,
            },
        });
    } catch (err) {
        next(err);
    }
};

const refreshToken = async (req, res, next) => {
    try {
        const { refreshToken: token } = req.body;
        if (!token) return next(new ApiError(400, 'Refresh token is required'));

        const decoded = jwt.verify(token, env.JWT_REFRESH_SECRET);
        const user = await User.findById(decoded.sub).select('+refreshToken');

        if (!user || user.refreshToken !== token) {
            return next(new ApiError(401, 'Invalid refresh token'));
        }

        const tokens = signTokens(user);
        user.refreshToken = tokens.refreshToken;
        await user.save({ validateBeforeSave: false });

        return sendSuccess(res, { message: 'Token refreshed', data: tokens });
    } catch (err) {
        next(new ApiError(401, 'Invalid or expired refresh token'));
    }
};

const getMe = async (req, res, next) => {
    try {
        const tenant = await Tenant.findById(req.user.tenantId).select('name code');
        return sendSuccess(res, {
            data: {
                id: req.user._id,
                name: req.user.name,
                email: req.user.email,
                role: req.user.role,
                tenantId: req.user.tenantId,
                phone: req.user.phone,
                tenant: tenant ? { id: tenant._id, name: tenant.name, code: tenant.code } : null,
            },
        });
    } catch (err) {
        next(err);
    }
};

module.exports = { registerSchool, login, refreshToken, getMe };