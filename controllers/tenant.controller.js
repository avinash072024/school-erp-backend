const { z } = require('zod');
const Tenant = require('../models/Tenant.model');
const { ApiError, sendSuccess } = require('../utils/apiResponse');

const updateTenantSchema = z.object({
    name: z.string().min(2).optional(),
    email: z.string().email().optional(),
    phone: z.string().optional(),
    address: z.string().optional(),
    plan: z.enum(['starter', 'pro', 'enterprise']).optional(),
    isActive: z.boolean().optional(),
});

const listTenants = async (req, res, next) => {
    try {
        const filter = {};
        if (typeof req.query.isActive === 'string') {
            if (req.query.isActive === 'true') filter.isActive = true;
            if (req.query.isActive === 'false') filter.isActive = false;
        }
        if (req.query.search) {
            const regex = new RegExp(req.query.search.trim(), 'i');
            filter.$or = [{ name: regex }, { code: regex }, { email: regex }];
        }

        const tenants = await Tenant.find(filter).sort({ createdAt: -1 });
        return sendSuccess(res, { data: tenants });
    } catch (err) {
        next(err);
    }
};

const getTenantById = async (req, res, next) => {
    try {
        const tenant = await Tenant.findById(req.params.id);
        if (!tenant) return next(new ApiError(404, 'Tenant not found'));
        return sendSuccess(res, { data: tenant });
    } catch (err) {
        next(err);
    }
};

const updateTenant = async (req, res, next) => {
    try {
        const parsed = updateTenantSchema.parse(req.body);
        const tenant = await Tenant.findByIdAndUpdate(req.params.id, parsed, {
            new: true,
            runValidators: true,
        });
        if (!tenant) return next(new ApiError(404, 'Tenant not found'));
        return sendSuccess(res, { message: 'School tenant updated', data: tenant });
    } catch (err) {
        next(err);
    }
};

const setTenantStatus = async (req, res, next) => {
    try {
        const { isActive } = z.object({ isActive: z.boolean() }).parse(req.body);
        const tenant = await Tenant.findByIdAndUpdate(
            req.params.id,
            { isActive },
            { new: true, runValidators: true }
        );
        if (!tenant) return next(new ApiError(404, 'Tenant not found'));
        return sendSuccess(res, {
            message: isActive ? 'School tenant activated' : 'School tenant deactivated',
            data: tenant,
        });
    } catch (err) {
        next(err);
    }
};

module.exports = {
    listTenants,
    getTenantById,
    updateTenant,
    setTenantStatus,
};