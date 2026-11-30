# KaamKiBaat (काम की बात)
### Small Business Companion with Gemini Live Voice Assistant

[![Node.js](https://img.shields.io/badge/Node.js-v20+-green.svg)](https://nodejs.org/)
[![React](https://img.shields.io/badge/React-v18-blue.svg)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-v5-blue.svg)](https://www.typescriptlang.org/)
[![MongoDB](https://img.shields.io/badge/MongoDB-Mongoose-brightgreen.svg)](https://www.mongodb.com/)
[![TailwindCSS](https://img.shields.io/badge/TailwindCSS-v3.4-38B2AC.svg)](https://tailwindcss.com/)

---

## 1. Overview

**KaamKiBaat** is a full-stack web application built for Indian kirana stores and small retailers. It combines a complete manual dashboard with a **talk-active Gemini Live API voice assistant** (`gemini-3.8-live` via `@google/genai`) supporting Hindi, Hinglish, Marathi, and English.

### Key Features
- **Business Dashboard**: Real-time today's sales, estimated profit, transaction count, total pending *udhaar*, low-stock alerts, recent activity, and pending reminders.
- **Inventory Management**: Searchable catalog (including Hindi/Marathi aliases), category & stock-status filters, product creation, and quick stock adjustments (`+5`, `-1`, `Damaged`, `Mark Ordered`).
- **Sales & Billing**: Multi-line manual billing with atomic stock validation across all items and sales history tracking.
- **Udhaar / Customer Credit (Khata)**: Customer credit balances, credit additions, payment recording with automatic advance-balance tracking, and highest-due highlighting.
- **Customer Directory**: Customer search, creation, credit limits, and per-customer transaction history modal.
- **Reminders**: Create, complete/reopen, and delete store reminders with priority levels.
- **Daily Reports ("Aaj Ka Hisaab")**: Daily sales, profit, credit given, cash collected, low-stock watchlist, clipboard copy, and WhatsApp sharing.
- **Talk-Active Gemini Live Voice Assistant**:
  - Floating microphone button available on every page (starts off until tapped) with live input/output audio transcription and **Stop** button.
  - Real-time bidirectional audio using `AudioWorklet` (16 kHz, 16-bit mono little-endian PCM) and 24 kHz 16-bit PCM playback with immediate queue clearing on user interruption.
  - Session management via `sessionResumption` (`sessionResumptionUpdate` + `goAway` reconnect) and `contextWindowCompression` (`slidingWindow`).
  - Short-lived, single-use ephemeral tokens minted on the backend (`POST /api/voice/token`, `v1alpha`, locked to `models/gemini-3.8-live`, IP rate-limited, CORS-restricted to the frontend origin).
  - **Safety & Confirmation Gate**: All write tools are declared with `Behavior.BLOCKING`, pre-validated against live store data, and require explicit user confirmation (tap **Confirm** or say *"yes / haan"* in a new utterance after the confirmation card appears; 60-second expiry; duplicate `callId` guard; cancellation handling).

---

## 2. Technology Stack & Structure

| Layer | Technologies Used |
|---|---|
| **Frontend** | React 18, TypeScript, Vite, Tailwind CSS, React Router 7, Lucide React, `@google/genai`, `AudioWorklet` |
| **Backend** | Node.js (CommonJS), Express 4, Mongoose 8, CORS, Morgan, dotenv, `@google/genai` |
| **Database** | MongoDB (`mongodb://127.0.0.1:27017/kaamkibaat`) |

```text
KaamKiBaat-main/
├── backend/
│   ├── .env.example
│   ├── src/
│   │   ├── config/         # db.js, seed.js
│   │   ├── models/         # Product, Customer, Transaction, Reminder
│   │   ├── routes/         # dashboard, products, customers, transactions, reminders, settings, voice
│   │   ├── services/       # businessService.js
│   │   └── server.js
│   └── test/               # voiceRoutes.test.js
├── frontend/
│   ├── public/             # logo.svg, pcm-capture-worklet.js
│   ├── scripts/            # run-voice-tests.mjs
│   └── src/
│       ├── api/            # client.ts
│       ├── components/     # layout/, dashboard/, voice/VoiceAssistantWidget.tsx
│       ├── context/        # BusinessContext, ToastContext, VoiceContext
│       ├── lib/            # audioUtils.ts, voiceTools.ts, confirmationState.ts, __tests__/
│       ├── types/
│       └── views/          # Dashboard, Inventory, Sales, Udhaar, Customers, Reminders, Reports, Settings
└── package.json
```

---

## 3. Setup & Running Locally

### Prerequisites
- Node.js v20+ and npm
- MongoDB running on `mongodb://127.0.0.1:27017`
- A Gemini API key for voice features (`GEMINI_API_KEY`)

### Configuration
Copy `backend/.env.example` to `backend/.env` (git-ignored) and set:
```env
PORT=5000
MONGODB_URI=mongodb://127.0.0.1:27017/kaamkibaat
NODE_ENV=development
GEMINI_API_KEY=your_gemini_api_key_here
```

### Install, Seed & Run
```bash
# Install dependencies
cd backend && npm install
cd ../frontend && npm install

# Seed demo data (from project root)
npm run seed

# Start backend (:5000) and frontend (:5173)
npm run dev:backend
npm run dev:frontend
```
*(On Windows PowerShell where `npm.ps1` execution is restricted, use `npm.cmd`.)*

---

## 4. Voice Assistant Tools

### Read Tools (execute immediately)
- `get_current_time` (exact Indian Standard Time, `Asia/Kolkata`, `UTC+05:30`)
- `get_dashboard_metrics`, `get_daily_summary`
- `search_products`, `list_low_stock`
- `search_customers`, `get_customer_history`
- `list_reminders`
- `open_page` (navigates between `dashboard`, `inventory`, `sales`, `udhaar`, `customers`, `reminders`, `reports`, `settings`)

### Write Tools (`Behavior.BLOCKING`, require Confirmation Card approval)
- **Reminders**: `create_reminder`, `complete_reminder`, `delete_reminder`
- **Inventory**: `add_product`, `adjust_stock` (`add`, `reduce`, `damage`, `mark_ordered`)
- **Sales**: `record_sale` (checks aggregated stock across all items)
- **Customers & Khata**: `add_customer`, `add_udhaar`, `record_payment`

*Note: Demo reset, product deletion, and customer deletion are intentionally excluded from voice tools.*

---

## 5. REST API Endpoints

- `GET /api/health` — Backend health status
- `GET /api/dashboard/metrics` — Dashboard KPIs, low-stock items, recent activity, pending reminders
- `GET /api/dashboard/daily-summary` — Daily hisaab summary & WhatsApp text
- `POST /api/voice/token` — Mints single-use `v1alpha` ephemeral token locked to `models/gemini-3.8-live`
- `GET /api/products`, `POST /api/products`, `PATCH /api/products/:id`, `DELETE /api/products/:id`, `POST /api/products/:id/adjust`
- `GET /api/customers`, `POST /api/customers`, `PATCH /api/customers/:id`, `DELETE /api/customers/:id`, `GET /api/customers/:id/transactions`, `POST /api/customers/:id/credit`, `POST /api/customers/:id/payment`
- `GET /api/transactions`, `POST /api/transactions/sale`
- `GET /api/reminders`, `POST /api/reminders`, `PATCH /api/reminders/:id`, `DELETE /api/reminders/:id`
- `POST /api/settings/reset-demo` — Restores the seeded demo dataset

---

## 6. Build & Tests

```bash
# Production build (TypeScript check + Vite bundle)
npm run build

# Frontend tool validation & confirmation unit tests
cd frontend && npm test

# Backend token route & security tests
cd backend && npm test
```
