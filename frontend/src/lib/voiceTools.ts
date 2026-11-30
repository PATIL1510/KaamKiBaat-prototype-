import { Behavior, Type, type FunctionDeclaration } from '@google/genai';
import { api } from '../api/client';
import type { Customer, Product, Reminder } from '../types';

export const READ_TOOL_NAMES = new Set([
  'get_current_time',
  'get_dashboard_metrics',
  'get_daily_summary',
  'search_products',
  'list_low_stock',
  'search_customers',
  'get_customer_history',
  'list_reminders',
  'open_page',
]);

export const WRITE_TOOL_NAMES = new Set([
  'create_reminder',
  'complete_reminder',
  'delete_reminder',
  'add_product',
  'adjust_stock',
  'record_sale',
  'add_customer',
  'add_udhaar',
  'record_payment',
]);

export const ALL_TOOL_DECLARATIONS: FunctionDeclaration[] = [
  // Read tools
  {
    name: 'get_current_time',
    description:
      'Get the exact current date and time in Indian Standard Time (IST, Asia/Kolkata, UTC+05:30), including today and tomorrow YYYY-MM-DD dates.',
    parameters: {
      type: Type.OBJECT,
      properties: {},
    },
  },
  {
    name: 'get_dashboard_metrics',
    description:
      'Get today sales, estimated profit, transaction count, total pending udhaar, and low-stock alert count/items.',
    parameters: {
      type: Type.OBJECT,
      properties: {},
    },
  },
  {
    name: 'get_daily_summary',
    description:
      'Get the full daily hisaab summary including total sales, profit, credit given, cash collected, and low-stock watchlist.',
    parameters: {
      type: Type.OBJECT,
      properties: {},
    },
  },
  {
    name: 'search_products',
    description:
      'Search inventory products by name, Hindi/Marathi alias (e.g. cheeni, chawal, doodh), category, or stock status.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        query: {
          type: Type.STRING,
          description: 'Product name or alias to search for, e.g. sugar, cheeni, maggi, milk.',
        },
        category: {
          type: Type.STRING,
          description: 'Optional category filter.',
        },
        stockStatus: {
          type: Type.STRING,
          description: 'Optional stock status filter: all, healthy, low, or out_of_stock.',
        },
      },
    },
  },
  {
    name: 'list_low_stock',
    description:
      'List all products currently at or below minimum stock threshold (low or out of stock).',
    parameters: {
      type: Type.OBJECT,
      properties: {},
    },
  },
  {
    name: 'search_customers',
    description:
      'Search customers by name to check their udhaar balance, advance balance, and credit limit.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        query: {
          type: Type.STRING,
          description: 'Customer name to search for. Leave empty to list all customers.',
        },
      },
    },
  },
  {
    name: 'get_customer_history',
    description:
      'Get recent udhaar/payment transactions for a specific customer by customerId or customerName.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        customerId: {
          type: Type.STRING,
          description: 'Exact customer ID if already known from search_customers.',
        },
        customerName: {
          type: Type.STRING,
          description: 'Customer name if customerId is not yet known.',
        },
      },
    },
  },
  {
    name: 'list_reminders',
    description: 'List pending (or all) store reminders and tasks.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        includeCompleted: {
          type: Type.BOOLEAN,
          description: 'Set true to include completed reminders. Defaults to false.',
        },
      },
    },
  },
  {
    name: 'open_page',
    description:
      'Navigate the app UI to a specific page when the user asks to open or view a section.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        page: {
          type: Type.STRING,
          description:
            'Target page: dashboard, inventory, sales, udhaar, customers, reminders, reports, or settings.',
        },
      },
      required: ['page'],
    },
  },

  // Phase 3: Reminder & Stock Write tools (BLOCKING)
  {
    name: 'create_reminder',
    behavior: Behavior.BLOCKING,
    description: 'Create a new store reminder (requires user confirmation).',
    parameters: {
      type: Type.OBJECT,
      properties: {
        title: {
          type: Type.STRING,
          description: 'Clear description of what to remind.',
        },
        dueDate: {
          type: Type.STRING,
          description: 'Optional YYYY-MM-DD date string. Defaults to today.',
        },
        dueTimeText: {
          type: Type.STRING,
          description: 'Optional time text like "08:00 AM" or "06:00 PM". Defaults to "09:00 AM".',
        },
        priority: {
          type: Type.STRING,
          description: 'Optional priority: low, medium, or high. Defaults to medium.',
        },
      },
      required: ['title'],
    },
  },
  {
    name: 'complete_reminder',
    behavior: Behavior.BLOCKING,
    description: 'Mark a reminder as completed or incomplete (requires user confirmation).',
    parameters: {
      type: Type.OBJECT,
      properties: {
        reminderId: {
          type: Type.STRING,
          description: 'Exact reminder ID from list_reminders.',
        },
        titleQuery: {
          type: Type.STRING,
          description: 'Reminder title keywords if reminderId is not yet known.',
        },
        completed: {
          type: Type.BOOLEAN,
          description: 'Defaults to true.',
        },
      },
    },
  },
  {
    name: 'delete_reminder',
    behavior: Behavior.BLOCKING,
    description: 'Delete a specific reminder (requires user confirmation).',
    parameters: {
      type: Type.OBJECT,
      properties: {
        reminderId: {
          type: Type.STRING,
          description: 'Exact reminder ID from list_reminders.',
        },
        titleQuery: {
          type: Type.STRING,
          description: 'Reminder title keywords if reminderId is not yet known.',
        },
      },
    },
  },
  {
    name: 'add_product',
    behavior: Behavior.BLOCKING,
    description: 'Add a new product to inventory (requires user confirmation).',
    parameters: {
      type: Type.OBJECT,
      properties: {
        name: {
          type: Type.STRING,
          description: 'Product name.',
        },
        price: {
          type: Type.NUMBER,
          description: 'Selling price per unit in rupees (must be > 0).',
        },
        unit: {
          type: Type.STRING,
          description: 'Unit such as kg, packet, litre, piece, box. Defaults to unit.',
        },
        stock: {
          type: Type.NUMBER,
          description: 'Initial stock quantity (>= 0). Defaults to 0.',
        },
        minStock: {
          type: Type.NUMBER,
          description: 'Minimum stock threshold for low-stock alert (>= 0). Defaults to 5.',
        },
        category: {
          type: Type.STRING,
          description: 'Product category. Defaults to General.',
        },
        costPrice: {
          type: Type.NUMBER,
          description: 'Optional cost price per unit in rupees (>= 0).',
        },
      },
      required: ['name', 'price'],
    },
  },
  {
    name: 'adjust_stock',
    behavior: Behavior.BLOCKING,
    description:
      'Adjust stock for an existing product: add stock, reduce stock, log damaged units, or toggle ordered status (requires user confirmation).',
    parameters: {
      type: Type.OBJECT,
      properties: {
        productId: {
          type: Type.STRING,
          description: 'Exact product ID from search_products.',
        },
        productName: {
          type: Type.STRING,
          description: 'Product name if productId is not yet known.',
        },
        type: {
          type: Type.STRING,
          description: 'Adjustment type: add, reduce, damage, or mark_ordered.',
        },
        quantity: {
          type: Type.NUMBER,
          description: 'Positive quantity (required for add, reduce, damage).',
        },
        note: {
          type: Type.STRING,
          description: 'Optional note for the adjustment.',
        },
      },
      required: ['type'],
    },
  },

  // Phase 4: Sale, Customer, Udhaar & Payment Write tools (BLOCKING)
  {
    name: 'record_sale',
    behavior: Behavior.BLOCKING,
    description: 'Record a sale of one or more products and deduct stock (requires user confirmation).',
    parameters: {
      type: Type.OBJECT,
      properties: {
        items: {
          type: Type.ARRAY,
          description: 'List of sold line items.',
          items: {
            type: Type.OBJECT,
            properties: {
              productId: {
                type: Type.STRING,
                description: 'Exact product ID from search_products.',
              },
              productName: {
                type: Type.STRING,
                description: 'Product name if productId is not yet known.',
              },
              quantity: {
                type: Type.NUMBER,
                description: 'Positive quantity sold.',
              },
              note: {
                type: Type.STRING,
                description: 'Optional note for the sale item.',
              },
            },
            required: ['quantity'],
          },
        },
      },
      required: ['items'],
    },
  },
  {
    name: 'add_customer',
    behavior: Behavior.BLOCKING,
    description: 'Add a new customer to the customer directory (requires user confirmation).',
    parameters: {
      type: Type.OBJECT,
      properties: {
        name: {
          type: Type.STRING,
          description: 'Customer full name.',
        },
        phone: {
          type: Type.STRING,
          description: 'Optional customer phone number.',
        },
        address: {
          type: Type.STRING,
          description: 'Optional customer address.',
        },
        creditLimit: {
          type: Type.NUMBER,
          description: 'Optional credit limit in rupees (>= 0). Defaults to 5000.',
        },
      },
      required: ['name'],
    },
  },
  {
    name: 'add_udhaar',
    behavior: Behavior.BLOCKING,
    description: 'Add credit (udhaar) to a customer khata account (requires user confirmation).',
    parameters: {
      type: Type.OBJECT,
      properties: {
        customerId: {
          type: Type.STRING,
          description: 'Exact customer ID from search_customers.',
        },
        customerName: {
          type: Type.STRING,
          description: 'Customer name if customerId is not yet known.',
        },
        amount: {
          type: Type.NUMBER,
          description: 'Positive udhaar amount in rupees.',
        },
        description: {
          type: Type.STRING,
          description: 'Optional note describing what the udhaar is for.',
        },
      },
      required: ['amount'],
    },
  },
  {
    name: 'record_payment',
    behavior: Behavior.BLOCKING,
    description:
      'Record a payment received from a customer toward their udhaar balance (requires user confirmation).',
    parameters: {
      type: Type.OBJECT,
      properties: {
        customerId: {
          type: Type.STRING,
          description: 'Exact customer ID from search_customers.',
        },
        customerName: {
          type: Type.STRING,
          description: 'Customer name if customerId is not yet known.',
        },
        amount: {
          type: Type.NUMBER,
          description: 'Positive payment amount received in rupees.',
        },
        description: {
          type: Type.STRING,
          description: 'Optional payment note.',
        },
      },
      required: ['amount'],
    },
  },
];

export interface PendingConfirmationAction {
  callId: string;
  toolName: string;
  title: string;
  summary: string;
  details: Array<{ label: string; value: string }>;
  validatedPayload: Record<string, unknown>;
  signature: string;
  createdAt: number;
  expiresAt: number;
  utteranceSeqAtCreation: number;
  status: 'pending' | 'executing' | 'executed' | 'cancelled' | 'expired';
}

export type PrepareWriteOutcome =
  | {
      kind: 'confirm';
      action: Omit<
        PendingConfirmationAction,
        'createdAt' | 'expiresAt' | 'utteranceSeqAtCreation' | 'status'
      >;
    }
  | { kind: 'error'; payload: Record<string, unknown> };

const PRODUCT_SYNONYMS: Record<string, string[]> = {
  cheeni: ['sugar', 'chini'],
  chini: ['sugar'],
  shakkar: ['sugar'],
  sakhar: ['sugar'],
  chawal: ['rice', 'basmati'],
  tandul: ['rice', 'basmati'],
  doodh: ['milk', 'amul'],
  dudh: ['milk', 'amul'],
  namak: ['salt'],
  meeth: ['salt'],
  tel: ['oil', 'cooking oil'],
  chai: ['tea'],
  chaha: ['tea'],
  pav: ['bread'],
  daal: ['dal', 'toor'],
  biskut: ['biscuits', 'parle'],
  biscuit: ['biscuits', 'parle'],
  maggie: ['maggi'],
};

const PAGE_ROUTES: Record<string, string> = {
  dashboard: '/',
  home: '/',
  inventory: '/inventory',
  stock: '/inventory',
  sales: '/sales',
  billing: '/sales',
  udhaar: '/udhaar',
  khata: '/udhaar',
  credit: '/udhaar',
  customers: '/customers',
  reminders: '/reminders',
  reports: '/reports',
  hisaab: '/reports',
  settings: '/settings',
};

function levenshtein(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  const dp = Array.from({ length: m + 1 }, () => new Array<number>(n + 1).fill(0));
  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + cost);
    }
  }
  return dp[m][n];
}

export function sanitizeProduct(p: Product) {
  return {
    id: p._id,
    name: p.name,
    category: p.category,
    unit: p.unit,
    stock: p.stock,
    minStock: p.minStock,
    price: p.price,
    stockStatus: p.stockStatus,
    isOrdered: p.isOrdered,
  };
}

export function sanitizeCustomer(c: Customer) {
  return {
    id: c._id,
    name: c.name,
    creditBalance: c.creditBalance,
    advanceBalance: c.advanceBalance,
    creditLimit: c.creditLimit,
  };
}

export function sanitizeReminder(r: Reminder) {
  return {
    id: r._id,
    title: r.title,
    dueDate: r.dueDate,
    dueTimeText: r.dueTimeText,
    priority: r.priority,
    completed: r.completed,
  };
}

export function fuzzyMatchProducts(query: string, products: Product[]): Product[] {
  const q = query.trim().toLowerCase();
  if (!q) return products;

  const searchTerms = new Set<string>([q]);
  for (const word of q.split(/\s+/)) {
    searchTerms.add(word);
    const syns = PRODUCT_SYNONYMS[word];
    if (syns) syns.forEach((s) => searchTerms.add(s));
  }

  return products.filter((p) => {
    const haystacks = [
      p.name.toLowerCase(),
      p.category.toLowerCase(),
      ...p.aliases.map((a) => a.toLowerCase()),
    ];
    for (const term of searchTerms) {
      if (haystacks.some((h) => h.includes(term))) return true;
      if (term.length >= 4) {
        const maxDist = term.length >= 6 ? 2 : 1;
        if (
          haystacks.some((h) =>
            h.split(/\s+/).some((w) => w.length >= 4 && levenshtein(w, term) <= maxDist)
          )
        ) {
          return true;
        }
      }
    }
    return false;
  });
}

export function fuzzyMatchCustomers(query: string, customers: Customer[]): Customer[] {
  const q = query.trim().toLowerCase();
  if (!q) return customers;

  return customers.filter((c) => {
    const nameLower = c.name.toLowerCase();
    if (nameLower.includes(q)) return true;
    const queryWords = q.split(/\s+/).filter((w) => w.length >= 3);
    const nameWords = nameLower.split(/\s+/).filter((w) => w.length >= 3);
    return queryWords.some((qw) =>
      nameWords.some((nw) => nw.includes(qw) || (qw.length >= 4 && levenshtein(qw, nw) <= 1))
    );
  });
}

function matchReminders(query: string, reminders: Reminder[]): Reminder[] {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  const direct = reminders.filter((r) => r.title.toLowerCase().includes(q));
  if (direct.length > 0) return direct;
  const words = q.split(/\s+/).filter((w) => w.length >= 3);
  if (words.length === 0) return [];
  return reminders.filter((r) => words.some((w) => r.title.toLowerCase().includes(w)));
}

async function resolveCustomer(
  customerId: string,
  customerName: string
): Promise<
  | { kind: 'found'; customer: Customer }
  | { kind: 'error'; payload: Record<string, unknown> }
> {
  const all = await api.getCustomers();
  if (customerId) {
    const exact = all.find((c) => c._id === customerId);
    if (!exact) {
      return { kind: 'error', payload: { error: 'Customer ID not found.' } };
    }
    return { kind: 'found', customer: exact };
  }
  if (customerName) {
    const matches = fuzzyMatchCustomers(customerName, all);
    if (matches.length === 0) {
      return { kind: 'error', payload: { error: `Customer "${customerName}" not found.` } };
    }
    if (matches.length > 1) {
      return {
        kind: 'error',
        payload: {
          ambiguous: true,
          message: 'Multiple customers match that name. Ask the user which customer they mean.',
          matches: matches.map(sanitizeCustomer),
        },
      };
    }
    return { kind: 'found', customer: matches[0] };
  }
  return { kind: 'error', payload: { error: 'Provide customerId or customerName.' } };
}

async function resolveProduct(
  productId: string,
  productName: string,
  allProducts?: Product[]
): Promise<
  | { kind: 'found'; product: Product }
  | { kind: 'error'; payload: Record<string, unknown> }
> {
  const products = allProducts || (await api.getProducts());
  if (productId) {
    const exact = products.find((p) => p._id === productId);
    if (!exact) {
      return { kind: 'error', payload: { error: 'Product ID not found.' } };
    }
    return { kind: 'found', product: exact };
  }
  if (productName) {
    const matches = fuzzyMatchProducts(productName, products);
    if (matches.length === 0) {
      return { kind: 'error', payload: { error: `Product "${productName}" not found.` } };
    }
    if (matches.length > 1) {
      return {
        kind: 'error',
        payload: {
          ambiguous: true,
          message: 'Multiple products match that name. Ask the user which one they mean.',
          matches: matches.map(sanitizeProduct),
        },
      };
    }
    return { kind: 'found', product: matches[0] };
  }
  return { kind: 'error', payload: { error: 'Provide productId or productName.' } };
}

export function classifyConfirmationUtterance(text: string): 'yes' | 'no' | null {
  const clean = text
    .toLowerCase()
    .replace(/[.,!?।]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (!clean) return null;

  const negPatterns = [
    /\b(no|nope|cancel|stop|dont|don't|nahi|nahin|na|mat|ruko|nako|mat karo|cancel karo)\b/i,
    /(?:नहीं|नही|नाही|नको|रद्द|मत करो)/,
  ];
  if (negPatterns.some((re) => re.test(clean))) {
    return 'no';
  }

  const posPatterns = [
    /\b(yes|yeah|yep|yup|ok|okay|confirm|sure|proceed|done|haan|ha|han|ji|haa|kar do|kardo|karo|theek hai|thik hai|barobar|chale|hoy)\b/i,
    /(?:हाँ|हां|जी|ठीक है|कर दो|होय|करा)/,
  ];
  if (posPatterns.some((re) => re.test(clean))) {
    return 'yes';
  }

  return null;
}

export function getCurrentIstTime(now = new Date()) {
  const tz = 'Asia/Kolkata';
  const isoDate = now.toLocaleDateString('en-CA', { timeZone: tz });
  const tomorrow = new Date(new Date(`${isoDate}T12:00:00.000+05:30`).getTime() + 24 * 60 * 60 * 1000);
  const tomorrowIsoDate = tomorrow.toLocaleDateString('en-CA', { timeZone: tz });
  const time12h = now.toLocaleTimeString('en-IN', {
    timeZone: tz,
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
  const time24h = now.toLocaleTimeString('en-GB', {
    timeZone: tz,
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  });
  const weekday = now.toLocaleDateString('en-IN', { timeZone: tz, weekday: 'long' });
  const dateDisplay = now.toLocaleDateString('en-IN', {
    timeZone: tz,
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  return {
    timeZone: tz,
    tzLabel: 'IST (UTC+05:30)',
    isoDate,
    tomorrowIsoDate,
    time12h,
    time24h,
    weekday,
    formatted: `${weekday}, ${dateDisplay}, ${time12h} IST`,
  };
}

export async function executeReadTool(
  name: string,
  args: Record<string, unknown>,
  navigate: (path: string) => void
): Promise<Record<string, unknown>> {
  switch (name) {
    case 'get_current_time':
      return getCurrentIstTime();

    case 'get_dashboard_metrics': {
      const m = await api.getDashboardMetrics();
      return {
        todaySales: m.todaySales,
        todayProfit: m.todayProfit,
        todayTransactionsCount: m.todayTransactionsCount,
        pendingUdhaar: m.pendingUdhaar,
        totalAdvance: m.totalAdvance,
        lowStockCount: m.lowStockCount,
        lowStockItems: m.lowStockItems.map((i) => ({
          id: i._id,
          name: i.name,
          stock: i.stock,
          minStock: i.minStock,
          unit: i.unit,
          isOrdered: i.isOrdered,
        })),
      };
    }

    case 'get_daily_summary': {
      const s = await api.getDailySummary();
      return {
        date: s.date,
        totalSales: s.totalSales,
        totalProfit: s.totalProfit,
        transactionsCount: s.transactionsCount,
        creditGiven: s.creditGiven,
        cashCollected: s.cashCollected,
        inventoryAddedCount: s.inventoryAddedCount,
        pendingUdhaar: s.pendingUdhaar,
        lowStockItems: s.lowStockItems.map((i) => ({
          id: i._id,
          name: i.name,
          stock: i.stock,
          unit: i.unit,
        })),
      };
    }

    case 'search_products': {
      const query = typeof args.query === 'string' ? args.query.trim() : '';
      const category = typeof args.category === 'string' ? args.category.trim() : undefined;
      const stockStatus = typeof args.stockStatus === 'string' ? args.stockStatus.trim() : undefined;

      let products = await api.getProducts({
        search: query || undefined,
        category,
        stockStatus,
      });

      if (query && products.length === 0) {
        const all = await api.getProducts({ category, stockStatus });
        products = fuzzyMatchProducts(query, all);
      }

      return {
        count: products.length,
        products: products.slice(0, 15).map(sanitizeProduct),
      };
    }

    case 'list_low_stock': {
      const all = await api.getProducts();
      const lowItems = all.filter((p) => p.stockStatus === 'low' || p.stockStatus === 'out_of_stock');
      return {
        count: lowItems.length,
        items: lowItems.map(sanitizeProduct),
      };
    }

    case 'search_customers': {
      const query = typeof args.query === 'string' ? args.query.trim() : '';
      let customers = await api.getCustomers(query || undefined);
      if (query && customers.length === 0) {
        const all = await api.getCustomers();
        customers = fuzzyMatchCustomers(query, all);
      }
      return {
        count: customers.length,
        customers: customers.slice(0, 15).map(sanitizeCustomer),
      };
    }

    case 'get_customer_history': {
      const customerId = typeof args.customerId === 'string' ? args.customerId.trim() : '';
      const customerName = typeof args.customerName === 'string' ? args.customerName.trim() : '';

      const resolved = await resolveCustomer(customerId, customerName);
      if (resolved.kind === 'error') return resolved.payload;

      const txns = await api.getCustomerTransactions(resolved.customer._id);
      return {
        customer: sanitizeCustomer(resolved.customer),
        transactions: txns.slice(0, 10).map((t) => ({
          id: t._id,
          type: t.type,
          status: t.status,
          description: t.description,
          amount: t.amount,
          createdAt: t.createdAt,
        })),
      };
    }

    case 'list_reminders': {
      const includeCompleted = Boolean(args.includeCompleted);
      const reminders = await api.getReminders();
      const filtered = includeCompleted ? reminders : reminders.filter((r) => !r.completed);
      return {
        count: filtered.length,
        reminders: filtered.slice(0, 15).map(sanitizeReminder),
      };
    }

    case 'open_page': {
      const rawPage = typeof args.page === 'string' ? args.page.trim().toLowerCase() : '';
      const route = PAGE_ROUTES[rawPage];
      if (!route) {
        return {
          error: `Unknown page "${rawPage}". Valid pages: dashboard, inventory, sales, udhaar, customers, reminders, reports, settings.`,
        };
      }
      navigate(route);
      return { success: true, page: rawPage, route };
    }

    default:
      return { error: `Unknown tool: ${name}` };
  }
}

export async function prepareWriteAction(
  callId: string,
  name: string,
  args: Record<string, unknown>
): Promise<PrepareWriteOutcome> {
  switch (name) {
    case 'create_reminder': {
      const title = typeof args.title === 'string' ? args.title.trim() : '';
      if (!title) {
        return { kind: 'error', payload: { error: 'Reminder title is required.' } };
      }
      const dueDate =
        typeof args.dueDate === 'string' && args.dueDate.trim()
          ? args.dueDate.trim()
          : getCurrentIstTime().isoDate;
      const parsedDate = /^\d{4}-\d{2}-\d{2}$/.test(dueDate)
        ? new Date(`${dueDate}T00:00:00.000+05:30`)
        : new Date(dueDate);
      if (Number.isNaN(parsedDate.getTime())) {
        return { kind: 'error', payload: { error: `Invalid dueDate "${dueDate}". Use YYYY-MM-DD.` } };
      }
      const dueTimeText =
        typeof args.dueTimeText === 'string' && args.dueTimeText.trim()
          ? args.dueTimeText.trim()
          : '09:00 AM';
      const rawPriority = typeof args.priority === 'string' ? args.priority.toLowerCase() : 'medium';
      const priority =
        rawPriority === 'low' || rawPriority === 'medium' || rawPriority === 'high'
          ? rawPriority
          : 'medium';

      return {
        kind: 'confirm',
        action: {
          callId,
          toolName: name,
          title: 'Create Reminder',
          summary: `Create reminder "${title}" for ${dueDate} at ${dueTimeText} (${priority} priority).`,
          details: [
            { label: 'Task', value: title },
            { label: 'Date', value: dueDate },
            { label: 'Time', value: dueTimeText },
            { label: 'Priority', value: priority },
          ],
          validatedPayload: { title, dueDate, dueTimeText, priority },
          signature: `create_reminder:${title.toLowerCase()}:${dueDate}:${dueTimeText}`,
        },
      };
    }

    case 'complete_reminder':
    case 'delete_reminder': {
      const reminderId = typeof args.reminderId === 'string' ? args.reminderId.trim() : '';
      const titleQuery = typeof args.titleQuery === 'string' ? args.titleQuery.trim() : '';
      const all = await api.getReminders();

      let target: Reminder | undefined;
      if (reminderId) {
        target = all.find((r) => r._id === reminderId);
        if (!target) {
          return { kind: 'error', payload: { error: 'Reminder ID not found.' } };
        }
      } else if (titleQuery) {
        const matches = matchReminders(titleQuery, all);
        if (matches.length === 0) {
          return { kind: 'error', payload: { error: `No reminder matching "${titleQuery}".` } };
        }
        if (matches.length > 1) {
          return {
            kind: 'error',
            payload: {
              ambiguous: true,
              message: 'Multiple reminders match. Ask the user which one they mean.',
              matches: matches.map(sanitizeReminder),
            },
          };
        }
        target = matches[0];
      } else {
        return { kind: 'error', payload: { error: 'Provide reminderId or titleQuery.' } };
      }

      if (name === 'complete_reminder') {
        const completed = args.completed === undefined ? true : Boolean(args.completed);
        return {
          kind: 'confirm',
          action: {
            callId,
            toolName: name,
            title: completed ? 'Complete Reminder' : 'Reopen Reminder',
            summary: `Mark reminder "${target.title}" as ${completed ? 'completed' : 'pending'}.`,
            details: [
              { label: 'Reminder', value: target.title },
              { label: 'Time', value: target.dueTimeText },
              { label: 'New Status', value: completed ? 'Completed' : 'Pending' },
            ],
            validatedPayload: { reminderId: target._id, completed, title: target.title },
            signature: `complete_reminder:${target._id}:${completed}`,
          },
        };
      }

      return {
        kind: 'confirm',
        action: {
          callId,
          toolName: name,
          title: 'Delete Reminder',
          summary: `Delete reminder "${target.title}".`,
          details: [
            { label: 'Reminder', value: target.title },
            { label: 'Time', value: target.dueTimeText },
          ],
          validatedPayload: { reminderId: target._id, title: target.title },
          signature: `delete_reminder:${target._id}`,
        },
      };
    }

    case 'add_product': {
      const nameStr = typeof args.name === 'string' ? args.name.trim() : '';
      const price = Number(args.price);
      const stock = args.stock === undefined ? 0 : Number(args.stock);
      const minStock = args.minStock === undefined ? 5 : Number(args.minStock);
      const costPrice = args.costPrice === undefined ? undefined : Number(args.costPrice);
      const unit = typeof args.unit === 'string' && args.unit.trim() ? args.unit.trim() : 'unit';
      const category =
        typeof args.category === 'string' && args.category.trim() ? args.category.trim() : 'General';

      if (!nameStr) {
        return { kind: 'error', payload: { error: 'Product name is required.' } };
      }
      if (!Number.isFinite(price) || price <= 0) {
        return { kind: 'error', payload: { error: 'Product selling price must be greater than 0.' } };
      }
      if (!Number.isFinite(stock) || stock < 0) {
        return { kind: 'error', payload: { error: 'Initial stock cannot be negative.' } };
      }
      if (!Number.isFinite(minStock) || minStock < 0) {
        return { kind: 'error', payload: { error: 'Minimum stock cannot be negative.' } };
      }
      if (costPrice !== undefined && (!Number.isFinite(costPrice) || costPrice < 0)) {
        return { kind: 'error', payload: { error: 'Cost price cannot be negative.' } };
      }

      const existing = await api.getProducts();
      if (existing.some((p) => p.name.toLowerCase() === nameStr.toLowerCase())) {
        return {
          kind: 'error',
          payload: { error: `Product "${nameStr}" already exists in inventory.` },
        };
      }

      return {
        kind: 'confirm',
        action: {
          callId,
          toolName: name,
          title: 'Add New Product',
          summary: `Add product "${nameStr}" (${stock} ${unit} at ₹${price}/${unit}).`,
          details: [
            { label: 'Product', value: nameStr },
            { label: 'Category', value: category },
            { label: 'Price', value: `₹${price} / ${unit}` },
            { label: 'Initial Stock', value: `${stock} ${unit}` },
            { label: 'Min Stock', value: `${minStock} ${unit}` },
          ],
          validatedPayload: {
            name: nameStr,
            category,
            unit,
            stock,
            minStock,
            price,
            ...(costPrice !== undefined ? { costPrice } : {}),
          },
          signature: `add_product:${nameStr.toLowerCase()}:${price}:${stock}`,
        },
      };
    }

    case 'adjust_stock': {
      const rawType = typeof args.type === 'string' ? args.type.trim().toLowerCase() : '';
      if (
        rawType !== 'add' &&
        rawType !== 'reduce' &&
        rawType !== 'damage' &&
        rawType !== 'mark_ordered'
      ) {
        return {
          kind: 'error',
          payload: { error: 'Adjustment type must be add, reduce, damage, or mark_ordered.' },
        };
      }

      const productId = typeof args.productId === 'string' ? args.productId.trim() : '';
      const productName = typeof args.productName === 'string' ? args.productName.trim() : '';
      const resolved = await resolveProduct(productId, productName);
      if (resolved.kind === 'error') return resolved;
      const product = resolved.product;

      const note = typeof args.note === 'string' ? args.note.trim() : '';

      if (rawType === 'mark_ordered') {
        return {
          kind: 'confirm',
          action: {
            callId,
            toolName: name,
            title: product.isOrdered ? 'Unmark Product Ordered' : 'Mark Product Ordered',
            summary: `${product.isOrdered ? 'Unmark' : 'Mark'} "${product.name}" as ordered.`,
            details: [
              { label: 'Product', value: product.name },
              { label: 'Current Stock', value: `${product.stock} ${product.unit}` },
              { label: 'Action', value: product.isOrdered ? 'Unmark Ordered' : 'Mark Ordered' },
            ],
            validatedPayload: { productId: product._id, type: rawType, note },
            signature: `adjust_stock:${product._id}:mark_ordered`,
          },
        };
      }

      const quantity = Number(args.quantity);
      if (!Number.isFinite(quantity) || quantity <= 0) {
        return { kind: 'error', payload: { error: 'Quantity must be greater than zero.' } };
      }

      if ((rawType === 'reduce' || rawType === 'damage') && product.stock < quantity) {
        return {
          kind: 'error',
          payload: {
            error: `Insufficient stock for ${product.name}. Available: ${product.stock} ${product.unit}, requested: ${quantity} ${product.unit}.`,
          },
        };
      }

      const actionLabel =
        rawType === 'add' ? 'Add Stock' : rawType === 'damage' ? 'Log Damaged' : 'Reduce Stock';
      const nextStock = rawType === 'add' ? product.stock + quantity : product.stock - quantity;

      return {
        kind: 'confirm',
        action: {
          callId,
          toolName: name,
          title: actionLabel,
          summary: `${actionLabel}: ${quantity} ${product.unit} of ${product.name} (${product.stock} → ${nextStock} ${product.unit}).`,
          details: [
            { label: 'Product', value: product.name },
            { label: 'Action', value: actionLabel },
            { label: 'Quantity', value: `${quantity} ${product.unit}` },
            { label: 'Stock Change', value: `${product.stock} → ${nextStock} ${product.unit}` },
            ...(note ? [{ label: 'Note', value: note }] : []),
          ],
          validatedPayload: {
            productId: product._id,
            productName: product.name,
            type: rawType,
            quantity,
            note,
          },
          signature: `adjust_stock:${product._id}:${rawType}:${quantity}`,
        },
      };
    }

    case 'record_sale': {
      const rawItems = Array.isArray(args.items) ? args.items : [];
      if (rawItems.length === 0) {
        return { kind: 'error', payload: { error: 'At least one sale item is required.' } };
      }

      const allProducts = await api.getProducts();
      const resolvedItems: Array<{
        productId: string;
        productName: string;
        unit: string;
        price: number;
        stock: number;
        quantity: number;
        note?: string;
      }> = [];
      const totalRequestedById = new Map<string, number>();

      for (const raw of rawItems) {
        const item = (raw || {}) as Record<string, unknown>;
        const quantity = Number(item.quantity);
        if (!Number.isFinite(quantity) || quantity <= 0) {
          return { kind: 'error', payload: { error: 'Every sale item quantity must be greater than zero.' } };
        }
        const productId = typeof item.productId === 'string' ? item.productId.trim() : '';
        const productName = typeof item.productName === 'string' ? item.productName.trim() : '';
        const resolved = await resolveProduct(productId, productName, allProducts);
        if (resolved.kind === 'error') return resolved;

        const p = resolved.product;
        totalRequestedById.set(p._id, (totalRequestedById.get(p._id) || 0) + quantity);
        resolvedItems.push({
          productId: p._id,
          productName: p.name,
          unit: p.unit,
          price: p.price,
          stock: p.stock,
          quantity,
          note: typeof item.note === 'string' ? item.note.trim() : undefined,
        });
      }

      for (const [pid, totalQty] of totalRequestedById.entries()) {
        const prod = allProducts.find((p) => p._id === pid);
        if (!prod) {
          return { kind: 'error', payload: { error: 'Product not found.' } };
        }
        if (prod.stock < totalQty) {
          return {
            kind: 'error',
            payload: {
              error: `Insufficient stock for ${prod.name}. Available: ${prod.stock} ${prod.unit}, requested: ${totalQty} ${prod.unit}.`,
            },
          };
        }
      }

      const totalAmount = Number(
        resolvedItems.reduce((sum, i) => sum + i.quantity * i.price, 0).toFixed(2)
      );
      const itemText = resolvedItems
        .map((i) => `${i.quantity} ${i.unit} ${i.productName} (₹${Number((i.quantity * i.price).toFixed(2))})`)
        .join(', ');

      return {
        kind: 'confirm',
        action: {
          callId,
          toolName: name,
          title: 'Record Sale',
          summary: `Record sale: ${itemText}. Total ₹${totalAmount.toLocaleString('en-IN')}.`,
          details: [
            ...resolvedItems.map((i) => ({
              label: i.productName,
              value: `${i.quantity} ${i.unit} × ₹${i.price} = ₹${Number((i.quantity * i.price).toFixed(2))}`,
            })),
            { label: 'Total Amount', value: `₹${totalAmount.toLocaleString('en-IN')}` },
          ],
          validatedPayload: {
            items: resolvedItems.map((i) => ({
              productId: i.productId,
              quantity: i.quantity,
              ...(i.note ? { note: i.note } : {}),
            })),
            totalAmount,
            itemText,
          },
          signature: `record_sale:${resolvedItems.map((i) => `${i.productId}:${i.quantity}`).join('|')}`,
        },
      };
    }

    case 'add_customer': {
      const custName = typeof args.name === 'string' ? args.name.trim() : '';
      const phone = typeof args.phone === 'string' ? args.phone.trim() : '';
      const address = typeof args.address === 'string' ? args.address.trim() : '';
      const creditLimit = args.creditLimit === undefined ? 5000 : Number(args.creditLimit);

      if (!custName) {
        return { kind: 'error', payload: { error: 'Customer name is required.' } };
      }
      if (!Number.isFinite(creditLimit) || creditLimit < 0) {
        return { kind: 'error', payload: { error: 'Credit limit cannot be negative.' } };
      }

      const existing = await api.getCustomers();
      if (existing.some((c) => c.name.toLowerCase() === custName.toLowerCase())) {
        return {
          kind: 'error',
          payload: { error: `Customer "${custName}" already exists.` },
        };
      }

      return {
        kind: 'confirm',
        action: {
          callId,
          toolName: name,
          title: 'Add New Customer',
          summary: `Add customer "${custName}" with credit limit ₹${creditLimit.toLocaleString('en-IN')}.`,
          details: [
            { label: 'Customer', value: custName },
            { label: 'Credit Limit', value: `₹${creditLimit.toLocaleString('en-IN')}` },
            ...(phone ? [{ label: 'Phone', value: 'Provided' }] : []),
            ...(address ? [{ label: 'Address', value: address }] : []),
          ],
          validatedPayload: { name: custName, phone, address, creditLimit },
          signature: `add_customer:${custName.toLowerCase()}:${creditLimit}`,
        },
      };
    }

    case 'add_udhaar':
    case 'record_payment': {
      const amount = Number(args.amount);
      if (!Number.isFinite(amount) || amount <= 0) {
        return { kind: 'error', payload: { error: 'Amount must be greater than zero.' } };
      }

      const customerId = typeof args.customerId === 'string' ? args.customerId.trim() : '';
      const customerName = typeof args.customerName === 'string' ? args.customerName.trim() : '';
      const resolved = await resolveCustomer(customerId, customerName);
      if (resolved.kind === 'error') return resolved;

      const customer = resolved.customer;
      const description = typeof args.description === 'string' ? args.description.trim() : '';

      if (name === 'add_udhaar') {
        const absorbed = Math.min(customer.advanceBalance || 0, amount);
        const projectedCredit = customer.creditBalance + (amount - absorbed);
        return {
          kind: 'confirm',
          action: {
            callId,
            toolName: name,
            title: 'Add Udhaar (Credit)',
            summary: `Add ₹${amount.toLocaleString('en-IN')} udhaar to ${customer.name} (new balance ₹${projectedCredit.toLocaleString('en-IN')}).`,
            details: [
              { label: 'Customer', value: customer.name },
              { label: 'Udhaar Amount', value: `₹${amount.toLocaleString('en-IN')}` },
              { label: 'Current Balance', value: `₹${customer.creditBalance.toLocaleString('en-IN')}` },
              { label: 'New Balance', value: `₹${projectedCredit.toLocaleString('en-IN')}` },
              ...(description ? [{ label: 'Note', value: description }] : []),
            ],
            validatedPayload: {
              customerId: customer._id,
              customerName: customer.name,
              amount,
              description,
            },
            signature: `add_udhaar:${customer._id}:${amount}`,
          },
        };
      }

      const projectedRemaining = Math.max(0, customer.creditBalance - amount);
      const projectedExtraAdvance =
        amount > customer.creditBalance ? amount - customer.creditBalance : 0;

      return {
        kind: 'confirm',
        action: {
          callId,
          toolName: name,
          title: 'Record Payment',
          summary: `Record ₹${amount.toLocaleString('en-IN')} payment from ${customer.name} (remaining udhaar ₹${projectedRemaining.toLocaleString('en-IN')}).`,
          details: [
            { label: 'Customer', value: customer.name },
            { label: 'Payment Amount', value: `₹${amount.toLocaleString('en-IN')}` },
            { label: 'Current Udhaar', value: `₹${customer.creditBalance.toLocaleString('en-IN')}` },
            { label: 'Remaining Udhaar', value: `₹${projectedRemaining.toLocaleString('en-IN')}` },
            ...(projectedExtraAdvance > 0
              ? [{ label: 'Advance Saved', value: `₹${projectedExtraAdvance.toLocaleString('en-IN')}` }]
              : []),
            ...(description ? [{ label: 'Note', value: description }] : []),
          ],
          validatedPayload: {
            customerId: customer._id,
            customerName: customer.name,
            amount,
            description,
          },
          signature: `record_payment:${customer._id}:${amount}`,
        },
      };
    }

    default:
      return { kind: 'error', payload: { error: `Unknown write tool: ${name}` } };
  }
}

export async function executeConfirmedWriteAction(
  action: PendingConfirmationAction
): Promise<{ message: string; payload: Record<string, unknown> }> {
  const p = action.validatedPayload;

  switch (action.toolName) {
    case 'create_reminder': {
      const rem = await api.createReminder({
        title: String(p.title),
        dueDate: String(p.dueDate),
        dueTimeText: String(p.dueTimeText),
        priority: p.priority as 'low' | 'medium' | 'high',
      });
      const msg = `Reminder created: "${rem.title}" (${rem.dueTimeText}).`;
      return { message: msg, payload: { success: true, reminder: sanitizeReminder(rem) } };
    }

    case 'complete_reminder': {
      const rem = await api.updateReminder(String(p.reminderId), {
        completed: Boolean(p.completed),
      });
      const msg = `Reminder "${rem.title}" marked as ${rem.completed ? 'completed' : 'pending'}.`;
      return { message: msg, payload: { success: true, reminder: sanitizeReminder(rem) } };
    }

    case 'delete_reminder': {
      await api.deleteReminder(String(p.reminderId));
      const msg = `Deleted reminder "${String(p.title)}".`;
      return { message: msg, payload: { success: true, deletedReminderId: p.reminderId } };
    }

    case 'add_product': {
      const prod = await api.createProduct({
        name: String(p.name),
        category: String(p.category),
        unit: String(p.unit),
        stock: Number(p.stock),
        minStock: Number(p.minStock),
        price: Number(p.price),
        ...(p.costPrice !== undefined ? { costPrice: Number(p.costPrice) } : {}),
      });
      const msg = `Added product ${prod.name} (${prod.stock} ${prod.unit}, ₹${prod.price}/${prod.unit}).`;
      return { message: msg, payload: { success: true, product: sanitizeProduct(prod) } };
    }

    case 'adjust_stock': {
      const res = await api.adjustProduct(String(p.productId), {
        type: p.type as 'add' | 'reduce' | 'damage' | 'mark_ordered',
        ...(p.quantity !== undefined ? { quantity: Number(p.quantity) } : {}),
        ...(p.note ? { note: String(p.note) } : {}),
      });
      return {
        message: res.message,
        payload: {
          success: true,
          message: res.message,
          product: sanitizeProduct(res.product),
        },
      };
    }

    case 'record_sale': {
      const items = p.items as Array<{ productId: string; quantity: number; note?: string }>;
      const res = await api.recordManualSale(items);
      const totalAmount = Number(p.totalAmount);
      const msg = `Sale recorded: ${String(p.itemText)} (Total ₹${totalAmount.toLocaleString('en-IN')}).`;
      return {
        message: msg,
        payload: {
          success: true,
          totalAmount,
          transactionsCount: res.transactions.length,
        },
      };
    }

    case 'add_customer': {
      const cust = await api.createCustomer({
        name: String(p.name),
        ...(p.phone ? { phone: String(p.phone) } : {}),
        ...(p.address ? { address: String(p.address) } : {}),
        creditLimit: Number(p.creditLimit),
      });
      const msg = `Added customer ${cust.name} (limit ₹${cust.creditLimit.toLocaleString('en-IN')}).`;
      return {
        message: msg,
        payload: { success: true, customer: sanitizeCustomer(cust) },
      };
    }

    case 'add_udhaar': {
      const res = await api.addCustomerCredit(
        String(p.customerId),
        Number(p.amount),
        p.description ? String(p.description) : undefined
      );
      return {
        message: res.message,
        payload: {
          success: true,
          message: res.message,
          customer: sanitizeCustomer(res.customer),
        },
      };
    }

    case 'record_payment': {
      const res = await api.recordCustomerPayment(
        String(p.customerId),
        Number(p.amount),
        p.description ? String(p.description) : undefined
      );
      return {
        message: res.message,
        payload: {
          success: true,
          message: res.message,
          customer: sanitizeCustomer(res.customer),
        },
      };
    }

    default:
      throw new Error(`Unsupported write tool: ${action.toolName}`);
  }
}
