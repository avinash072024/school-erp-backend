const express = require('express');
const {
    listTenants,
    getTenantById,
    updateTenant,
    setTenantStatus,
} = require('../controllers/tenant.controller');
const { authorize } = require('../middlewares/rbac.middleware');

const router = express.Router();

// Only SUPER_ADMIN can manage all school tenants
router.use(authorize('SUPER_ADMIN'));

router.get('/', listTenants);
router.get('/:id', getTenantById);
router.patch('/:id', updateTenant);
router.patch('/:id/status', setTenantStatus);

module.exports = router;