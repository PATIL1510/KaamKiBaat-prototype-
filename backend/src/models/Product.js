const mongoose = require('mongoose');

const productSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    category: { type: String, default: 'General', trim: true },
    unit: { type: String, default: 'unit', trim: true },
    stock: { type: Number, required: true, default: 0, min: 0 },
    minStock: { type: Number, default: 5, min: 0 },
    price: { type: Number, required: true, default: 0, min: 0 },
    costPrice: { type: Number, default: 0, min: 0 },
    aliases: [{ type: String, trim: true, lowercase: true }],
    isOrdered: { type: Boolean, default: false },
    lastRestockedAt: { type: Date, default: null },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

productSchema.virtual('stockStatus').get(function () {
  if (this.stock <= 0) return 'out_of_stock';
  if (this.stock <= this.minStock) return 'low';
  return 'healthy';
});

module.exports = mongoose.model('Product', productSchema);
