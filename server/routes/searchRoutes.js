const express = require('express');
const searchController = require('../controllers/searchController');
const { protect } = require('../middleware/auth');

const router = express.Router();

router.get('/', searchController.globalSearch);
router.get('/saved', protect, searchController.listSavedSearches);
router.post('/saved', protect, searchController.createSavedSearch);
router.delete('/saved/:id', protect, searchController.deleteSavedSearch);

module.exports = router;
