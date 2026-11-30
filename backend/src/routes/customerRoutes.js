const express = require('express');
const Customer = require('../models/Customer');
const Transaction = require('../models/Transaction');
const {
  createCustomerRecord,
  updateCustomerRecord,
  deleteCustomerRecord,
  recordCustomerCredit,
  recordCustomerPayment,
} = require('../services/businessService');

const router = express.Router();

router.get('/', async (req, res, next) => {
  try {
    const { search } = req.query;
    const filter = {};
    if (search) {
      const regex = new RegExp(String(search).trim(), 'i');
      filter.$or = [{ name: regex }, { phone: regex }, { address: regex }];
    }
    const customers = await Customer.find(filter).sort({ creditBalance: -1, name: 1 });
    res.json(customers);
  } catch (err) {
    next(err);
  }
});

router.post('/', async (req, res, next) => {
  try {
    const { name } = req.body;
    if (!name) {
      return res.status(400).json({ error: 'Customer name is required' });
    }
    const result = await createCustomerRecord({ ...req.body, source: 'manual' });
    res.status(201).json(result.customer);
  } catch (err) {
    next(err);
  }
});

router.patch('/:id', async (req, res, next) => {
  try {
    const result = await updateCustomerRecord({
      customerId: req.params.id,
      updates: req.body,
      source: 'manual',
    });
    res.json(result.customer);
  } catch (err) {
    next(err);
  }
});

router.delete('/:id', async (req, res, next) => {
  try {
    const result = await deleteCustomerRecord({
      customerId: req.params.id,
      source: 'manual',
    });
    res.json(result);
  } catch (err) {
    next(err);
  }
});

router.get('/:id/transactions', async (req, res, next) => {
  try {
    const txns = await Transaction.find({ customer: req.params.id }).sort({ createdAt: -1 }).limit(50);
    res.json(txns);
  } catch (err) {
    next(err);
  }
});

router.post('/:id/credit', async (req, res, next) => {
  try {
    const { amount, description } = req.body;
    const result = await recordCustomerCredit({
      customerId: req.params.id,
      amount,
      description,
      source: 'manual',
    });
    res.json(result);
  } catch (err) {
    next(err);
  }
});

router.post('/:id/payment', async (req, res, next) => {
  try {
    const { amount, description } = req.body;
    const result = await recordCustomerPayment({
      customerId: req.params.id,
      amount,
      description,
      source: 'manual',
    });
    res.json(result);
  } catch (err) {
    next(err);
  }
});

module.exports = router;
