const express = require('express');
const {
    listNotices,
    createNotice,
    deleteNotice,
    listRoomMessages,
} = require('../controllers/communication.controller');
const { authorize } = require('../middlewares/rbac.middleware');

const router = express.Router();

// Notices
router.get('/notices', authorize('SUPER_ADMIN', 'SCHOOL_ADMIN', 'TEACHING STAFF', 'PARENT', 'DRIVER'), listNotices);
router.post('/notices', authorize('SUPER_ADMIN', 'SCHOOL_ADMIN', 'TEACHING STAFF'), createNotice);
router.delete('/notices/:id', authorize('SUPER_ADMIN', 'SCHOOL_ADMIN'), deleteNotice);

// Chat History
router.get('/messages', authorize('SUPER_ADMIN', 'SCHOOL_ADMIN', 'TEACHING STAFF', 'PARENT', 'DRIVER'), listRoomMessages);

module.exports = router;