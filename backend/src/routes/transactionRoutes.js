const express = require('express');
const crypto = require('crypto');
const Product = require('../models/Product');
const Transaction = require('../models/Transaction');
const { adjustProductStock } = require('../services/businessService');

const router = express.Router();

router.get('/', async (req, res, next) => {
  try {
    const { type, status, search, limit } = req.query;
    const filter = {};
    if (type && type !== 'all') filter.type = type;
    if (status && status !== 'all') filter.status = status;
    if (search) {
      const regex = new RegExp(String(search).trim(), 'i');
      filter.$or = [
        { description: regex },
        { productName: regex },
        { customerName: regex },
      ];
    }

    const max = Math.min(Number(limit) || 100, 500);
    const transactions = await Transaction.find(filter).sort({ createdAt: -1 }).limit(max);
    res.json(transactions);
  } catch (err) {
    next(err);
  }
});

router.post('/sale', async (req, res, next) => {
  try {
    const { items } = req.body;
    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ error: 'Sale items are required' });
    }

    // Pre-validate all items & aggregated stock before mutating any product
    const qtyByProductId = new Map();
    for (const item of items) {
      const qty = Number(item.quantity);
      if (!item.productId || !qty || qty <= 0) {
        return res.status(400).json({ error: 'Each sale item needs a valid productId and positive quantity' });
      }
      qtyByProductId.set(
        String(item.productId),
        (qtyByProductId.get(String(item.productId)) || 0) + qty
      );
    }

    const products = await Product.find({ _id: { $in: Array.from(qtyByProductId.keys()) } });
    const productMap = new Map(products.map((p) => [String(p._id), p]));

    for (const [prodId, totalQty] of qtyByProductId.entries()) {
      const prod = productMap.get(prodId);
      if (!prod) {
        return res.status(404).json({ error: 'Product not found' });
      }
      if (prod.stock < totalQty) {
        return res.status(400).json({
          error: `Insufficient stock for ${prod.name}. Available: ${prod.stock} ${prod.unit}, requested: ${totalQty} ${prod.unit}.`,
        });
      }
    }

    const batchId = items.length > 1 ? crypto.randomUUID() : null;
    const results = [];
    for (const item of items) {
      const result = await adjustProductStock({
        productId: item.productId,
        type: 'sale',
        quantity: item.quantity,
        note: item.note || '',
        batchId,
      });
      results.push(result.transaction);
    }

    res.status(201).json({ success: true, transactions: results });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
