const express = require('express');
const Reminder = require('../models/Reminder');

const router = express.Router();

function parseIstReminderDate(dueDate, dueTimeText) {
  const datePart =
    typeof dueDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(dueDate.trim())
      ? dueDate.trim()
      : dueDate
      ? new Date(dueDate).toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' })
      : new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });

  let hour = 9;
  let minute = 0;
  if (typeof dueTimeText === 'string') {
    const match = dueTimeText.trim().match(/^(\d{1,2}):(\d{2})\s*(AM|PM)?$/i);
    if (match) {
      hour = parseInt(match[1], 10);
      minute = parseInt(match[2], 10);
      const meridiem = match[3] ? match[3].toUpperCase() : '';
      if (meridiem === 'PM' && hour < 12) hour += 12;
      if (meridiem === 'AM' && hour === 12) hour = 0;
    }
  }

  const hh = String(Math.min(23, Math.max(0, hour))).padStart(2, '0');
  const mm = String(Math.min(59, Math.max(0, minute))).padStart(2, '0');
  return new Date(`${datePart}T${hh}:${mm}:00.000+05:30`);
}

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
    const timeText = dueTimeText || '09:00 AM';
    const reminder = await Reminder.create({
      title,
      dueDate: parseIstReminderDate(dueDate, timeText),
      dueTimeText: timeText,
      priority: priority || 'medium',
    });
    res.status(201).json(reminder);
  } catch (err) {
    next(err);
  }
});

router.patch('/:id', async (req, res, next) => {
  try {
    const updates = { ...req.body };
    if (updates.dueDate !== undefined) {
      updates.dueDate = parseIstReminderDate(updates.dueDate, updates.dueTimeText);
    }
    const reminder = await Reminder.findByIdAndUpdate(req.params.id, updates, { new: true });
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
