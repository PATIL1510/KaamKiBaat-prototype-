const express = require('express');
const { getDashboardMetrics, getDailySummary } = require('../services/businessService');

const router = express.Router();

router.get('/metrics', async (req, res, next) => {
  try {
    const metrics = await getDashboardMetrics();
    res.json(metrics);
  } catch (err) {
    next(err);
  }
});

router.get('/daily-summary', async (req, res, next) => {
  try {
    const summary = await getDailySummary();
    res.json(summary);
  } catch (err) {
    next(err);
  }
});

module.exports = router;
