const express = require('express');
const { markAttendance, getAttendance } = require('../controllers/attendance.controller');
const { authorize } = require('../middlewares/rbac.middleware');

const router = express.Router();

router.get('/', authorize('SUPER_ADMIN', 'SCHOOL_ADMIN', 'STAFF', 'PARENT'), getAttendance);
router.post('/', authorize('SUPER_ADMIN', 'SCHOOL_ADMIN', 'STAFF'), markAttendance);

module.exports = router;