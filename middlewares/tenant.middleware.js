const { ApiError } = require('../utils/apiResponse');

const enforceTenant = (req, res, next) => {
    if (!req.user || !req.user.tenantId) {
        return next(new ApiError(400, 'Tenant context missing'));
    }

    // SUPER_ADMIN may optionally target another school via header
    if (req.user.role === 'SUPER_ADMIN' && req.headers['x-tenant-id']) {
        req.tenantId = req.headers['x-tenant-id'];
    } else {
        req.tenantId = req.user.tenantId;
    }

    next();
};

module.exports = { enforceTenant };