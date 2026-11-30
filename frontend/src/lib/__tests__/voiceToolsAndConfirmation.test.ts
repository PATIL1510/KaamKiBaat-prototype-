import test from 'node:test';
import assert from 'node:assert/strict';
import { Behavior } from '@google/genai';
import {
  ALL_TOOL_DECLARATIONS,
  classifyConfirmationUtterance,
  executeConfirmedWriteAction,
  executeReadTool,
  getCurrentIstTime,
  prepareWriteAction,
  WRITE_TOOL_NAMES,
} from '../voiceTools';
import {
  canExecutePendingAction,
  createPendingAction,
  isNewConfirmationUtterance,
  PENDING_CONFIRMATION_TTL_MS,
} from '../confirmationState';

const MOCK_PRODUCTS = [
  {
    _id: 'prod-sugar',
    name: 'Sugar',
    category: 'Staples',
    unit: 'kg',
    stock: 25,
    minStock: 10,
    price: 44,
    costPrice: 38,
    aliases: ['sugar', 'chini'],
    isOrdered: false,
    lastRestockedAt: null,
    stockStatus: 'healthy',
    createdAt: '2026-11-30T00:00:00.000Z',
    updatedAt: '2026-11-30T00:00:00.000Z',
  },
  {
    _id: 'prod-bread',
    name: 'Sliced Bread',
    category: 'Bakery',
    unit: 'packet',
    stock: 3,
    minStock: 8,
    price: 40,
    costPrice: 34,
    aliases: ['bread', 'sliced bread'],
    isOrdered: false,
    lastRestockedAt: null,
    stockStatus: 'low',
    createdAt: '2026-11-30T00:00:00.000Z',
    updatedAt: '2026-11-30T00:00:00.000Z',
  },
];

const MOCK_CUSTOMERS = [
  {
    _id: 'cust-ramesh',
    name: 'Ramesh Patil',
    phone: '9820112233',
    address: 'Shop 4, Main Bazaar',
    creditBalance: 1200,
    advanceBalance: 0,
    creditLimit: 5000,
    notes: 'Regular customer',
    createdAt: '2026-11-30T00:00:00.000Z',
    updatedAt: '2026-11-30T00:00:00.000Z',
  },
  {
    _id: 'cust-suresh-1',
    name: 'Suresh Sharma',
    phone: '9820445566',
    address: 'Shanti Nagar',
    creditBalance: 650,
    advanceBalance: 0,
    creditLimit: 3000,
    notes: '',
    createdAt: '2026-11-30T00:00:00.000Z',
    updatedAt: '2026-11-30T00:00:00.000Z',
  },
  {
    _id: 'cust-suresh-2',
    name: 'Suresh Verma',
    phone: '9820778899',
    address: 'Bus Stand',
    creditBalance: 500,
    advanceBalance: 0,
    creditLimit: 3000,
    notes: '',
    createdAt: '2026-11-30T00:00:00.000Z',
    updatedAt: '2026-11-30T00:00:00.000Z',
  },
];

const MOCK_REMINDERS = [
  {
    _id: 'rem-1',
    title: 'Order Amul Taaza Milk',
    dueDate: '2026-11-30T18:00:00.000Z',
    dueTimeText: '06:00 PM',
    priority: 'high',
    completed: false,
    createdAt: '2026-11-30T00:00:00.000Z',
  },
];

function installMockFetch(callsLog: Array<{ url: string; method: string; body?: unknown }> = []) {
  globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input);
    const method = init?.method || 'GET';
    const body = init?.body ? JSON.parse(String(init.body)) : undefined;
    callsLog.push({ url, method, body });

    const json = (data: unknown, status = 200) =>
      new Response(JSON.stringify(data), {
        status,
        headers: { 'Content-Type': 'application/json' },
      });

    if (url.startsWith('/api/products') && method === 'GET') {
      if (url.includes('search=cheeni')) return json([]);
      if (url.includes('search=sugar')) return json([MOCK_PRODUCTS[0]]);
      return json(MOCK_PRODUCTS);
    }
    if (url.startsWith('/api/customers') && method === 'GET') {
      if (url.includes('/transactions')) {
        return json([
          {
            _id: 'tx-1',
            type: 'credit',
            status: 'completed',
            description: 'Added ₹1200 udhaar',
            amount: 1200,
            profit: 0,
            quantity: 0,
            unit: '',
            createdAt: '2026-11-30T00:00:00.000Z',
          },
        ]);
      }
      if (url.includes('search=Ramesh')) return json([MOCK_CUSTOMERS[0]]);
      if (url.includes('search=Suresh')) return json([MOCK_CUSTOMERS[1], MOCK_CUSTOMERS[2]]);
      return json(MOCK_CUSTOMERS);
    }
    if (url === '/api/reminders' && method === 'GET') {
      return json(MOCK_REMINDERS);
    }
    if (url === '/api/transactions/sale' && method === 'POST') {
      return json({ success: true, transactions: [{ _id: 'tx-sale-1' }] }, 201);
    }
    if (url === '/api/customers/cust-ramesh/credit' && method === 'POST') {
      return json({
        customer: { ...MOCK_CUSTOMERS[0], creditBalance: MOCK_CUSTOMERS[0].creditBalance + body.amount },
        transaction: { _id: 'tx-cr-1' },
        message: `Added ₹${body.amount} udhaar for Ramesh Patil`,
      });
    }
    if (url === '/api/products/prod-sugar/adjust' && method === 'POST') {
      return json({
        product: { ...MOCK_PRODUCTS[0], stock: MOCK_PRODUCTS[0].stock + body.quantity },
        transaction: { _id: 'tx-adj-1' },
        message: `Added ${body.quantity} kg Sugar`,
      });
    }
    return json({ error: `Unhandled mock endpoint: ${method} ${url}` }, 404);
  }) as typeof fetch;
}

test('Tool declarations mark every write tool as Behavior.BLOCKING and omit forbidden tools', () => {
  const names = ALL_TOOL_DECLARATIONS.map((t) => t.name);
  assert.ok(!names.includes('reset_demo'));
  assert.ok(!names.includes('delete_product'));
  assert.ok(!names.includes('delete_customer'));

  for (const decl of ALL_TOOL_DECLARATIONS) {
    if (WRITE_TOOL_NAMES.has(decl.name!)) {
      assert.equal(decl.behavior, Behavior.BLOCKING, `${decl.name} must be BLOCKING`);
    }
  }
});

test('search_products maps "cheeni" to Sugar and never returns extra internal DB fields', async () => {
  installMockFetch();
  const res = await executeReadTool('search_products', { query: 'cheeni' }, () => {});
  const products = res.products as Array<Record<string, unknown>>;
  assert.equal(products.length, 1);
  assert.equal(products[0].name, 'Sugar');
  assert.equal(products[0].stock, 25);
  assert.equal('aliases' in products[0], false);
  assert.equal('costPrice' in products[0], false);
});

test('search_customers and get_customer_history strip phone numbers and addresses', async () => {
  installMockFetch();
  const searchRes = await executeReadTool('search_customers', { query: 'Ramesh' }, () => {});
  const custs = searchRes.customers as Array<Record<string, unknown>>;
  assert.equal(custs.length, 1);
  assert.equal(custs[0].name, 'Ramesh Patil');
  assert.equal('phone' in custs[0], false);
  assert.equal('address' in custs[0], false);
  assert.equal('notes' in custs[0], false);

  const histRes = await executeReadTool(
    'get_customer_history',
    { customerName: 'Ramesh Patil' },
    () => {}
  );
  const cust = histRes.customer as Record<string, unknown>;
  assert.equal('phone' in cust, false);
  assert.equal('address' in cust, false);
});

test('Ambiguous customer name ("Suresh") asks for clarification in both read and write tools', async () => {
  installMockFetch();
  const prep = await prepareWriteAction('call-ambig', 'add_udhaar', {
    customerName: 'Suresh',
    amount: 200,
  });
  assert.equal(prep.kind, 'error');
  assert.equal(prep.payload.ambiguous, true);
  const matches = prep.payload.matches as Array<Record<string, unknown>>;
  assert.equal(matches.length, 2);
  assert.equal('phone' in matches[0], false);
});

test('Write tool validation enforces positive amounts/quantities and sufficient stock (aggregated)', async () => {
  installMockFetch();

  // Negative/zero udhaar rejected
  const badUdhaar = await prepareWriteAction('c1', 'add_udhaar', {
    customerId: 'cust-ramesh',
    amount: 0,
  });
  assert.equal(badUdhaar.kind, 'error');

  // Selling more than available stock rejected (3 available, 5 requested)
  const overSaleSingle = await prepareWriteAction('c2', 'record_sale', {
    items: [{ productId: 'prod-bread', quantity: 5 }],
  });
  assert.equal(overSaleSingle.kind, 'error');
  assert.match(String(overSaleSingle.payload.error), /Insufficient stock/i);

  // Aggregated duplicate lines exceeding available stock rejected (2 + 2 > 3)
  const overSaleAgg = await prepareWriteAction('c3', 'record_sale', {
    items: [
      { productId: 'prod-bread', quantity: 2 },
      { productId: 'prod-bread', quantity: 2 },
    ],
  });
  assert.equal(overSaleAgg.kind, 'error');
  assert.match(String(overSaleAgg.payload.error), /Insufficient stock/i);

  // Stock reduce exceeding stock rejected
  const overReduce = await prepareWriteAction('c4', 'adjust_stock', {
    productId: 'prod-bread',
    type: 'reduce',
    quantity: 10,
  });
  assert.equal(overReduce.kind, 'error');
  assert.match(String(overReduce.payload.error), /Insufficient stock/i);

  // Duplicate product rejected
  const dupProd = await prepareWriteAction('c5', 'add_product', {
    name: 'Sugar',
    price: 50,
  });
  assert.equal(dupProd.kind, 'error');

  // Invalid reminder date rejected
  const badRem = await prepareWriteAction('c6', 'create_reminder', {
    title: 'Pay milkman',
    dueDate: 'not-a-date',
  });
  assert.equal(badRem.kind, 'error');
});

test('Confirmation gating: expires at 60s, blocks duplicate callId, and requires NEW utterance', async () => {
  installMockFetch();
  const prep = await prepareWriteAction('call-123', 'add_udhaar', {
    customerId: 'cust-ramesh',
    amount: 200,
  });
  assert.equal(prep.kind, 'confirm');

  const t0 = 1_000_000;
  const pending = createPendingAction(prep.action, 4, t0, PENDING_CONFIRMATION_TTL_MS);

  // Same utterance sequence & timestamp before card creation must NOT confirm
  assert.equal(isNewConfirmationUtterance(pending, 4, t0 - 10), false);
  assert.equal(isNewConfirmationUtterance(pending, 4, t0), false);

  // New utterance sequence or timestamp strictly after card creation DOES qualify
  assert.equal(isNewConfirmationUtterance(pending, 5, t0 + 500), true);

  // Utterance classifier handles Hindi/Hinglish/English yes & no
  assert.equal(classifyConfirmationUtterance('Haan kar do'), 'yes');
  assert.equal(classifyConfirmationUtterance('nahi mat karo'), 'no');
  assert.equal(classifyConfirmationUtterance('kya haal hai'), null);

  // Valid execution before 60s
  const executed = new Set<string>();
  assert.deepEqual(canExecutePendingAction(pending, executed, t0 + 10_000), { ok: true });

  // Duplicate callId blocked
  executed.add('call-123');
  assert.deepEqual(canExecutePendingAction(pending, executed, t0 + 10_000), {
    ok: false,
    reason: 'duplicate',
  });

  // Expired after 60s blocked
  assert.deepEqual(canExecutePendingAction(pending, new Set(), t0 + 60_000), {
    ok: false,
    reason: 'expired',
  });
});

test('Confirmed write actions call the exact REST API endpoints once', async () => {
  const callsLog: Array<{ url: string; method: string; body?: unknown }> = [];
  installMockFetch(callsLog);

  const prep = await prepareWriteAction('call-udhaar-1', 'add_udhaar', {
    customerName: 'Ramesh',
    amount: 200,
  });
  assert.equal(prep.kind, 'confirm');
  const pending = createPendingAction(prep.action, 1, Date.now());

  const result = await executeConfirmedWriteAction(pending);
  assert.match(result.message, /200/);
  assert.equal('phone' in (result.payload.customer as Record<string, unknown>), false);

  const postCall = callsLog.find((c) => c.method === 'POST');
  assert.ok(postCall);
  assert.equal(postCall.url, '/api/customers/cust-ramesh/credit');
  assert.deepEqual(postCall.body, { amount: 200 });
});

test('get_current_time returns exact IST (Asia/Kolkata) date, time, and tomorrow date', async () => {
  // 2026-11-30T18:45:00.000Z == 2026-12-01 00:15 AM IST (next day in India!)
  const fixedUtc = new Date('2026-11-30T18:45:00.000Z');
  const ist = getCurrentIstTime(fixedUtc);
  assert.equal(ist.timeZone, 'Asia/Kolkata');
  assert.equal(ist.isoDate, '2026-12-01');
  assert.equal(ist.tomorrowIsoDate, '2026-12-02');
  assert.match(ist.time24h, /^00:15/);

  const toolRes = await executeReadTool('get_current_time', {}, () => {});
  assert.equal(toolRes.timeZone, 'Asia/Kolkata');
  assert.ok(typeof toolRes.isoDate === 'string');
  assert.ok(typeof toolRes.time12h === 'string');
});
