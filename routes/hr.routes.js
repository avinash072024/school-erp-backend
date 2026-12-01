const express = require('express');
const {
    listStaffProfiles,
    upsertStaffProfile,
    listLeaves,
    applyLeave,
    reviewLeave,
    listPayrolls,
    generateMonthlyPayroll,
    markPayrollPaid,
} = require('../controllers/hr.controller');
const { authorize } = require('../middlewares/rbac.middleware');

const router = express.Router();

// Staff Profiles
router.get('/staff', authorize('SUPER_ADMIN', 'SCHOOL_ADMIN', 'STAFF', 'DRIVER'), listStaffProfiles);
router.post('/staff', authorize('SUPER_ADMIN', 'SCHOOL_ADMIN'), upsertStaffProfile);

// Leaves
router.get('/leaves', authorize('SUPER_ADMIN', 'SCHOOL_ADMIN', 'STAFF', 'DRIVER'), listLeaves);
router.post('/leaves', authorize('SUPER_ADMIN', 'SCHOOL_ADMIN', 'STAFF', 'DRIVER'), applyLeave);
router.patch('/leaves/:id/review', authorize('SUPER_ADMIN', 'SCHOOL_ADMIN'), reviewLeave);

// Payroll
router.get('/payroll', authorize('SUPER_ADMIN', 'SCHOOL_ADMIN', 'STAFF', 'DRIVER'), listPayrolls);
router.post('/payroll/generate', authorize('SUPER_ADMIN', 'SCHOOL_ADMIN'), generateMonthlyPayroll);
router.patch('/payroll/:id/pay', authorize('SUPER_ADMIN', 'SCHOOL_ADMIN'), markPayrollPaid);

module.exports = router;