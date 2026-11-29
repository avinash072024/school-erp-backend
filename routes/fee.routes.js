const express = require('express');
const { listInvoices, createInvoice, recordPayment } = require('../controllers/fee.controller');
const { authorize } = require('../middlewares/rbac.middleware');

const router = express.Router();

router.get('/', authorize('SUPER_ADMIN', 'SCHOOL_ADMIN', 'STAFF', 'PARENT'), listInvoices);
router.post('/', authorize('SUPER_ADMIN', 'SCHOOL_ADMIN', 'STAFF'), createInvoice);
router.post('/:id/payments', authorize('SUPER_ADMIN', 'SCHOOL_ADMIN', 'STAFF'), recordPayment);

module.exports = router;