const express = require('express');
const { listRoutes, createRoute, updateLocation } = require('../controllers/transport.controller');
const { authorize } = require('../middlewares/rbac.middleware');

const router = express.Router();

router.get('/', authorize('SUPER_ADMIN', 'SCHOOL_ADMIN', 'STAFF', 'PARENT', 'DRIVER'), listRoutes);
router.post('/', authorize('SUPER_ADMIN', 'SCHOOL_ADMIN'), createRoute);
router.patch('/:id/location', authorize('SUPER_ADMIN', 'SCHOOL_ADMIN', 'DRIVER'), updateLocation);

module.exports = router;