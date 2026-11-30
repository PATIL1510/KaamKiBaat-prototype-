const Product = require('../models/Product');
const Customer = require('../models/Customer');
const Transaction = require('../models/Transaction');
const Reminder = require('../models/Reminder');

function getIstDateString(date = new Date()) {
  return date.toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
}

function startOfToday() {
  return new Date(`${getIstDateString()}T00:00:00.000+05:30`);
}

async function getDashboardMetrics() {
  const today = startOfToday();

  const [products, customers, todayTxns, recentActivity, pendingReminders] = await Promise.all([
    Product.find().sort({ name: 1 }),
    Customer.find(),
    Transaction.find({ createdAt: { $gte: today }, status: 'completed' }),
    Transaction.find().sort({ createdAt: -1 }).limit(10),
    Reminder.find({ completed: false }).sort({ dueDate: 1 }).limit(5),
  ]);

  let todaySales = 0;
  let todayProfit = 0;
  for (const tx of todayTxns) {
    if (tx.type === 'sale') {
      todaySales += tx.amount || 0;
      todayProfit += tx.profit || 0;
    }
  }

  const pendingUdhaar = customers.reduce((sum, c) => sum + (c.creditBalance || 0), 0);
  const totalAdvance = customers.reduce((sum, c) => sum + (c.advanceBalance || 0), 0);
  const lowStockItems = products.filter((p) => p.stock <= p.minStock);

  return {
    todaySales,
    todayProfit,
    todayTransactionsCount: todayTxns.length,
    pendingUdhaar,
    totalAdvance,
    lowStockCount: lowStockItems.length,
    lowStockItems,
    recentActivity,
    pendingReminders,
  };
}

async function getDailySummary() {
  const today = startOfToday();
  const [todayTxns, products, customers] = await Promise.all([
    Transaction.find({ createdAt: { $gte: today }, status: 'completed' }).sort({ createdAt: -1 }),
    Product.find(),
    Customer.find(),
  ]);

  let totalSales = 0;
  let totalProfit = 0;
  let creditGiven = 0;
  let cashCollected = 0;
  let inventoryAddedCount = 0;

  for (const tx of todayTxns) {
    if (tx.type === 'sale') {
      totalSales += tx.amount || 0;
      totalProfit += tx.profit || 0;
    } else if (tx.type === 'credit') {
      creditGiven += tx.amount || 0;
    } else if (tx.type === 'payment') {
      cashCollected += tx.amount || 0;
    } else if (tx.type === 'inventory_add') {
      inventoryAddedCount += 1;
    }
  }

  const pendingUdhaar = customers.reduce((sum, c) => sum + (c.creditBalance || 0), 0);
  const lowStockItems = products.filter((p) => p.stock <= p.minStock);
  const lowNames = lowStockItems.map((p) => p.name).join(', ');

  const dateLabel = new Date().toLocaleDateString('en-IN', {
    timeZone: 'Asia/Kolkata',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });

  const whatsappText =
    `*KaamKiBaat - Aaj Ka Hisaab (${dateLabel})*\n` +
    `--------------------------------\n` +
    `Total Sales: ₹${totalSales.toLocaleString('en-IN')}\n` +
    `Estimated Profit: ₹${totalProfit.toLocaleString('en-IN')}\n` +
    `Transactions: ${todayTxns.length}\n` +
    `New Udhaar Given: ₹${creditGiven.toLocaleString('en-IN')}\n` +
    `Payments Collected: ₹${cashCollected.toLocaleString('en-IN')}\n` +
    `Total Pending Udhaar: ₹${pendingUdhaar.toLocaleString('en-IN')}\n` +
    `Low Stock Watchlist: ${lowStockItems.length > 0 ? lowNames : 'None'}`;

  return {
    date: new Date().toISOString(),
    totalSales,
    totalProfit,
    transactionsCount: todayTxns.length,
    creditGiven,
    cashCollected,
    inventoryAddedCount,
    pendingUdhaar,
    lowStockItems,
    whatsappText,
  };
}

async function createProductRecord({
  name,
  category = 'General',
  unit = 'unit',
  stock = 0,
  minStock = 5,
  price,
  costPrice = 0,
  aliases,
  batchId = null,
}) {
  const existing = await Product.findOne({ name: new RegExp(`^${name.trim()}$`, 'i') });
  if (existing) {
    const err = new Error(`Product "${existing.name}" already exists in inventory.`);
    err.statusCode = 400;
    throw err;
  }

  const cleanName = name.trim();
  const normalizedAliases = Array.isArray(aliases) && aliases.length > 0
    ? aliases
    : [cleanName.toLowerCase()];

  const product = await Product.create({
    name: cleanName,
    category,
    unit,
    stock: Math.max(0, Number(stock) || 0),
    minStock: Math.max(0, Number(minStock) || 5),
    price: Math.max(0, Number(price) || 0),
    costPrice: Math.max(0, Number(costPrice) || Math.round((Number(price) || 0) * 0.85)),
    aliases: normalizedAliases,
  });

  const message = `Added product ${product.name} (${product.stock} ${product.unit}, ₹${product.price}/${product.unit})`;
  const transaction = await Transaction.create({
    type: 'inventory_add',
    status: 'completed',
    description: message,
    quantity: product.stock,
    unit: product.unit,
    product: product._id,
    productName: product.name,
    batchId,
    previousState: { createdProductId: product._id },
  });

  return { product, transaction, message };
}

async function updateProductRecord({ productId, updates, batchId = null }) {
  const product = await Product.findById(productId);
  if (!product) {
    const err = new Error('Product not found');
    err.statusCode = 404;
    throw err;
  }

  const prevSnapshot = {
    name: product.name,
    price: product.price,
    costPrice: product.costPrice,
    stock: product.stock,
    minStock: product.minStock,
    unit: product.unit,
    category: product.category,
    isOrdered: product.isOrdered,
  };

  const changedFields = [];
  if (updates.name && updates.name.trim() !== product.name) {
    product.name = updates.name.trim();
    if (!product.aliases.includes(product.name.toLowerCase())) {
      product.aliases.push(product.name.toLowerCase());
    }
    changedFields.push(`name "${product.name}"`);
  }
  if (updates.price !== undefined && Number(updates.price) >= 0) {
    product.price = Number(updates.price);
    changedFields.push(`price ₹${product.price}`);
  }
  if (updates.costPrice !== undefined && Number(updates.costPrice) >= 0) {
    product.costPrice = Number(updates.costPrice);
    changedFields.push(`cost ₹${product.costPrice}`);
  }
  if (updates.minStock !== undefined && Number(updates.minStock) >= 0) {
    product.minStock = Number(updates.minStock);
    changedFields.push(`min stock ${product.minStock} ${product.unit}`);
  }
  if (updates.stock !== undefined && Number(updates.stock) >= 0) {
    product.stock = Number(updates.stock);
    changedFields.push(`stock ${product.stock} ${product.unit}`);
  }
  if (updates.unit) {
    product.unit = updates.unit.trim();
    changedFields.push(`unit ${product.unit}`);
  }
  if (updates.category) {
    product.category = updates.category.trim();
    changedFields.push(`category ${product.category}`);
  }
  if (updates.isOrdered !== undefined) {
    product.isOrdered = Boolean(updates.isOrdered);
    changedFields.push(product.isOrdered ? 'marked ordered' : 'unmarked ordered');
  }

  await product.save();

  const message = `Updated ${product.name}: ${changedFields.join(', ')}`;
  const transaction = await Transaction.create({
    type: 'inventory_add',
    status: 'completed',
    description: message,
    product: product._id,
    productName: product.name,
    batchId,
    previousState: { productUpdate: prevSnapshot },
  });

  return { product, transaction, message };
}

async function deleteProductRecord({ productId, batchId = null }) {
  const product = await Product.findById(productId);
  if (!product) {
    const err = new Error('Product not found');
    err.statusCode = 404;
    throw err;
  }

  const deletedSnapshot = product.toObject();
  delete deletedSnapshot.stockStatus;
  await Product.findByIdAndDelete(productId);

  const message = `Deleted product ${product.name}`;
  const transaction = await Transaction.create({
    type: 'inventory_reduce',
    status: 'completed',
    description: message,
    productName: product.name,
    batchId,
    previousState: { deletedProduct: deletedSnapshot },
  });

  return { deletedProduct: deletedSnapshot, transaction, message };
}

async function adjustProductStock({
  productId,
  type,
  quantity = 0,
  note = '',
  batchId = null,
}) {
  const product = await Product.findById(productId);
  if (!product) {
    const err = new Error('Product not found');
    err.statusCode = 404;
    throw err;
  }

  if (type === 'mark_ordered') {
    product.isOrdered = !product.isOrdered;
    await product.save();
    return {
      product,
      transaction: null,
      message: product.isOrdered
        ? `${product.name} marked as ordered`
        : `${product.name} unmarked from ordered`,
    };
  }

  const qty = Number(quantity);
  if (!qty || qty <= 0) {
    const err = new Error('Quantity must be greater than zero');
    err.statusCode = 400;
    throw err;
  }

  const previousStock = product.stock;

  if ((type === 'reduce' || type === 'damage' || type === 'sale') && product.stock < qty) {
    const err = new Error(
      `Insufficient stock for ${product.name}. Available: ${product.stock} ${product.unit}, requested: ${qty} ${product.unit}.`
    );
    err.statusCode = 400;
    throw err;
  }

  let txType = 'inventory_add';
  let description = '';
  let amount = 0;
  let profit = 0;

  if (type === 'add') {
    product.stock += qty;
    product.isOrdered = false;
    product.lastRestockedAt = new Date();
    txType = 'inventory_add';
    description = `Added ${qty} ${product.unit} ${product.name}${note ? ` (${note})` : ''}`;
  } else if (type === 'sale') {
    product.stock -= qty;
    txType = 'sale';
    amount = Number((qty * product.price).toFixed(2));
    const cost = product.costPrice > 0 ? product.costPrice : product.price * 0.85;
    profit = Number((qty * (product.price - cost)).toFixed(2));
    description = `Sold ${qty} ${product.unit} ${product.name}${note ? ` (${note})` : ''}`;
  } else if (type === 'damage') {
    product.stock -= qty;
    txType = 'inventory_damage';
    description = `Damaged ${qty} ${product.unit} ${product.name}${note ? ` (${note})` : ''}`;
  } else if (type === 'reduce') {
    product.stock -= qty;
    txType = 'inventory_reduce';
    description = `Reduced ${qty} ${product.unit} ${product.name}${note ? ` (${note})` : ''}`;
  } else {
    const err = new Error('Invalid adjustment type');
    err.statusCode = 400;
    throw err;
  }

  await product.save();

  const transaction = await Transaction.create({
    type: txType,
    status: 'completed',
    description,
    amount,
    profit,
    quantity: qty,
    unit: product.unit,
    product: product._id,
    productName: product.name,
    batchId,
    previousState: { productStock: previousStock },
  });

  return { product, transaction, message: description };
}

async function createCustomerRecord({
  name,
  phone = '',
  address = '',
  creditLimit = 5000,
  notes = '',
  batchId = null,
}) {
  const existing = await Customer.findOne({ name: new RegExp(`^${name.trim()}$`, 'i') });
  if (existing) {
    const err = new Error(`Customer "${existing.name}" already exists.`);
    err.statusCode = 400;
    throw err;
  }

  const customer = await Customer.create({
    name: name.trim(),
    phone: String(phone || '').trim(),
    address: String(address || '').trim(),
    creditLimit: Math.max(0, Number(creditLimit) || 5000),
    notes: String(notes || '').trim(),
  });

  const message = `Added customer ${customer.name}`;
  const transaction = await Transaction.create({
    type: 'credit',
    status: 'completed',
    description: `Added new customer ${customer.name}${customer.phone ? ` (${customer.phone})` : ''}`,
    customer: customer._id,
    customerName: customer.name,
    batchId,
    previousState: { createdCustomerId: customer._id },
  });

  return { customer, transaction, message };
}

async function updateCustomerRecord({ customerId, updates, batchId = null }) {
  const customer = await Customer.findById(customerId);
  if (!customer) {
    const err = new Error('Customer not found');
    err.statusCode = 404;
    throw err;
  }

  const prevSnapshot = {
    name: customer.name,
    phone: customer.phone,
    address: customer.address,
    creditLimit: customer.creditLimit,
    notes: customer.notes,
  };

  const changed = [];
  if (updates.name && updates.name.trim() !== customer.name) {
    customer.name = updates.name.trim();
    changed.push(`name ${customer.name}`);
  }
  if (updates.phone !== undefined) {
    customer.phone = String(updates.phone).trim();
    changed.push(`phone ${customer.phone}`);
  }
  if (updates.address !== undefined) {
    customer.address = String(updates.address).trim();
    changed.push(`address ${customer.address}`);
  }
  if (updates.creditLimit !== undefined && Number(updates.creditLimit) >= 0) {
    customer.creditLimit = Number(updates.creditLimit);
    changed.push(`credit limit ₹${customer.creditLimit}`);
  }
  if (updates.notes !== undefined) {
    customer.notes = String(updates.notes).trim();
    changed.push('notes');
  }

  await customer.save();

  const message = `Updated customer ${customer.name}: ${changed.join(', ')}`;
  const transaction = await Transaction.create({
    type: 'credit',
    status: 'completed',
    description: message,
    customer: customer._id,
    customerName: customer.name,
    batchId,
    previousState: { customerUpdate: prevSnapshot },
  });

  return { customer, transaction, message };
}

async function deleteCustomerRecord({ customerId, batchId = null }) {
  const customer = await Customer.findById(customerId);
  if (!customer) {
    const err = new Error('Customer not found');
    err.statusCode = 404;
    throw err;
  }

  const deletedSnapshot = customer.toObject();
  await Customer.findByIdAndDelete(customerId);

  const message = `Deleted customer ${customer.name}`;
  const transaction = await Transaction.create({
    type: 'payment',
    status: 'completed',
    description: message,
    customerName: customer.name,
    batchId,
    previousState: { deletedCustomer: deletedSnapshot },
  });

  return { deletedCustomer: deletedSnapshot, transaction, message };
}

async function recordCustomerCredit({
  customerId,
  amount,
  description = '',
  batchId = null,
}) {
  const customer = await Customer.findById(customerId);
  if (!customer) {
    const err = new Error('Customer not found');
    err.statusCode = 404;
    throw err;
  }

  const amt = Number(amount);
  if (!amt || amt <= 0) {
    const err = new Error('Amount must be greater than zero');
    err.statusCode = 400;
    throw err;
  }

  const prevCredit = customer.creditBalance;
  const prevAdvance = customer.advanceBalance || 0;

  let remainingCredit = amt;
  if (customer.advanceBalance > 0) {
    const absorbed = Math.min(customer.advanceBalance, remainingCredit);
    customer.advanceBalance -= absorbed;
    remainingCredit -= absorbed;
  }
  customer.creditBalance += remainingCredit;
  await customer.save();

  const message = description || `Added ₹${amt} udhaar for ${customer.name}`;
  const transaction = await Transaction.create({
    type: 'credit',
    status: 'completed',
    description: message,
    amount: amt,
    customer: customer._id,
    customerName: customer.name,
    batchId,
    previousState: {
      customerCreditBalance: prevCredit,
      customerAdvanceBalance: prevAdvance,
    },
  });

  return { customer, transaction, message };
}

async function recordCustomerPayment({
  customerId,
  amount,
  description = '',
  batchId = null,
}) {
  const customer = await Customer.findById(customerId);
  if (!customer) {
    const err = new Error('Customer not found');
    err.statusCode = 404;
    throw err;
  }

  const amt = Number(amount);
  if (!amt || amt <= 0) {
    const err = new Error('Amount must be greater than zero');
    err.statusCode = 400;
    throw err;
  }

  const prevCredit = customer.creditBalance;
  const prevAdvance = customer.advanceBalance || 0;

  let advanceNote = '';
  if (amt <= customer.creditBalance) {
    customer.creditBalance -= amt;
  } else {
    const extra = amt - customer.creditBalance;
    customer.creditBalance = 0;
    customer.advanceBalance = (customer.advanceBalance || 0) + extra;
    advanceNote = ` (₹${extra} advance saved)`;
  }

  await customer.save();

  const message =
    description || `Payment of ₹${amt} received from ${customer.name}${advanceNote}`;
  const transaction = await Transaction.create({
    type: 'payment',
    status: 'completed',
    description: message,
    amount: amt,
    customer: customer._id,
    customerName: customer.name,
    batchId,
    previousState: {
      customerCreditBalance: prevCredit,
      customerAdvanceBalance: prevAdvance,
    },
  });

  return { customer, transaction, message };
}

module.exports = {
  getDashboardMetrics,
  getDailySummary,
  createProductRecord,
  updateProductRecord,
  deleteProductRecord,
  adjustProductStock,
  createCustomerRecord,
  updateCustomerRecord,
  deleteCustomerRecord,
  recordCustomerCredit,
  recordCustomerPayment,
};
