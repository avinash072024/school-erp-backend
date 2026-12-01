const express = require('express');
const {
    listSubjects,
    createSubject,
    listExams,
    createExam,
    togglePublishExam,
    submitBulkMarks,
    getExamResults,
} = require('../controllers/academic.controller');
const { authorize } = require('../middlewares/rbac.middleware');

const router = express.Router();

// Subjects
router.get('/subjects', authorize('SUPER_ADMIN', 'SCHOOL_ADMIN', 'STAFF', 'PARENT'), listSubjects);
router.post('/subjects', authorize('SUPER_ADMIN', 'SCHOOL_ADMIN', 'STAFF'), createSubject);

// Exams
router.get('/exams', authorize('SUPER_ADMIN', 'SCHOOL_ADMIN', 'STAFF', 'PARENT'), listExams);
router.post('/exams', authorize('SUPER_ADMIN', 'SCHOOL_ADMIN', 'STAFF'), createExam);
router.patch('/exams/:id/publish', authorize('SUPER_ADMIN', 'SCHOOL_ADMIN'), togglePublishExam);

// Marks & Results
router.post('/results/bulk', authorize('SUPER_ADMIN', 'SCHOOL_ADMIN', 'STAFF'), submitBulkMarks);
router.get('/results', authorize('SUPER_ADMIN', 'SCHOOL_ADMIN', 'STAFF', 'PARENT'), getExamResults);

module.exports = router;