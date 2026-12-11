const express = require('express');
const { wrap, auth, adminOnly } = require('../middleware');
const { listDuplicates } = require('../controllers/duplicate.controller');

const router = express.Router();
router.get('/', auth, adminOnly, wrap(listDuplicates));
module.exports = router;
