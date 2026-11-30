const express = require('express');
const Reminder = require('../models/Reminder');

const router = express.Router();

router.get('/', async (req, res, next) => {
  try {
    const reminders = await Reminder.find().sort({ completed: 1, dueDate: 1 });
    res.json(reminders);
  } catch (err) {
    next(err);
  }
});

router.post('/', async (req, res, next) => {
  try {
    const { title, dueDate, dueTimeText, priority } = req.body;
    if (!title) {
      return res.status(400).json({ error: 'Reminder title is required' });
    }
    const reminder = await Reminder.create({
      title,
      dueDate: dueDate ? new Date(dueDate) : new Date(),
      dueTimeText: dueTimeText || '09:00 AM',
      priority: priority || 'medium',
    });
    res.status(201).json(reminder);
  } catch (err) {
    next(err);
  }
});

router.patch('/:id', async (req, res, next) => {
  try {
    const reminder = await Reminder.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!reminder) return res.status(404).json({ error: 'Reminder not found' });
    res.json(reminder);
  } catch (err) {
    next(err);
  }
});

router.delete('/:id', async (req, res, next) => {
  try {
    const reminder = await Reminder.findByIdAndDelete(req.params.id);
    if (!reminder) return res.status(404).json({ error: 'Reminder not found' });
    res.json({ success: true });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
