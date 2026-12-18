const express = require('express');
const { wrap } = require('../middleware');
const { auth, adminOnly } = require('../middleware');
const { listDuplicates, analyzeOrdersWithAI } = require('../controllers/duplicate.controller');
const router = express.Router();
router.use(auth, adminOnly);
router.get('/', wrap(listDuplicates));
router.post('/analyze-ai', wrap(analyzeOrdersWithAI));
module.exports = router;
