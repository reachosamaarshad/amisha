const express = require('express');
const router = express.Router();
const githubController = require('../controllers/githubController');

router.get('/sync', githubController.syncData);
router.post('/data/:collection', githubController.getData);

module.exports = router;
