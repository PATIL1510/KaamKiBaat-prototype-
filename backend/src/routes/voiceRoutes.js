const express = require('express');
const { GoogleGenAI, Type, Behavior } = require('@google/genai');

const router = express.Router();

const LIVE_MODEL = 'models/gemini-3.8-live';

const SYSTEM_INSTRUCTION = [
  'You are KaamKiBaat, a friendly and concise business assistant for an Indian kirana store owner.',
  'Reply in the same language the user uses: Hindi, Hinglish, Marathi, or English. Use short, simple sentences.',
  'Ask ONE follow-up question at a time when a detail is missing.',
  'Never invent products, customers, prices, stock, or balances. Always get them from your tools.',
  'All dates and times use Indian Standard Time (IST, Asia/Kolkata, UTC+05:30).',
  'Always call get_current_time whenever the user asks for the current time or date, or before calculating any relative reminder date or time (such as today, kal/tomorrow, in 30 minutes, shaam 6 baje).',
  'If several customers or products match a name, ask the user which one they mean.',
  'Repeat exact names, quantities, dates, and rupee amounts before any change.',
  'Once the target product, customer, or reminder is uniquely identified and required details are known, call the write tool right away so the confirmation card appears in the UI. Do not ask for verbal confirmation before calling the write tool.',
  'When a write tool returns confirmation_required, ask the user to confirm by tapping Confirm or saying yes/haan (or no/nahi to cancel). Do not call the same write tool again while waiting for confirmation.',
  'Say "done" only after the tool or confirmed action returns success. If it fails, explain why.',
  'Never offer or attempt demo reset, product deletion, or customer deletion.',
].join(' ');

const TOOL_DECLARATIONS = [
  // Read tools
  {
    name: 'get_current_time',
    description: 'Get the exact current date and time in Indian Standard Time (IST, Asia/Kolkata, UTC+05:30), including today and tomorrow YYYY-MM-DD dates.',
    parameters: {
      type: Type.OBJECT,
      properties: {},
    },
  },
  {
    name: 'get_dashboard_metrics',
    description: 'Get today sales, estimated profit, transaction count, total pending udhaar, and low-stock alert count/items.',
    parameters: {
      type: Type.OBJECT,
      properties: {},
    },
  },
  {
    name: 'get_daily_summary',
    description: 'Get the full daily hisaab summary including total sales, profit, credit given, cash collected, and low-stock watchlist.',
    parameters: {
      type: Type.OBJECT,
      properties: {},
    },
  },
  {
    name: 'search_products',
    description: 'Search inventory products by name, Hindi/Marathi alias (e.g. cheeni, chawal, doodh), category, or stock status.',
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
    description: 'List all products currently at or below minimum stock threshold (low or out of stock).',
    parameters: {
      type: Type.OBJECT,
      properties: {},
    },
  },
  {
    name: 'search_customers',
    description: 'Search customers by name to check their udhaar balance, advance balance, and credit limit.',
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
    description: 'Get recent udhaar/payment transactions for a specific customer by customerId or customerName.',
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
    description: 'Navigate the app UI to a specific page when the user asks to open or view a section.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        page: {
          type: Type.STRING,
          description: 'Target page: dashboard, inventory, sales, udhaar, customers, reminders, reports, or settings.',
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
    description: 'Adjust stock for an existing product: add stock, reduce stock, log damaged units, or toggle ordered status (requires user confirmation).',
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
    description: 'Record a payment received from a customer toward their udhaar balance (requires user confirmation).',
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

// Basic sliding-window IP rate limiter for token minting (max 20 requests per 60s)
const rateLimitMap = new Map();
const WINDOW_MS = 60 * 1000;
const MAX_REQUESTS_PER_WINDOW = 20;

function tokenRateLimiter(req, res, next) {
  const ip = req.ip || req.socket?.remoteAddress || 'unknown';
  const now = Date.now();
  const timestamps = (rateLimitMap.get(ip) || []).filter((ts) => now - ts < WINDOW_MS);

  if (timestamps.length >= MAX_REQUESTS_PER_WINDOW) {
    return res.status(429).json({
      error: 'Too many voice session requests. Please wait a minute before trying again.',
    });
  }

  timestamps.push(now);
  rateLimitMap.set(ip, timestamps);
  next();
}

router.post('/token', tokenRateLimiter, async (req, res) => {
  try {
    const apiKey = (process.env.GEMINI_API_KEY || '').trim();
    if (!apiKey || apiKey === 'your_gemini_api_key_here') {
      return res.status(503).json({
        error: 'GEMINI_API_KEY is not configured in backend/.env.',
      });
    }

    const client = new GoogleGenAI({
      apiKey,
      httpOptions: { apiVersion: 'v1alpha' },
    });

    const expireTime = new Date(Date.now() + 30 * 60 * 1000).toISOString();
    const newSessionExpireTime = new Date(Date.now() + 60 * 1000).toISOString();

    const tokenResponse = await client.authTokens.create({
      config: {
        uses: 1,
        expireTime,
        newSessionExpireTime,
        liveConnectConstraints: {
          model: LIVE_MODEL,
          config: {
            responseModalities: ['AUDIO'],
            inputAudioTranscription: {},
            outputAudioTranscription: {},
            contextWindowCompression: {
              slidingWindow: {},
            },
            tools: [{ functionDeclarations: TOOL_DECLARATIONS }],
            systemInstruction: {
              parts: [{ text: SYSTEM_INSTRUCTION }],
            },
          },
        },
      },
    });

    if (!tokenResponse?.name) {
      return res.status(502).json({
        error: 'Failed to mint ephemeral voice token from Gemini API.',
      });
    }

    res.json({
      token: tokenResponse.name,
      model: 'gemini-3.8-live',
      expiresAt: expireTime,
    });
  } catch (err) {
    console.error('Error creating Gemini ephemeral token:', err);
    if (err?.status === 429) {
      return res.status(429).json({
        error: 'Gemini API rate limit reached. Please wait a moment and try again.',
      });
    }
    const status = err?.status && err.status >= 400 && err.status < 600 ? err.status : 500;
    res.status(status).json({
      error: err?.message || 'Failed to create ephemeral voice token.',
    });
  }
});

module.exports = router;
