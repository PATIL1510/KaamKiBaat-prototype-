const express = require('express');
const { seedDatabase } = require('../config/seed');

const router = express.Router();

router.post('/reset-demo', async (req, res, next) => {
  try {
    const summary = await seedDatabase();
    res.json({
      success: true,
      message: 'Demo dataset restored cleanly.',
      ...summary,
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
