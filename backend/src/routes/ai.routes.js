const express = require('express');
const { wrap } = require('../middleware');
const { recommendProducts, recommendBulkOrder } = require('../controllers/ai.controller');

const router = express.Router();
router.post('/recommend', wrap(recommendProducts));
router.post('/bulk-recommend', wrap(recommendBulkOrder));
module.exports = router;
