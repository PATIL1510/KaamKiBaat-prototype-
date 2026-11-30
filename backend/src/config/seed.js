require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('./db');
const Product = require('../models/Product');
const Customer = require('../models/Customer');
const Transaction = require('../models/Transaction');
const Reminder = require('../models/Reminder');

async function seedDatabase() {
  await Promise.all([
    Product.deleteMany({}),
    Customer.deleteMany({}),
    Transaction.deleteMany({}),
    Reminder.deleteMany({}),
  ]);

  const products = await Product.insertMany([
    {
      name: 'Sugar',
      category: 'Staples',
      unit: 'kg',
      stock: 25,
      minStock: 10,
      price: 44,
      costPrice: 38,
      aliases: ['sugar', 'chini'],
    },
    {
      name: 'Maggi',
      category: 'Snacks & Instant',
      unit: 'packet',
      stock: 40,
      minStock: 15,
      price: 14,
      costPrice: 12,
      aliases: ['maggi', 'noodles'],
    },
    {
      name: 'Basmati Rice',
      category: 'Staples',
      unit: 'kg',
      stock: 30,
      minStock: 10,
      price: 90,
      costPrice: 75,
      aliases: ['rice', 'basmati'],
    },
    {
      name: 'Toor Dal',
      category: 'Staples',
      unit: 'kg',
      stock: 18,
      minStock: 8,
      price: 140,
      costPrice: 120,
      aliases: ['dal', 'toor dal'],
    },
    {
      name: 'Fortune Cooking Oil',
      category: 'Oils & Ghee',
      unit: 'litre',
      stock: 15,
      minStock: 6,
      price: 145,
      costPrice: 128,
      aliases: ['oil', 'cooking oil'],
    },
    {
      name: 'Tata Salt',
      category: 'Staples',
      unit: 'packet',
      stock: 28,
      minStock: 10,
      price: 25,
      costPrice: 21,
      aliases: ['salt', 'tata salt'],
    },
    {
      name: 'Amul Taaza Milk',
      category: 'Dairy',
      unit: 'packet',
      stock: 4,
      minStock: 10,
      price: 28,
      costPrice: 25,
      aliases: ['milk', 'amul milk'],
    },
    {
      name: 'Sliced Bread',
      category: 'Bakery',
      unit: 'packet',
      stock: 3,
      minStock: 8,
      price: 40,
      costPrice: 34,
      aliases: ['bread', 'sliced bread'],
    },
    {
      name: 'Parle-G Biscuits',
      category: 'Snacks & Instant',
      unit: 'packet',
      stock: 32,
      minStock: 12,
      price: 10,
      costPrice: 8,
      aliases: ['biscuits', 'parle-g'],
    },
    {
      name: 'Brooke Bond Tea',
      category: 'Beverages',
      unit: 'packet',
      stock: 14,
      minStock: 6,
      price: 120,
      costPrice: 102,
      aliases: ['tea'],
    },
  ]);

  const customers = await Customer.insertMany([
    {
      name: 'Ramesh Patil',
      phone: '9820112233',
      address: 'Shop 4, Main Bazaar',
      creditBalance: 1200,
      advanceBalance: 0,
      creditLimit: 5000,
      notes: 'Regular monthly kirana customer',
    },
    {
      name: 'Suresh Sharma',
      phone: '9820445566',
      address: 'Gali No. 2, Shanti Nagar',
      creditBalance: 650,
      advanceBalance: 0,
      creditLimit: 3000,
      notes: 'Pays every Saturday',
    },
    {
      name: 'Suresh Verma',
      phone: '9820778899',
      address: 'Near Bus Stand',
      creditBalance: 500,
      advanceBalance: 0,
      creditLimit: 3000,
      notes: 'Tea stall owner',
    },
    {
      name: 'Anita Deshmukh',
      phone: '9820990011',
      address: 'Laxmi Colony',
      creditBalance: 0,
      advanceBalance: 0,
      creditLimit: 4000,
      notes: 'Prefers UPI payments',
    },
  ]);

  const byName = (name) => products.find((p) => p.name === name);
  const custByName = (name) => customers.find((c) => c.name === name);

  const now = new Date();
  const minutesAgo = (m) => new Date(now.getTime() - m * 60000);

  await Transaction.insertMany([
    {
      type: 'sale',
      status: 'completed',
      description: 'Sold 3 kg Basmati Rice',
      amount: 270,
      profit: 45,
      quantity: 3,
      unit: 'kg',
      product: byName('Basmati Rice')._id,
      productName: 'Basmati Rice',
      previousState: { productStock: 33 },
      createdAt: minutesAgo(140),
      updatedAt: minutesAgo(140),
    },
    {
      type: 'sale',
      status: 'completed',
      description: 'Sold 2 kg Toor Dal',
      amount: 280,
      profit: 40,
      quantity: 2,
      unit: 'kg',
      product: byName('Toor Dal')._id,
      productName: 'Toor Dal',
      previousState: { productStock: 20 },
      createdAt: minutesAgo(95),
      updatedAt: minutesAgo(95),
    },
    {
      type: 'payment',
      status: 'completed',
      description: 'Payment received from Anita Deshmukh',
      amount: 450,
      customer: custByName('Anita Deshmukh')._id,
      customerName: 'Anita Deshmukh',
      previousState: { customerCreditBalance: 450, customerAdvanceBalance: 0 },
      createdAt: minutesAgo(55),
      updatedAt: minutesAgo(55),
    },
    {
      type: 'sale',
      status: 'completed',
      description: 'Sold 4 packet Maggi',
      amount: 56,
      profit: 8,
      quantity: 4,
      unit: 'packet',
      product: byName('Maggi')._id,
      productName: 'Maggi',
      previousState: { productStock: 44 },
      createdAt: minutesAgo(20),
      updatedAt: minutesAgo(20),
    },
  ]);

  const todayIst = now.toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
  const todayEvening = new Date(`${todayIst}T18:00:00.000+05:30`);
  const tomorrowIst = new Date(todayEvening.getTime() + 24 * 60 * 60 * 1000).toLocaleDateString(
    'en-CA',
    { timeZone: 'Asia/Kolkata' }
  );
  const tomorrowMorning = new Date(`${tomorrowIst}T09:00:00.000+05:30`);

  await Reminder.insertMany([
    {
      title: 'Order Amul Taaza Milk & Sliced Bread from dairy distributor',
      dueDate: todayEvening,
      dueTimeText: '06:00 PM',
      priority: 'high',
      completed: false,
    },
    {
      title: 'Follow up with Ramesh Patil for monthly udhaar settlement',
      dueDate: tomorrowMorning,
      dueTimeText: '09:00 AM',
      priority: 'medium',
      completed: false,
    },
  ]);

  return {
    productsCount: products.length,
    customersCount: customers.length,
  };
}

if (require.main === module) {
  connectDB()
    .then(() => seedDatabase())
    .then((summary) => {
      console.log('Database seeded successfully:', summary);
      return mongoose.connection.close();
    })
    .then(() => process.exit(0))
    .catch((err) => {
      console.error('Seed error:', err);
      process.exit(1);
    });
}

module.exports = { seedDatabase };
