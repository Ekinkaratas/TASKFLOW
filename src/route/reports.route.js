const express = require('express');
const router = express.Router();

const reportsController = require('../controller/reports.controller');
const {
  validateReportsStatus,
} = require('../middleware/validation.middleware');

router.get('/summary', reportsController.getSummary);
router.get(
  '/:status',
  validateReportsStatus,
  reportsController.getCountByStatus
);

module.exports = router;
