const express = require('express');
const {
    listBooks,
    createBook,
    listBookIssues,
    issueBook,
    returnBook,
    listInventory,
    createInventoryItem,
    adjustInventoryStock,
} = require('../controllers/library-inventory.controller');
const { authorize } = require('../middlewares/rbac.middleware');

const router = express.Router();

// Library Catalog
router.get('/books', authorize('SUPER_ADMIN', 'SCHOOL_ADMIN', 'STAFF', 'PARENT'), listBooks);
router.post('/books', authorize('SUPER_ADMIN', 'SCHOOL_ADMIN', 'STAFF'), createBook);

// Circulation (Issue / Return)
router.get('/issues', authorize('SUPER_ADMIN', 'SCHOOL_ADMIN', 'STAFF'), listBookIssues);
router.post('/issues', authorize('SUPER_ADMIN', 'SCHOOL_ADMIN', 'STAFF'), issueBook);
router.patch('/issues/:id/return', authorize('SUPER_ADMIN', 'SCHOOL_ADMIN', 'STAFF'), returnBook);

// School Inventory & Assets
router.get('/inventory', authorize('SUPER_ADMIN', 'SCHOOL_ADMIN', 'STAFF'), listInventory);
router.post('/inventory', authorize('SUPER_ADMIN', 'SCHOOL_ADMIN', 'STAFF'), createInventoryItem);
router.patch('/inventory/:id/adjust', authorize('SUPER_ADMIN', 'SCHOOL_ADMIN', 'STAFF'), adjustInventoryStock);

module.exports = router;