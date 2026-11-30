const express = require('express');
const Product = require('../models/Product');
const {
  createProductRecord,
  updateProductRecord,
  deleteProductRecord,
  adjustProductStock,
} = require('../services/businessService');

const router = express.Router();

router.get('/', async (req, res, next) => {
  try {
    const { search, category, stockStatus } = req.query;
    const filter = {};
    if (category && category !== 'all') {
      filter.category = category;
    }
    if (search) {
      const regex = new RegExp(String(search).trim(), 'i');
      filter.$or = [{ name: regex }, { category: regex }, { aliases: regex }];
    }

    let products = await Product.find(filter).sort({ name: 1 });
    if (stockStatus && stockStatus !== 'all') {
      products = products.filter((p) => p.stockStatus === stockStatus);
    }

    res.json(products);
  } catch (err) {
    next(err);
  }
});

router.post('/', async (req, res, next) => {
  try {
    const { name, price } = req.body;
    if (!name || price === undefined) {
      return res.status(400).json({ error: 'Product name and price are required' });
    }
    const result = await createProductRecord({ ...req.body, source: 'manual' });
    res.status(201).json(result.product);
  } catch (err) {
    next(err);
  }
});

router.patch('/:id', async (req, res, next) => {
  try {
    const result = await updateProductRecord({
      productId: req.params.id,
      updates: req.body,
      source: 'manual',
    });
    res.json(result.product);
  } catch (err) {
    next(err);
  }
});

router.delete('/:id', async (req, res, next) => {
  try {
    const result = await deleteProductRecord({
      productId: req.params.id,
      source: 'manual',
    });
    res.json(result);
  } catch (err) {
    next(err);
  }
});

router.post('/:id/adjust', async (req, res, next) => {
  try {
    const { type, quantity, note } = req.body;
    const result = await adjustProductStock({
      productId: req.params.id,
      type,
      quantity,
      note,
      source: 'manual',
    });
    res.json(result);
  } catch (err) {
    next(err);
  }
});

module.exports = router;
