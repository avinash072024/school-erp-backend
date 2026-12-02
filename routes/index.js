const express = require('express');
const { protect } = require('../middlewares/auth.middleware');
const { enforceTenant } = require('../middlewares/tenant.middleware');
const { getDashboardSummary } = require('../services/report.service');
const { sendSuccess } = require('../utils/apiResponse');

const authRoutes = require('./auth.routes');
const studentRoutes = require('./student.routes');
const attendanceRoutes = require('./attendance.routes');
const feeRoutes = require('./fee.routes');
const transportRoutes = require('./transport.routes');
const usersRoutes = require('./user.routes');
const academicRoutes = require('./academic.routes');
const hrRoutes = require('./hr.routes');
const libraryInventoryRoutes = require('./library-inventory.routes');
const communicationRoutes = require('./communication.routes');
const tenantRoutes = require('./tenant.routes');

const router = express.Router();

router.use('/auth', authRoutes);

// All protected ERP routes below enforce authentication + multi-tenant isolation
router.use(protect, enforceTenant);

router.get('/dashboard/summary', async (req, res, next) => {
    try {
        const summary = await getDashboardSummary(req.tenantId);
        return sendSuccess(res, { data: summary });
    } catch (err) {
        next(err);
    }
});

router.use('/students', studentRoutes);
router.use('/attendance', attendanceRoutes);
router.use('/fees', feeRoutes);
router.use('/transport', transportRoutes);
router.use('/users', usersRoutes);
router.use('/academics', academicRoutes);
router.use('/hr', hrRoutes);
router.use('/library-inventory', libraryInventoryRoutes);
router.use('/communications', communicationRoutes);
router.use('/tenants', tenantRoutes);

module.exports = router;