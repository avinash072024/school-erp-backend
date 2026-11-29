const express = require('express');
const {
    listStudents,
    getStudentById,
    createStudent,
    updateStudent,
    deleteStudent,
} = require('../controllers/student.controller');
const { authorize } = require('../middlewares/rbac.middleware');

const router = express.Router();

router.get('/', authorize('SUPER_ADMIN', 'SCHOOL_ADMIN', 'STAFF', 'PARENT'), listStudents);
router.get('/:id', authorize('SUPER_ADMIN', 'SCHOOL_ADMIN', 'STAFF', 'PARENT'), getStudentById);
router.post('/', authorize('SUPER_ADMIN', 'SCHOOL_ADMIN', 'STAFF'), createStudent);
router.patch('/:id', authorize('SUPER_ADMIN', 'SCHOOL_ADMIN', 'STAFF'), updateStudent);
router.delete('/:id', authorize('SUPER_ADMIN', 'SCHOOL_ADMIN'), deleteStudent);

module.exports = router;