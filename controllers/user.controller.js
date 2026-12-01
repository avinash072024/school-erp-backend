const { z } = require('zod');
const User = require('../models/User.model');
const { sendSuccess } = require('../utils/apiResponse');

const createUserSchema = z.object({
    name: z.string().min(2),
    email: z.string().email(),
    password: z.string().min(6),
    role: z.enum(['TEACHING STAFF', 'NON-TEACHING STAFF', 'PARENT', 'DRIVER']),
    phone: z.string().optional(),
});

const listUsers = async (req, res, next) => {
    try {
        const filter = { tenantId: req.tenantId };
        if (req.query.role) {
            filter.role = req.query.role;
        }
        const name = typeof req.query.name === 'string' ? req.query.name.trim() : '';
        if (name) {
            const escapedName = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
            filter.name = new RegExp(escapedName, 'i');
        }

        const users = await User.find(filter).sort({ createdAt: -1 });
        return sendSuccess(res, { data: users });
    } catch (err) {
        next(err);
    }
};

const createUser = async (req, res, next) => {
    try {
        const parsed = createUserSchema.parse(req.body);

        const user = await User.create({
            tenantId: req.tenantId,
            name: parsed.name,
            email: parsed.email,
            password: parsed.password,
            role: parsed.role,
            phone: parsed.phone,
        });

        return sendSuccess(res, {
            statusCode: 201,
            message: `${parsed.role} account created`,
            data: {
                id: user._id,
                tenantId: user.tenantId,
                name: user.name,
                email: user.email,
                role: user.role,
                phone: user.phone,
                isActive: user.isActive,
            },
        });
    } catch (err) {
        next(err);
    }
};

module.exports = { listUsers, createUser };