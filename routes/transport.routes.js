// const express = require('express');
// const { listRoutes, createRoute, updateLocation } = require('../controllers/transport.controller');
// const { authorize } = require('../middlewares/rbac.middleware');

// const router = express.Router();

// router.get('/', authorize('SUPER_ADMIN', 'SCHOOL_ADMIN', 'TEACHING_STAFF', 'NON_TEACHING_STAFF', 'PARENT', 'DRIVER'), listRoutes);
// router.post('/', authorize('SUPER_ADMIN', 'SCHOOL_ADMIN'), createRoute);
// router.patch('/:id/location', authorize('SUPER_ADMIN', 'SCHOOL_ADMIN', 'DRIVER'), updateLocation);

// module.exports = router;




const express = require('express');
const {
    listRoutes,
    createRoute,
    updateRoute,
    updateLocation,
    assignStudentRoute,
} = require('../controllers/transport.controller');
const { authorize } = require('../middlewares/rbac.middleware');

const router = express.Router();

router.get('/', authorize('SUPER_ADMIN', 'SCHOOL_ADMIN', 'TEACHING_STAFF', 'NON_TEACHING_STAFF', 'PARENT', 'DRIVER'), listRoutes);
router.post('/', authorize('SUPER_ADMIN', 'SCHOOL_ADMIN'), createRoute);
router.patch('/:id', authorize('SUPER_ADMIN', 'SCHOOL_ADMIN'), updateRoute);
router.patch('/:id/location', authorize('SUPER_ADMIN', 'SCHOOL_ADMIN', 'DRIVER'), updateLocation);
router.post('/assign-student', authorize('SUPER_ADMIN', 'SCHOOL_ADMIN', 'TEACHING_STAFF', 'NON_TEACHING_STAFF'), assignStudentRoute);

module.exports = router;