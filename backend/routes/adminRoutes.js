const express = require('express');
const { getAdminOverview } = require('../controllers/adminController');
const authGuard = require('../middleware/authGuard');
const authorize = require('../middleware/authorize');

const router = express.Router();

router.get('/overview', authGuard, authorize('admin'), getAdminOverview);

module.exports = router;
