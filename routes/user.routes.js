const express = require('express');
const { listUsers, createUser } = require('../controllers/user.controller');
const { authorize } = require('../middlewares/rbac.middleware');

const router = express.Router();

router.use(authorize('SUPER_ADMIN', 'SCHOOL_ADMIN'));

router.get('/', listUsers);
router.post('/', createUser);

module.exports = router;