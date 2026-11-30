const mongoose = require('mongoose');

const transactionSchema = new mongoose.Schema(
  {
    type: {
      type: String,
      enum: [
        'sale',
        'inventory_add',
        'inventory_reduce',
        'inventory_damage',
        'credit',
        'payment',
        'reminder',
      ],
      required: true,
    },
    status: {
      type: String,
      enum: ['completed', 'undone'],
      default: 'completed',
    },
    description: { type: String, required: true },
    amount: { type: Number, default: 0 },
    profit: { type: Number, default: 0 },
    quantity: { type: Number, default: 0 },
    unit: { type: String, default: '' },
    product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', default: null },
    productName: { type: String, default: '' },
    customer: { type: mongoose.Schema.Types.ObjectId, ref: 'Customer', default: null },
    customerName: { type: String, default: '' },
    batchId: { type: String, default: null },
    previousState: { type: mongoose.Schema.Types.Mixed, default: null },
    undoneAt: { type: Date, default: null },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Transaction', transactionSchema);
