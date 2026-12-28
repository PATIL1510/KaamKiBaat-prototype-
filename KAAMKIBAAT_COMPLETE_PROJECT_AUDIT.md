# KAAMKIBAAT — COMPLETE PROJECT AUDIT & TECHNICAL REPORT

**Audit Date:** 2026-12-18 (Workspace inspected at Git commit `75758e7`)  
**Workspace Root:** `KaamKiBaat-main`  
**Audit Scope:** Full static code inspection across frontend, backend, database models, Gemini Live API integration, voice pipeline, business logic, security posture, dependencies, non-destructive build/unit-test verification, and hackathon readiness assessment.  
**Audit Constraint Compliance:** Zero existing source files modified, deleted, or overwritten; zero paid Gemini API calls executed; zero database mutations performed; zero secrets or private environment variable values disclosed.

---

## 1. Executive Summary

**KaamKiBaat ("काम की बात")** is a working-prototype, full-stack web application built on **React 18 + TypeScript + Tailwind CSS (Vite)** and **Node.js + Express 4 + MongoDB (Mongoose 8)** for Indian small retailers (*kirana* stores). It pairs a manual 8-page business dashboard (Dashboard, Inventory, Sales & Billing, Udhaar Khata, Customers, Reminders, Daily Reports, Settings) with a **Gemini Live API** voice assistant (`models/gemini-3.8-live` via `@google/genai` v3.6.1).

The codebase is substantially built and cleanly structured: TypeScript compilation (`tsc --noEmit`), Vite production bundling (`vite build`), Node syntax checks across all 15 backend JS files, backend unit tests (2/2 mocked/static), and frontend voice tool/confirmation unit tests (8/8 mocked) all pass in this audit. However, **end-to-end live runtime verification against a running MongoDB instance, live Chrome DevTools browser microphone interaction, and live Gemini Live API sessions was NOT executed in this audit** (MongoDB was not listening on port `27017` during inspection, and paid external API calls were prohibited by audit rule 10). Additionally, there is no user authentication/authorization, several backend endpoints (`PATCH`/`DELETE` for products and customers) have no frontend UI, multi-item sales lack MongoDB ACID transaction rollback, credit limits are stored but not enforced, regex search inputs are unescaped, and live Netlify deployment artifacts (`netlify.toml`, `_redirects`) are absent.

---

## 2. Project Overview

The inspected implementation matches the intended small-business companion concept at a **single-store prototype level**:

| Intended Feature | Actual Codebase Status | Primary Code Evidence |
|---|---|---|
| Inventory & stock management | **Implemented** (UI + REST API + Voice) | `frontend/src/views/InventoryView.tsx`, `backend/src/routes/productRoutes.js`, `backend/src/services/businessService.js` |
| Sales recording | **Implemented** (Cash/general multi-line sales; no customer-linked credit sale on Sales page) | `frontend/src/views/SalesView.tsx`, `backend/src/routes/transactionRoutes.js` |
| Customer management | **Implemented** (Create/search/view history in UI; edit/delete in backend only) | `frontend/src/views/CustomersView.tsx`, `backend/src/routes/customerRoutes.js` |
| Udhaar / credit tracking | **Implemented** (Separate credit balance + automatic advance balance absorption) | `frontend/src/views/UdhaarView.tsx`, `backend/src/services/businessService.js` |
| Payment records | **Implemented** (Customer payment recording reduces credit and stores excess as advance) | `frontend/src/views/UdhaarView.tsx`, `backend/src/routes/customerRoutes.js` |
| Reminders | **Partially Implemented** (CRUD + IST date parsing implemented; active scheduled notifications/alarms missing) | `frontend/src/views/RemindersView.tsx`, `backend/src/routes/reminderRoutes.js` |
| Low-stock alerts | **Implemented** (Passive badges/lists on Dashboard, Inventory, Reports; `stock <= minStock`) | `frontend/src/components/dashboard/LowStockWidget.tsx`, `backend/src/models/Product.js` |
| Business summaries & reports | **Implemented** ("Aaj Ka Hisaab" today-only IST metrics + WhatsApp share link + clipboard copy) | `frontend/src/views/ReportsView.tsx`, `backend/src/services/businessService.js` |
| Voice-based commands & NLI | **Implemented, not live-verified in this audit** (Gemini Live bidirectional PCM audio + 18 function declarations + UI confirmation gate) | `backend/src/routes/voiceRoutes.js`, `frontend/src/context/VoiceContext.tsx`, `frontend/src/lib/voiceTools.ts` |

---

## 3. Actual Technology Stack

Verified directly from `package.json`, `backend/package.json`, `frontend/package.json`, and installed `node_modules/*/package.json` on **Node.js `v26.14.0` / npm `11.21.3`**:

| Layer | Technology | Installed Version | Evidence File |
|---|---|---|---|
| **Frontend UI** | React + React DOM | `18.3.1` | `frontend/package.json` |
| **Language** | TypeScript | `5.9.3` (declared `^5.6.3`) | `frontend/tsconfig.json`, `frontend/package.json` |
| **Bundler / Dev Server** | Vite + `@vitejs/plugin-react` | `7.3.8` / `4.7.0` | `frontend/vite.config.ts` |
| **Routing** | React Router DOM | `7.18.7` (declared `^7.1.1`) | `frontend/src/App.tsx` |
| **Styling** | Tailwind CSS + PostCSS + Autoprefixer | `3.4.19` / `8.5.34` / `10.7.1` | `frontend/tailwind.config.js`, `frontend/postcss.config.js` |
| **Icons** | `lucide-react` | `0.468.0` | `frontend/package.json` |
| **Voice / AI SDK (Client & Server)** | `@google/genai` | `3.6.1` | `frontend/src/context/VoiceContext.tsx`, `backend/src/routes/voiceRoutes.js` |
| **Audio Capture / Playback** | Web Audio API (`AudioWorkletNode`, `AudioContext`, `MediaStream`) | Browser Native | `frontend/public/pcm-capture-worklet.js`, `frontend/src/lib/audioUtils.ts` |
| **Backend Runtime / Framework** | Node.js (CommonJS) + Express | Express `4.22.3` (declared `^4.21.2`) | `backend/src/server.js` |
| **Database & ODM** | MongoDB + Mongoose | Mongoose `8.24.11` (declared `^8.9.2`) | `backend/src/config/db.js`, `backend/src/models/*.js` |
| **Middleware & Config** | `cors`, `morgan`, `dotenv` | `2.8.6` / `1.12.1` / `16.6.1` | `backend/src/server.js` |
| **Testing** | Node native test runner (`node --test`), `esbuild` (bundled via Vite dep) | Node `v26.14.0` | `backend/test/voiceRoutes.test.js`, `frontend/scripts/run-voice-tests.mjs` |

---

## 4. Complete Frontend Analysis

### 4.1 Architecture, Entry Points, and Design System
- **Entry Point:** `frontend/index.html` mounts `/src/main.tsx` (`React.StrictMode`), which renders `App` (`frontend/src/App.tsx`). Inter and Noto Sans Devanagari Google Fonts are loaded in `frontend/index.html:10` and `frontend/src/index.css:7`.
- **Routing (`frontend/src/App.tsx:18-38`):** Uses `BrowserRouter` with 8 client-side routes and a wildcard fallback (`*` -> `<Navigate to="/" replace />`):
  - `/` (`DashboardView`), `/inventory` (`InventoryView`), `/sales` (`SalesView`), `/udhaar` (`UdhaarView`), `/customers` (`CustomersView`), `/reminders` (`RemindersView`), `/reports` (`ReportsView`), `/settings` (`SettingsView`).
- **State Management:** React Context API only (no Redux/Zustand/React Query):
  - `ToastProvider` (`frontend/src/context/ToastContext.tsx`): Ephemeral toast stack auto-dismissed after 4,000 ms.
  - `BusinessProvider` (`frontend/src/context/BusinessContext.tsx`): Holds `metrics`, `products`, `customers`, `transactions`, `reminders`, `loading`, `error`; runs `Promise.all` via `refreshAll()` on mount (`limit: 50` transactions).
  - `VoiceProvider` (`frontend/src/context/VoiceContext.tsx`): Holds WebSocket Gemini Live `Session`, `AudioContext`, `AudioWorkletNode`, `PcmPlaybackQueue`, live transcripts, and 60s write-confirmation card state.
- **API Client (`frontend/src/api/client.ts:10`):** Hardcodes `const API_BASE = '/api'` and wraps `fetch` in `request<T>` with custom `ApiError(message, status)`. Dev requests rely on `frontend/vite.config.ts:8-11` proxying `/api` to `http://localhost:5000`.
- **UI Design System & Responsiveness:** Custom Tailwind theme in `frontend/tailwind.config.js` (`brand`, `surface`, `text`, `accent`, `shadow-card`, `shadow-voice`). Desktop sidebar (`Sidebar.tsx`) displays all 8 links (`hidden md:flex`), while mobile bottom bar (`MobileNav.tsx`) is `md:hidden` and displays **only 4 links** (`Home`, `Stock`, `Sales`, `Udhaar`), leaving `Customers`, `Reminders`, `Daily Reports`, and `Settings` unreachable via mobile navigation taps (though still reachable via URL or voice `open_page`).

### 4.2 Feature-by-Feature Frontend Matrix

| Feature | Frontend Files | Implemented? | Connected to Backend? | Verified? | Problems / Observations |
|---|---|---|---|---|---|
| **Dashboard** | `DashboardView.tsx`, `MetricsGrid.tsx`, `LowStockWidget.tsx`, `RecentActivityWidget.tsx`, `TodayRemindersWidget.tsx` | Yes | Yes (`GET /api/dashboard/metrics`, `PATCH /api/reminders/:id`) | TypeScript compiles; runtime with live DB **not tested** in audit | `TodayRemindersWidget.tsx:15-18` `handleToggle` lacks `try/catch` (unhandled promise rejection on API failure). |
| **Inventory / Stock** | `InventoryView.tsx` | Yes | Yes (`GET/POST /api/products`, `POST /api/products/:id/adjust`) | TypeScript compiles; runtime **not tested** | Edit product (`PATCH`) and Delete product (`DELETE`) UI controls do not exist. `newProd` has default strings (`stock: '10'`, `price: '50'`). Search/filters run client-side on preloaded `products`. |
| **Sales & Billing** | `SalesView.tsx` | Yes | Yes (`GET /api/transactions`, `POST /api/transactions/sale`) | TypeScript compiles; runtime **not tested** | Cash/general product sale only; cannot attach a customer or convert a sale into *udhaar* directly. No manual Undo UI button even though `status === 'undone'` rendering exists (`SalesView.tsx:151`). |
| **Udhaar / Khata** | `UdhaarView.tsx` | Yes | Yes (`POST /api/customers/:id/credit`, `POST /api/customers/:id/payment`) | TypeScript compiles; runtime **not tested** | Displays "Highest Due" badge strictly on `index === 0` (`UdhaarView.tsx:123`), relying on backend sort order (`creditBalance: -1`). |
| **Customers** | `CustomersView.tsx` | Yes | Yes (`GET/POST /api/customers`, `GET /api/customers/:id/transactions`) | TypeScript compiles; runtime **not tested** | `form.notes` state exists (`CustomersView.tsx:14`) and is sent on submit, but **no notes input field is rendered** in JSX. Edit/Delete customer UI is missing. Modal error falls back gracefully. |
| **Reminders** | `RemindersView.tsx` | Yes (CRUD only) | Yes (`GET/POST /api/reminders`, `PATCH/DELETE /api/reminders/:id`) | TypeScript compiles; runtime **not tested** | **No active notification/alarm scheduler** (`dueDate`/`dueTimeText` are stored and shown, never triggered). No UI edit flow for title/date/time. `dueTimeText` is free text (default `'09:00 AM'`). |
| **Reports ("Aaj Ka Hisaab")** | `ReportsView.tsx` | Yes (Today only) | Yes (`GET /api/dashboard/daily-summary`) | TypeScript compiles; runtime **not tested** | `handleCopy` (`ReportsView.tsx:22-26`) lacks `try/catch` around `navigator.clipboard.writeText()`. Only shows current IST day; no historical date filter, CSV/PDF export, or charts. |
| **Voice Assistant** | `VoiceAssistantWidget.tsx`, `VoiceContext.tsx`, `voiceTools.ts`, `confirmationState.ts`, `audioUtils.ts`, `pcm-capture-worklet.js` | Yes | Yes (`POST /api/voice/token` + direct browser WebSocket to Gemini Live + REST APIs) | Unit tests pass with mocked `fetch` (8/8); **real mic / live Gemini WS not tested in audit** | Depends on valid external `GEMINI_API_KEY`, browser `AudioWorklet` + mic permission, and `v1alpha` `gemini-3.8-live` availability. |
| **Settings** | `SettingsView.tsx` | Minimal (Demo Reset only) | Yes (`POST /api/settings/reset-demo`) | TypeScript compiles; runtime **not tested** | Contains **only** "Reset Demo Data" button with **no confirmation dialog**, risking accidental wipe of all DB collections on a single click. |

### 4.3 Partially Functional / Hidden / Missing UI Controls
- **No Undo Button Anywhere in UI:** `RecentActivityWidget.tsx:29,36` and `SalesView.tsx:151,158` check `tx.status === 'undone'` and render strikethrough/"Undone" badges, but no view has an Undo trigger and no `/undo` backend endpoint exists.
- **Hidden Customer `notes` Input:** `CustomersView.tsx:14,37` initializes `notes: ''` and submits it, but lines `78-124` only render Name, Phone, Address, and Credit Limit.
- **Mobile Navigation Gap:** `MobileNav.tsx:5-10` excludes `/customers`, `/reminders`, `/reports`, and `/settings`.
- **Unexposed Product/Customer Edit & Delete:** Backend supports `PATCH`/`DELETE /api/products/:id` and `PATCH`/`DELETE /api/customers/:id`, but no buttons or forms call them.

---

## 5. Complete Backend Analysis

- **Framework & Entry Point:** Express `4.22.3` (CommonJS) in `backend/src/server.js`. Loads `dotenv`, configures `cors({ origin: FRONTEND_ORIGIN })` (`http://localhost:5173` fallback), `express.json()`, `morgan('dev')`, 7 route modules, a 4-argument Express error handler (`server.js:35-41`), connects to MongoDB via `connectDB()`, and calls `app.listen(PORT)` (`5000` fallback).
- **Architecture:** Routes (`backend/src/routes/*.js`) delegate most domain logic to `backend/src/services/businessService.js`, except `reminderRoutes.js` and `transactionRoutes.js` (`GET /` and `POST /sale` pre-validation) which interact with Mongoose models directly.
- **Middleware & Validators:** No dedicated validation library (`zod`/`joi`/`express-validator`), no authentication middleware, and no helmet/security headers. Validation is ad-hoc `if` checks inside routes/services plus Mongoose schema constraints.
- **Error Handling & API Responses:**
  - `server.js:37` sets `status = err.statusCode || 500` and returns `{ error: err.message || 'Internal server error' }`.
  - **Defect:** Mongoose `ValidationError` and `CastError` (e.g., invalid `:id` format on `PATCH`/`DELETE`/`GET /:id`) do not have `.statusCode`, so they fall through as **HTTP 500** instead of **400/404**. Also `console.error(err)` logs full stack/error objects.
  - Response shapes are inconsistent across endpoints: `GET`/`POST /api/products` return raw Mongoose documents/arrays, `POST /adjust` returns `{ product, transaction, message }`, `POST /transactions/sale` returns `{ success: true, transactions }`, `DELETE /api/reminders/:id` returns `{ success: true }`.
- **Environment Configuration (`backend/.env`):** Verified presence (values NOT inspected/exposed): `PORT`, `MONGODB_URI` (`mongodb://` local URI), `NODE_ENV`, and `GEMINI_API_KEY` are set; `FRONTEND_ORIGIN` is NOT set in `backend/.env` (falls back to `'http://localhost:5173'`). A stale comment (`# Optional Gemini API Key ... offline NLP runs automatically without it`) remains in `backend/.env`.

---

## 6. API Endpoint Inventory

All 23 endpoints registered across `backend/src/server.js` and `backend/src/routes/*.js`:

| Method | Endpoint | Purpose | Route Handler / Service | Database Operation | Audit Status |
|---|---|---|---|---|---|
| `GET` | `/api/health` | Service health check | `server.js:23` | None | Implemented, not runtime-tested (DB down) |
| `GET` | `/api/dashboard/metrics` | Today IST sales/profit, tx count, udhaar, advance, low stock, recent activity, top 5 reminders | `dashboardRoutes.js:6` -> `getDashboardMetrics()` | `Product.find`, `Customer.find`, `Transaction.find` (×2), `Reminder.find` | Implemented, not runtime-tested |
| `GET` | `/api/dashboard/daily-summary` | Today IST totals & preformatted WhatsApp message text | `dashboardRoutes.js:15` -> `getDailySummary()` | `Transaction.find`, `Product.find`, `Customer.find` | Implemented, not runtime-tested |
| `GET` | `/api/products` | List/filter products by regex search, category, virtual `stockStatus` | `productRoutes.js:12` | `Product.find().sort({ name: 1 })` | Implemented (unescaped `RegExp` bug) |
| `POST` | `/api/products` | Create product + `inventory_add` audit tx | `productRoutes.js:35` -> `createProductRecord()` | `Product.findOne`, `Product.create`, `Transaction.create` | Implemented (falsy `0` bug on `minStock`/`costPrice`) |
| `PATCH` | `/api/products/:id` | Update product fields + tx log (unused by UI) | `productRoutes.js:48` -> `updateProductRecord()` | `Product.findById`, `product.save`, `Transaction.create` | Implemented, unused by UI, not tested |
| `DELETE` | `/api/products/:id` | Delete product + tx log (unused by UI) | `productRoutes.js:61` -> `deleteProductRecord()` | `Product.findById`, `Product.findByIdAndDelete`, `Transaction.create` | Implemented, unused by UI, not tested |
| `POST` | `/api/products/:id/adjust` | Adjust stock (`add`, `reduce`, `damage`, `mark_ordered`) | `productRoutes.js:73` -> `adjustProductStock()` | `Product.findById`, `product.save`, `Transaction.create` | Implemented, not runtime-tested |
| `GET` | `/api/customers` | List/search customers sorted by highest credit due | `customerRoutes.js:14` | `Customer.find().sort({ creditBalance: -1, name: 1 })` | Implemented (unescaped `RegExp` bug) |
| `POST` | `/api/customers` | Create customer + `credit` creation log tx | `customerRoutes.js:29` -> `createCustomerRecord()` | `Customer.findOne`, `Customer.create`, `Transaction.create` | Implemented (falsy `0` `creditLimit` bug) |
| `PATCH` | `/api/customers/:id` | Update customer fields + tx log (unused by UI) | `customerRoutes.js:42` -> `updateCustomerRecord()` | `Customer.findById`, `customer.save`, `Transaction.create` | Implemented, unused by UI, not tested |
| `DELETE` | `/api/customers/:id` | Delete customer + tx log (unused by UI) | `customerRoutes.js:55` -> `deleteCustomerRecord()` | `Customer.findById`, `Customer.findByIdAndDelete`, `Transaction.create` | Implemented, unused by UI, not tested |
| `GET` | `/api/customers/:id/transactions` | Fetch up to 50 transactions for customer | `customerRoutes.js:67` | `Transaction.find({ customer }).sort({ createdAt: -1 }).limit(50)` | Implemented, not runtime-tested |
| `POST` | `/api/customers/:id/credit` | Add *udhaar* (absorbs `advanceBalance` first) | `customerRoutes.js:76` -> `recordCustomerCredit()` | `Customer.findById`, `customer.save`, `Transaction.create` | Implemented (does not enforce `creditLimit`) |
| `POST` | `/api/customers/:id/payment` | Record payment (reduces `creditBalance`, stores excess in `advanceBalance`) | `customerRoutes.js:91` -> `recordCustomerPayment()` | `Customer.findById`, `customer.save`, `Transaction.create` | Implemented, not runtime-tested |
| `GET` | `/api/transactions` | Query transactions by `type`, `status`, `search`, `limit` (max 500) | `transactionRoutes.js:9` | `Transaction.find().sort({ createdAt: -1 }).limit(max)` | Implemented (unescaped `RegExp` bug) |
| `POST` | `/api/transactions/sale` | Record 1..N sale line items with pre-validated stock check | `transactionRoutes.js:32` -> `adjustProductStock()` loop | `Product.find`, looped `Product.findById` + `save` + `Transaction.create` | Implemented (lacks DB transaction rollback) |
| `GET` | `/api/reminders` | List reminders ordered by incomplete first, dueDate asc | `reminderRoutes.js:32` | `Reminder.find().sort({ completed: 1, dueDate: 1 })` | Implemented, not runtime-tested |
| `POST` | `/api/reminders` | Create reminder with IST `+05:30` date/time parsing | `reminderRoutes.js:41` | `Reminder.create` | Implemented, not runtime-tested |
| `PATCH` | `/api/reminders/:id` | Update reminder fields | `reminderRoutes.js:60` | `Reminder.findByIdAndUpdate` | Implemented (mass-assignment `{ ...req.body }`, no `runValidators`) |
| `DELETE` | `/api/reminders/:id` | Delete reminder | `reminderRoutes.js:74` | `Reminder.findByIdAndDelete` | Implemented, not runtime-tested |
| `POST` | `/api/settings/reset-demo` | Wipes all 4 collections and inserts Kirana demo dataset | `settingsRoutes.js` -> `seedDatabase()` | `deleteMany({})` + `insertMany()` across all 4 models | Implemented, destructive, unauthenticated |
| `POST` | `/api/voice/token` | Mints single-use Gemini Live `v1alpha` ephemeral auth token | `voiceRoutes.js:417` | None | Mock/unit-tested for `503` & `429`; live Gemini call **not executed** in audit |

*(Count: 23 endpoints including `/api/health`, `/api/settings/reset-demo`, and `/api/voice/token`.)*

---

## 7. Database Architecture

- **Database Engine:** MongoDB via Mongoose `8.24.11` (`backend/src/config/db.js`). Default fallback URI is `mongodb://127.0.0.1:27017/kaamkibaat`.
- **Collections (4 Mongoose Models):**

### 7.1 `Product` (`backend/src/models/Product.js`, collection `products`)
- `name` (`String`, required, trimmed), `category` (`String`, default `'General'`), `unit` (`String`, default `'unit'`), `stock` (`Number`, required, default `0`, min `0`), `minStock` (`Number`, default `5`, min `0`), `price` (`Number`, required, default `0`, min `0`), `costPrice` (`Number`, default `0`, min `0`), `aliases` (`[String]`, lowercased, trimmed), `isOrdered` (`Boolean`, default `false`), `lastRestockedAt` (`Date`, default `null`), `timestamps: true`.
- **Virtual:** `stockStatus` (`'out_of_stock'` if `<= 0`, `'low'` if `<= minStock`, else `'healthy'`).
- **Indexes:** Only default `_id` (no unique index on `name`, no text index on `name`/`aliases`).

### 7.2 `Customer` (`backend/src/models/Customer.js`, collection `customers`)
- `name` (`String`, required, trimmed), `phone` (`String`, default `''`), `address` (`String`, default `''`), `creditBalance` (`Number`, default `0`, min `0`), `advanceBalance` (`Number`, default `0`, min `0`), `creditLimit` (`Number`, default `5000`, min `0`), `notes` (`String`, default `''`), `timestamps: true`.
- **Indexes:** Default `_id` only.

### 7.3 `Transaction` (`backend/src/models/Transaction.js`, collection `transactions`)
- `type` (`String`, enum `['sale', 'inventory_add', 'inventory_reduce', 'inventory_damage', 'credit', 'payment', 'reminder']`, required), `status` (`String`, enum `['completed', 'undone']`, default `'completed'`), `description` (`String`, required), `amount` (`Number`, default `0`), `profit` (`Number`, default `0`), `quantity` (`Number`, default `0`), `unit` (`String`, default `''`), `product` (`ObjectId` ref `'Product'`, nullable), `productName` (`String`), `customer` (`ObjectId` ref `'Customer'`, nullable), `customerName` (`String`), `batchId` (`String`, nullable), `previousState` (`Mixed`, nullable), `undoneAt` (`Date`, nullable), `timestamps: true`.
- **Indexes:** Default `_id` only (no index on `createdAt` or `customer`, despite frequent time-range and customer filters).
- **Schema Artifact:** `previousState`, `undoneAt`, `status: 'undone'`, and `reminder` enum value remain from an earlier design, though no undo feature or `reminder`-type transaction creation currently exists.

### 7.4 `Reminder` (`backend/src/models/Reminder.js`, collection `reminders`)
- `title` (`String`, required, trimmed), `dueDate` (`Date`, required), `dueTimeText` (`String`, default `'09:00 AM'`), `priority` (`String`, enum `['low', 'medium', 'high']`, default `'medium'`), `completed` (`Boolean`, default `false`), `timestamps: true`.

### 7.5 Entity Relationships & Integrity Notes
- `Transaction.product` -> `Product._id` (1-to-many optional ref, plus denormalized `productName` preserved if deleted).
- `Transaction.customer` -> `Customer._id` (1-to-many optional ref, plus denormalized `customerName`).
- `Reminder` is standalone (no foreign keys to `Product` or `Customer`).
- **Integrity Weakness:** Uniqueness on `Product.name` and `Customer.name` is checked only in application code (`findOne` case-insensitive regex) without DB unique indexes, leaving race conditions possible. Deleting a product/customer does not cascade to historical transactions (relying on denormalized names).

---

## 8. Gemini API and AI/ML Analysis

- **Integration Type:** **Gemini Live API** (real-time bidirectional WebSocket audio streaming + function calling), **NOT** standard stateless REST `generateContent`.
- **SDK & Model:** `@google/genai` (`3.6.1`) on both backend and frontend. Model locked to `models/gemini-3.8-live` on backend (`backend/src/routes/voiceRoutes.js:6,440`) and `gemini-3.8-live` on frontend (`frontend/src/context/VoiceContext.tsx:544`).
- **Call Split (Backend vs. Frontend):**
  - **Backend (`POST /api/voice/token`):** Mints single-use (`uses: 1`) `v1alpha` ephemeral auth tokens via `client.authTokens.create(...)` with `expireTime` (+30 min), `newSessionExpireTime` (+60 s), locked `liveConnectConstraints` (`responseModalities: ['AUDIO']`, `inputAudioTranscription: {}`, `outputAudioTranscription: {}`, `contextWindowCompression: { slidingWindow: {} }`, 18 `TOOL_DECLARATIONS`, and `SYSTEM_INSTRUCTION`). `thinking_config`/`thinking_level` is explicitly omitted.
  - **Frontend (`VoiceContext.tsx:537-556`):** Uses the minted ephemeral token as `apiKey` in `new GoogleGenAI({ apiKey: token, httpOptions: { apiVersion: 'v1alpha' } })` to open `ai.live.connect(...)` directly from the browser.
- **Prompts & Tool Calling:** `SYSTEM_INSTRUCTION` (`voiceRoutes.js:8-21`) instructs KaamKiBaat to reply concisely in Hindi, Hinglish, Marathi, or English, always use IST (`get_current_time`), disambiguate matching records, repeat details, and invoke tools rather than fabricating store figures. Structured function calling replaces free-text JSON parsing:
  - **9 Read Tools (execute immediately):** `get_current_time`, `get_dashboard_metrics`, `get_daily_summary`, `search_products`, `list_low_stock`, `search_customers`, `get_customer_history`, `list_reminders`, `open_page`.
  - **9 Write Tools (all `behavior: Behavior.BLOCKING`, gated by Confirmation Card):** `create_reminder`, `complete_reminder`, `delete_reminder`, `add_product`, `adjust_stock`, `record_sale`, `add_customer`, `add_udhaar`, `record_payment`.
  - Restricted operations (`reset_demo`, `delete_product`, `delete_customer`) are excluded from declarations and rejected if called (`voiceRoutes.js:47` check; `VoiceContext.tsx:387`).
- **AI Workflow Verification:**
  - *User command -> AI interpretation -> Intent/Tool call -> Client entity resolution & pre-validation (`prepareWriteAction`) -> UI Confirmation Card (60s TTL, new utterance check) -> Confirmed REST API execution (`executeConfirmedWriteAction`) -> Backend DB write & response -> Tool response / `[System: ...]` status sent back to Live session.*
  - **Important Nuance:** Pre-validation and fuzzy matching (`fuzzyMatchProducts`, `fuzzyMatchCustomers`, Levenshtein distance <= 1–2, Hindi/Marathi synonyms like *cheeni/chawal/doodh/namak/pav*) happen in `frontend/src/lib/voiceTools.ts` before creating the confirmation card, and execution calls the existing REST endpoints only after explicit UI click or verbal confirmation in a *subsequent* utterance (`isNewConfirmationUtterance`). `sendToolResponse` (`VoiceContext.tsx:404`) sends `{ status: 'confirmation_required' }` immediately so the Live model asks the user to confirm, and actual execution result is injected via `session.sendRealtimeInput({ text: '[System: Action confirmed...]' })` (`VoiceContext.tsx:190`), rather than blocking the WebSocket tool response for 60 seconds.
- **Resilience & Rate Limiting:** IP sliding-window rate limiter on `/api/voice/token` (`20 requests / 60s`, in-memory `Map`); upstream `429` mapped to HTTP `429`; `goAway` reconnect with `sessionResumption` handle (`VoiceContext.tsx:415-425, 564-581`).

---

## 9. Voice Assistant Analysis

- **Speech Recognition & Synthesis:** Handled server-side inside Google's Gemini Live audio-to-audio model (`gemini-3.8-live` with `responseModalities: ['AUDIO']`, `inputAudioTranscription`, `outputAudioTranscription`), **NOT** browser Web Speech API (`SpeechRecognition`/`speechSynthesis`).
- **Audio Capture Pipeline:**
  - `navigator.mediaDevices.getUserMedia({ audio: { channelCount: 1, sampleRate: 16000, echoCancellation: true, noiseSuppression: true, autoGainControl: true } })` (`VoiceContext.tsx:647-655`).
  - `AudioContext({ sampleRate: 16000 })` loads `frontend/public/pcm-capture-worklet.js` (`PcmCaptureProcessor`), which downsamples if hardware runs at another rate, buffers `1600`-sample frames (~100 ms), converts Float32 -> Int16 little-endian PCM, and streams base64 chunks with `mimeType: 'audio/pcm;rate=16000'`.
  - Mic starts **off** until the user taps the floating button rendered across all views via `Layout.tsx:18` -> `VoiceAssistantWidget.tsx`.
- **Audio Playback & Barge-In:** `PcmPlaybackQueue` (`frontend/src/lib/audioUtils.ts:32-107`) decodes base64 Int16 24 kHz PCM chunks onto a `24000` Hz `AudioContext`. On `serverContent.interrupted`, `playbackQueueRef.current?.clear()` stops queued audio sources cleanly.
- **Confirmation Safety Guard (`VoiceContext.tsx` & `confirmationState.ts`):**
  - 60-second TTL countdown, `executedCallIdsRef` idempotency guard, `recentSignaturesRef` (8s duplicate-signature cooldown), `toolCallCancellation` cleanup, and `isNewConfirmationUtterance` requiring the confirming utterance sequence/timestamp to occur strictly *after* card creation.
  - Note: `recentSignaturesRef` (`VoiceContext.tsx:343-348`) suppresses an identical write signature within 8 seconds (intended as double-execution protection, though it would also block a legitimate back-to-back repeat of the exact same sale/payment within 8 seconds).
- **7-Step Voice Pipeline Verification Matrix:**

| Pipeline Step | Code Support | Runtime / Audit Verification Status |
|---|---|---|
| 1. Receive spoken command (Mic + `AudioWorklet`) | Implemented (`VoiceContext.tsx`, `pcm-capture-worklet.js`) | **Implemented, not verified** in real browser mic during audit |
| 2. Convert speech to text (`inputAudioTranscription`) | Configured on Gemini Live token & client | **Implemented, not verified** in live session during audit |
| 3. Understand user intent (`gemini-3.8-live`) | Prompted + 18 `TOOL_DECLARATIONS` | **Implemented, not verified** in live session during audit |
| 4. Extract entities + fuzzy match | Implemented (`voiceTools.ts` fuzzy/synonym helpers) | **Verified in mocked unit test** (`"cheeni"` -> Sugar, `"Suresh"` disambiguation) |
| 5. Execute business operation (Confirmed REST write) | Implemented (`prepareWriteAction` -> confirmation -> `executeConfirmedWriteAction`) | **Verified in mocked unit test** (`fetch` spy); **not end-to-end DB verified** in audit |
| 6. Return result to session (`sendToolResponse` / `[System: ...]`) | Implemented (`VoiceContext.tsx:190,404`) | **Implemented, not verified** in live session during audit |
| 7. Speak response back (`PcmPlaybackQueue` 24kHz) | Implemented (`audioUtils.ts`) | **Implemented, not verified** against browser audio output in audit |

- **Language Support Assessment (Hindi, Marathi, Hinglish, English):**
  - **Code-level support:** **Yes** — System prompt specifies all four languages; `Noto Sans Devanagari` font is loaded; `classifyConfirmationUtterance` handles English (`yes/no`), Hindi/Hinglish (`haan/nahi/kar do/mat karo`), Marathi (`hoy/nako/kara/नको/नाही`), and Devanagari (`हाँ/नहीं`); `PRODUCT_SYNONYMS` includes Hindi (`cheeni, chawal, doodh, namak, tel, chai`) and Marathi (`sakhar, tandul, meeth, chaha, pav`).
  - **Tested status:** Utterance classifier and `"cheeni"` synonym lookup are **unit-tested**. Real spoken ASR/TTS accuracy across Hindi, Marathi, Hinglish, and English has **not been empirically tested** in this audit.

---

## 10. Business Logic Analysis

- **Inventory (`businessService.js:114-353`):**
  - `createProductRecord`: Checks duplicate name case-insensitively. **Bug:** `minStock: Math.max(0, Number(minStock) || 5)` (`line 142`) and `costPrice: Math.max(0, Number(costPrice) || Math.round((Number(price) || 0) * 0.85))` (`line 144`) use `||` instead of nullish checks (`??`), silently overriding an intentional `0` `minStock` to `5` and `0` `costPrice` to `85%` of selling price. Note `voiceTools.ts` actually sends `minStock: 0` when specified, which triggers this backend bug.
  - `adjustProductStock`: Prevents negative stock on `reduce`/`damage`/`sale` (`product.stock < qty`). Resets `isOrdered = false` on `add`.
  - Low-stock detection: `stock <= minStock` (both `Product.stockStatus` virtual and `businessService.js` queries).
- **Sales (`transactionRoutes.js:32-81`, `businessService.js:315-321`):**
  - Multi-line pre-validation aggregates quantities per `productId` (preventing split duplicate lines from bypassing stock limits).
  - Total & profit are computed server-side (`qty * price`; if `costPrice <= 0`, profit assumes 15% margin: `cost = price * 0.85`).
  - **Concurrency / Atomicity Defect:** Sequential `for (const item of items) await adjustProductStock(...)` without a MongoDB replica-set transaction or atomic `findOneAndUpdate({ _id, stock: { $gte: qty } })` check means concurrent requests could oversell stock, and a mid-batch write error leaves partial inventory deductions uncommitted/unrolled.
- **Customers & Udhaar / Khata (`businessService.js:355-572`):**
  - Duplicate customer name rejected (`findOne` regex). **Bug:** `creditLimit: Math.max(0, Number(creditLimit) || 5000)` (`line 374`) resets explicit `0` to `5000`.
  - Credit addition absorbs `advanceBalance` first before increasing `creditBalance`.
  - Payment reduces `creditBalance` and rolls overpayment into `advanceBalance`.
  - **Missing Business Rule:** `creditLimit` is stored and rendered in UI (`UdhaarView.tsx`, `CustomersView.tsx`) and returned by `search_customers`, but `recordCustomerCredit` (`businessService.js:470-518`) **never checks or warns against `creditLimit`**.
- **Reminders (`reminderRoutes.js:6-84`):**
  - IST `+05:30` parsing handles `YYYY-MM-DD` and `HH:MM AM/PM`. **Gap:** Updating only `dueTimeText` in `PATCH /api/reminders/:id` does not update `dueDate` (`line 63` only recalculates when `updates.dueDate !== undefined`). **Missing feature:** Zero background scheduling or browser/UI alert delivery when reminders come due.

---

## 11. Security Audit

| Severity | Finding | Location & Evidence | Impact |
|---|---|---|---|
| **Critical** | **Unauthenticated Public API + Destructive Reset Endpoint** | `backend/src/server.js`, all routes under `/api/*`, `backend/src/routes/settingsRoutes.js:7-17` | Zero authentication/authorization across the entire app. Any client reaching `/api` can read all customer phone numbers/addresses/balances, modify inventory/sales, mint Gemini Live tokens (billable quota), or wipe all 4 DB collections via `POST /api/settings/reset-demo`. |
| **High** | **NoSQL RegExp Injection / ReDoS** | `productRoutes.js:20`, `customerRoutes.js:19`, `transactionRoutes.js:16`, `businessService.js:125,363` | `new RegExp(String(search).trim(), 'i')` constructs regexes from unsanitized query/body strings. Malformed patterns throw unhandled 500 `SyntaxError`, and crafted regexes risk event-loop ReDoS. |
| **Medium** | **Unvalidated Object Spreading / Mass Assignment** | `reminderRoutes.js:62,66`, `productRoutes.js:41`, `customerRoutes.js:35` | `PATCH /api/reminders/:id` passes `{ ...req.body }` directly into `Reminder.findByIdAndUpdate` without field allowlisting or `runValidators: true`. `POST` handlers spread `...req.body`. |
| **Medium** | **Permissive Single-Origin CORS Default & Missing Deployment Origin** | `backend/src/server.js:17-19`, `backend/.env` | Restricts CORS to `FRONTEND_ORIGIN` (good for localhost), defaulting to `http://localhost:5173`, but `FRONTEND_ORIGIN` is absent in `backend/.env` and note CORS alone does not block server-to-server `curl` calls. |
| **Medium** | **In-Memory Rate Limiter Only on Token Minting** | `backend/src/routes/voiceRoutes.js:397-415` | `tokenRateLimiter` (20 req/60s per IP) resets on server restart, does not share state across instances, relies on `req.ip` without `trust proxy` configuration, and other endpoints have no rate limiting. |
| **Low** | **PII Exposure on Manual Customer Endpoint vs. Voice Filtering** | `customerRoutes.js:14-23`, `voiceTools.ts:504-512` | Voice tools properly strip `phone`, `address`, `notes`, `costPrice`, and `aliases` before returning to Gemini, while unauthenticated `GET /api/customers` still returns raw `phone`/`address`/`notes` publicly. |
| **Low / Good** | **Secret Storage & Ephemeral Token Design** | `.gitignore:3`, `backend/.env`, `voiceRoutes.js:420-467` | `GEMINI_API_KEY` is kept server-side (`backend/.env` confirmed gitignored via `git check-ignore`), single-use short-lived ephemeral tokens (`uses: 1`, `newSessionExpireTime: +60s`) avoid shipping the master API key to the browser. No hardcoded secrets found in source. Error middleware logs full `err` server-side (`server.js:36`) and returns `err.message`. |

---

## 12. Project Folder Structure

Actual workspace tree (excluding `node_modules/`, `.git/`, `frontend/dist/`):

```text
KaamKiBaat-main/
├── .gitignore
├── package.json
├── README.md
├── backend/
│   ├── .env                          (present, gitignored)
│   ├── .env.example
│   ├── package.json
│   ├── package-lock.json
│   ├── src/
│   │   ├── config/
│   │   │   ├── db.js
│   │   │   └── seed.js
│   │   ├── models/
│   │   │   ├── Customer.js
│   │   │   ├── Product.js
│   │   │   ├── Reminder.js
│   │   │   └── Transaction.js
│   │   ├── routes/
│   │   │   ├── customerRoutes.js
│   │   │   ├── dashboardRoutes.js
│   │   │   ├── productRoutes.js
│   │   │   ├── reminderRoutes.js
│   │   │   ├── settingsRoutes.js
│   │   │   ├── transactionRoutes.js
│   │   │   └── voiceRoutes.js
│   │   ├── services/
│   │   │   └── businessService.js
│   │   └── server.js
│   └── test/
│       └── voiceRoutes.test.js
└── frontend/
    ├── index.html
    ├── package.json
    ├── package-lock.json
    ├── postcss.config.js
    ├── tailwind.config.js
    ├── tsconfig.json
    ├── tsconfig.tsbuildinfo
    ├── vite.config.ts
    ├── public/
    │   ├── logo.svg
    │   └── pcm-capture-worklet.js
    ├── scripts/
    │   └── run-voice-tests.mjs
    └── src/
        ├── App.tsx
        ├── index.css
        ├── main.tsx
        ├── api/
        │   └── client.ts
        ├── components/
        │   ├── dashboard/
        │   │   ├── LowStockWidget.tsx
        │   │   ├── MetricsGrid.tsx
        │   │   ├── RecentActivityWidget.tsx
        │   │   └── TodayRemindersWidget.tsx
        │   ├── layout/
        │   │   ├── Layout.tsx
        │   │   ├── MobileNav.tsx
        │   │   ├── Navbar.tsx
        │   │   └── Sidebar.tsx
        │   └── voice/
        │       └── VoiceAssistantWidget.tsx
        ├── context/
        │   ├── BusinessContext.tsx
        │   ├── ToastContext.tsx
        │   └── VoiceContext.tsx
        ├── lib/
        │   ├── audioUtils.ts
        │   ├── confirmationState.ts
        │   ├── voiceTools.ts
        │   └── __tests__/
        │       └── voiceToolsAndConfirmation.test.ts
        ├── types/
        │   └── index.ts
        └── views/
            ├── CustomersView.tsx
            ├── DashboardView.tsx
            ├── InventoryView.tsx
            ├── RemindersView.tsx
            ├── ReportsView.tsx
            ├── SalesView.tsx
            ├── SettingsView.tsx
            └── UdhaarView.tsx
```

---

## 13. Dependencies and Versions

### Root (`package.json`)
- Scripts: `dev:backend`, `dev:frontend`, `seed`, `build`. Dependencies: none.

### Backend (`backend/package.json`)
- Scripts: `start` (`node src/server.js`), `dev` (`node --watch src/server.js`), `seed` (`node src/config/seed.js`), `test` (`node --test test/*.test.js`).
- Dependencies (declared -> installed):
  - `@google/genai`: `^3.6.1` -> `3.6.1` (AI / Gemini Live token minting)
  - `cors`: `^2.8.5` -> `2.8.6`
  - `dotenv`: `^16.4.7` -> `16.6.1`
  - `express`: `^4.21.2` -> `4.22.3`
  - `mongoose`: `^8.9.2` -> `8.24.11` (MongoDB ODM)
  - `morgan`: `^1.10.0` -> `1.12.1`

### Frontend (`frontend/package.json`)
- Scripts: `dev` (`vite`), `build` (`tsc --noEmit && vite build`), `preview` (`vite preview`), `test` (`node scripts/run-voice-tests.mjs`).
- Dependencies (declared -> installed):
  - `@google/genai`: `^3.6.1` -> `3.6.1` (Browser Gemini Live WebSocket client)
  - `lucide-react`: `^0.468.0` -> `0.468.0`
  - `react`: `^18.3.1` -> `18.3.1`
  - `react-dom`: `^18.3.1` -> `18.3.1`
  - `react-router-dom`: `^7.1.1` -> `7.18.7`
- DevDependencies (declared -> installed):
  - `@types/react`: `^18.3.0` -> `18.3.32`
  - `@types/react-dom`: `^18.3.0` -> `18.3.7`
  - `@vitejs/plugin-react`: `^4.3.4` -> `4.7.0`
  - `autoprefixer`: `^10.4.20` -> `10.7.1`
  - `postcss`: `^8.4.49` -> `8.5.34`
  - `tailwindcss`: `^3.4.17` -> `3.4.19`
  - `typescript`: `^5.6.3` -> `5.9.3`

### Dependency Observations
- **Duplicated Dependency Across Packages:** `@google/genai` is installed in both `backend` and `frontend` by design (backend mints `v1alpha` auth tokens; frontend opens WebSocket `ai.live.connect`), though this contributes to the large **739.69 kB** frontend JS bundle.
- **No Unused/Conflicting Package Errors Found:** All declared dependencies are actively imported cleanly across `frontend/src` and `backend/src`. Note `backend/package.json` uses Node `^8.x`/`^4.x` (no Express 5 breaking change), and Vite resolved to `7.3.8` (`@vitejs/plugin-react` `^4.3.4` resolved to `4.7.0`).

---

## 14. Build and Runtime Test Results

Safe, non-destructive verification commands executed during this audit:

| Check | Exact Command | Result | Scope & Limitations |
|---|---|---|---|
| **TypeScript Typecheck** | `.\frontend\node_modules\.bin\tsc.cmd -p frontend\tsconfig.json --noEmit` | **PASS** (Exit `0`, 0 errors) | Verifies static types across `frontend/src` (`tsc 5.9.3`). |
| **Frontend Production Build** | `Push-Location frontend; .\node_modules\.bin\vite.cmd build --outDir <scratch>` | **PASS** (Exit `0`, built in `4.93s`, 1621 modules) | Outputs `index.html` (0.97 kB), CSS (21.12 kB), JS (`739.69 kB` chunk > 500 kB warning). *Note:* running Vite from repo root instead of `frontend/` misses Tailwind config (`4.95 kB` CSS warning); `npm run build` runs from `frontend/`. |
| **Frontend Voice Unit Tests** | `npm.cmd --prefix frontend test` | **PASS** (8/8 tests, 0 failures, `829.6 ms`) | Uses **mocked `globalThis.fetch`**, NOT live backend or live Gemini Live WebSocket. Covers: `BLOCKING` write declarations, `"cheeni"` synonym lookup, PII stripping, `"Suresh"` disambiguation, stock/amount/duplicate/date validations, 60s expiry + `callId` dedup + new-utterance rule, REST payload wiring, and IST time utility. |
| **Backend Tests** | `npm.cmd --prefix backend test` | **PASS** (2/2 tests, 0 failures, `1404.9 ms`) | Tests `POST /api/voice/token` with empty `GEMINI_API_KEY` (`503` x20 -> `429` on 21st) and static source regex assertions on `voiceRoutes.js`. Does **NOT** call live Google AuthToken API or connect to MongoDB. |
| **Backend JS Syntax Check** | `node --check` on all 15 files in `backend/src/**/*.js` | **PASS** (0 errors) | Confirms valid syntax on Node `v26.14.0`. |
| **Backend Module Load Check** | `node -e "require(...)"` for all models, services, and routes | **PASS** (12/12 loaded cleanly) | Confirms zero missing CommonJS imports. |
| **Live DB / Server / Browser Mic E2E** | Port check (`27017, 5000, 5173`) + environment inspection | **NOT TESTED / NOT RUNNING** | Neither MongoDB (`27017`), Express (`5000`), nor Vite (`5173`) was running during audit inspection. Live Gemini token minting and audio tests were withheld per Rule 10 (no paid API calls). |

---

## 15. Feature-by-Feature Implementation Status & Project Status Matrix

*(Using exact required statuses: `Working and verified`, `Implemented, not verified`, `Partially implemented`, `Planned`, `Missing`, `Broken`.)*

| Module | Status | Evidence | Tested? | Remaining Work |
|---|---|---|---|---|
| **Dashboard & Metrics** | Implemented, not verified | `DashboardView.tsx`, `MetricsGrid.tsx`, `businessService.js:14-49` | Static build only | Run live verification with MongoDB; wrap reminder toggle errors in `try/catch`. |
| **Inventory Management** | Implemented, not verified | `InventoryView.tsx`, `productRoutes.js`, `businessService.js:114-353` | Static build + mocked voice tests | Add UI edit/delete controls; fix falsy `0` handling on `minStock`/`costPrice`. |
| **Sales & Multi-Line Billing** | Partially implemented | `SalesView.tsx`, `transactionRoutes.js:32-81` | Static build + mocked voice stock check | Wrap multi-item sale deductions in MongoDB ACID transaction/atomic `$inc`; add optional customer/credit link and UI undo if desired. |
| **Udhaar / Khata Ledger** | Partially implemented | `UdhaarView.tsx`, `customerRoutes.js:76-105`, `businessService.js:470-572` | Static build + mocked voice credit test | Enforce or warn on `creditLimit` breach; add credit/payment reversal option. |
| **Customer Directory** | Partially implemented | `CustomersView.tsx`, `customerRoutes.js` | Static build + mocked voice search/history | Render `notes` input in Add form; add edit/delete customer UI; fix falsy `0` `creditLimit`. |
| **Reminders System** | Partially implemented | `RemindersView.tsx`, `reminderRoutes.js`, `voiceTools.ts` | Static build + IST date unit test | Add active due-time alert/notification trigger; fix `PATCH` mass assignment & time-only edits. |
| **Daily Reports ("Aaj Ka Hisaab")** | Implemented, not verified | `ReportsView.tsx`, `businessService.js:51-112` | Static build only | Add `try/catch` for clipboard API; add date-range filtering/export beyond today. |
| **Gemini Live Voice Backend (`POST /api/voice/token`)** | Partially implemented (local token tests pass; live Gemini minting not run in audit) | `backend/src/routes/voiceRoutes.js` | Mocked `503`/`429` + static assertions pass | Live verification against `v1alpha` `models/gemini-3.8-live`; add `FRONTEND_ORIGIN` production config & persistent rate limiting/auth. |
| **Voice Assistant UI & Safety Gate** | Implemented, not verified | `VoiceContext.tsx`, `VoiceAssistantWidget.tsx`, `voiceTools.ts`, `confirmationState.ts`, `pcm-capture-worklet.js` | Unit-tested (8/8 mocked `fetch`); no real mic/WS E2E | Test real mic AudioWorklet streaming, Hindi/Marathi/Hinglish/English accuracy, and confirmation flows in browser. |
| **Authentication & Authorization** | Missing | `server.js` (no auth middleware or user model) | Not applicable | Add authentication (JWT/session/store login) before any non-local deployment. |
| **Transaction Undo System** | Broken / Incomplete Removal | `Transaction.js:18-21,32-34`, `SalesView.tsx:151`, `RecentActivityWidget.tsx:29` | Code inspection only | Remove dead `undone`/`previousState` fields or implement `/api/transactions/:id/undo`. |
| **Netlify / Production Deployment Config** | Missing | Workspace root (`netlify.toml` and `_redirects` absent; `client.ts` hardcodes `/api`) | `Test-Path` false | Add backend hosting URL env support (`VITE_API_BASE_URL`), `netlify.toml` / SPA fallback, and `FRONTEND_ORIGIN`. |

---

## 16. Hackathon Demonstration Readiness

### Assessment Summary
For a **24-hour hackathon live demo** run on the presenter's laptop (`localhost` with MongoDB and a funded `GEMINI_API_KEY`), the core architecture is strong and visually complete, **but live audio/DB readiness is unverified in this audit session** and depends heavily on external connectivity.

### Demonstration Risk & Readiness Breakdown
1. **Manual Flows (Dashboard, Inventory, Sales, Udhaar, Reports):** Ready **only if** local MongoDB (`127.0.0.1:27017`) is started and `npm run seed` succeeds beforehand. Right now port `27017` is closed, meaning `backend` will fail on boot (`Failed to connect to MongoDB`) until MongoDB is started.
2. **Voice Demo Flows (`gemini-3.8-live`):** High external dependency risk:
   - Requires stable low-latency internet, a valid `GEMINI_API_KEY` with quota for `v1alpha` `models/gemini-3.8-live`, and microphone permission in a Chromium/modern desktop browser (`AudioWorkletNode` + `16kHz` capture).
   - Ambient hackathon-hall noise can distort Live ASR or cause unintended voice triggers (`VoiceContext.tsx` has a solid Mitigation: `isNewConfirmationUtterance` + clickable **Confirm** button on the amber confirmation card + explicit **Stop** button).
   - **Important Quota Risk:** Note that if `gemini-3.8-live` is deprecated, rate-limited (`429`), or Wi-Fi drops, voice fails with an error toast, while **all 8 pages remain 100% usable manually** as a fallback.
3. **Demo Blocker / Pitfall to Avoid:** Clicking **"Reset Demo Data"** in `/settings` triggers an immediate, unconfirmed wipe & re-seed (`POST /api/settings/reset-demo`). Presenters should avoid accidental clicks mid-demo.

---

## 17. Critical Bugs and Missing Features

1. **No Authentication / Authorization (`server.js`, `settingsRoutes.js`):** Public access to all store KPIs, customer PII, and destructive demo reset.
2. **Unescaped `RegExp` on Search & Duplicate Checks (`productRoutes.js:20`, `customerRoutes.js:19`, `transactionRoutes.js:16`, `businessService.js:125,363`):** Passing `[` or regex metacharacters triggers HTTP 500 or ReDoS.
3. **Mass Assignment & Unvalidated `PATCH` (`reminderRoutes.js:62-66`):** `{ ...req.body }` forwarded directly to `findByIdAndUpdate` without allowlist or `runValidators: true`.
4. **Falsy `0` Overwrite Bug (`businessService.js:142,144,374`):** Explicit `0` for `minStock`, `costPrice`, or `creditLimit` is silently overwritten to `5`, `0.85 * price`, or `5000` due to JavaScript `||` checks.
5. **Non-Atomic Multi-Item Sales (`transactionRoutes.js:69-78`):** Sequential mutations without MongoDB transaction/rollback risk partial stock corruption on concurrent requests or mid-loop failures.
6. **`creditLimit` Never Enforced (`businessService.js:470-518`):** *Udhaar* can grow past a customer's configured limit with no block or warning.
7. **Half-Removed Undo Functionality (`Transaction.js`, `SalesView.tsx`, `RecentActivityWidget.tsx`):** UI renders `undone` styling and DB stores `previousState`, but no undo API or button exists.
8. **Missing Reminder Trigger / Notification Engine (`RemindersView.tsx`):** Reminders never alert the user when due time arrives.
9. **Mobile Nav & Form Gaps (`MobileNav.tsx`, `CustomersView.tsx`, `InventoryView.tsx`, `ReportsView.tsx`, `TodayRemindersWidget.tsx`):** 4 pages missing on mobile bottom nav; `notes` missing from Customer Add JSX; Edit/Delete UI missing for Products/Customers; missing `try/catch` in `TodayRemindersWidget` and clipboard copy.

---

## 18. Recommended Improvements

*(Advisory recommendations only — no changes made during this audit.)*

1. **Security Hardening:** Escape user input before building `RegExp`, add field allowlists + Zod/Joi validation + `{ runValidators: true }` on routes, map Mongoose `CastError`/`ValidationError` to HTTP `400`, add confirmation before `reset-demo`, and introduce authentication + `helmet` before non-local hosting.
2. **Database Atomicity & Constraints:** Use conditional `$inc` (`stock: { $gte: qty }`) inside a MongoDB ClientSession for multi-item sales; replace `||` defaults with nullish checks (`??`); add indexes (`Transaction.createdAt`, `Transaction.customer`, unique normalized product/customer keys).
3. **Production Deployment Readiness:** Parameterize `API_BASE` (`import.meta.env.VITE_API_BASE_URL || '/api'`), configure `FRONTEND_ORIGIN` on backend, add SPA rewrite rules (`netlify.toml` / `_redirects`) if deploying frontend to static/edge hosting, and code-split `@google/genai` to eliminate the `739.69 kB` Vite chunk warning.
4. **UI & Functional Polish:** Add missing `MobileNav` access (drawer/More tab), expose Edit/Delete modals for Products/Customers, support Customer-linked Credit Sales directly in `SalesView`, enforce/warn on `creditLimit`, and implement browser notifications or clean due-status badges for Reminders.

---

## 19. Final Technical Assessment

**KaamKiBaat** is a cleanly architected **early-to-mid stage MVP / hackathon prototype** with an unusually well-engineered safety layer around its **Gemini Live API** voice workflow (ephemeral tokens, `AudioWorklet` 16 kHz capture, 24 kHz interruption-safe playback, `Behavior.BLOCKING` write declarations, IST timezone tooling, and 60-second UI/verbal confirmation gating). TypeScript and Vite production builds pass cleanly, and unit tests thoroughly validate tool logic under mocked HTTP calls.

To transition from a **local hackathon demo** to a **production-ready multi-user SaaS**, the highest-priority blockers are: (1) adding user/tenant authentication and authorization, (2) fixing input validation/regex injection/mass assignment and transactional stock atomicity, (3) adding live E2E test coverage against a real MongoDB + browser + Gemini Live session, and (4) configuring environment-agnostic deployment (`VITE_API_BASE_URL`, `FRONTEND_ORIGIN`, SPA fallback).

---

## FACT CHECK FOR KAAMKIBAAT HACKATHON ABSTRACT

Every claim evaluated strictly against verified source files inspected in this session:

| # | Statement | Verdict | Evidence & Exact File References |
|---|---|---|---|
| 1 | **KaamKiBaat is a voice-first business management assistant.** | **PARTIALLY VERIFIED** | Voice is deeply integrated globally (`Layout.tsx:18`, `VoiceAssistantWidget.tsx`, `VoiceContext.tsx`, `voiceRoutes.js`), **however** the mic explicitly starts OFF (`status` = `'idle'`) and every feature also functions as a manual dashboard app (`8` CRUD views). |
| 2 | **It supports inventory management.** | **VERIFIED** | Product catalog, search/filters, create product, `+5`/`-1`/`Damaged`/`Mark Ordered`, low-stock threshold (`InventoryView.tsx`, `productRoutes.js`, `businessService.js:114-353`, `voiceTools.ts`). (Note: UI lacks edit/delete buttons even though backend has `PATCH`/`DELETE`.) |
| 3 | **It supports sales recording.** | **VERIFIED** | Multi-line manual billing and voice `record_sale` deduct product stock, compute total/profit, and log `Transaction` (`SalesView.tsx`, `transactionRoutes.js:32-81`, `voiceTools.ts:1127-1217`). |
| 4 | **It supports customer management.** | **VERIFIED** | Directory, search, create customer, credit limits, and per-customer transaction history modal (`CustomersView.tsx`, `customerRoutes.js`, `businessService.js:355-468`, `voiceTools.ts:1219-1257`). |
| 5 | **It supports Udhaar / credit tracking.** | **VERIFIED** | Separate *udhaar* khata ledger tracking `creditBalance`, `advanceBalance`, and `creditLimit` (`UdhaarView.tsx`, `Customer.js`, `businessService.js:470-518`, `voiceTools.ts:1259-1300`). |
| 6 | **It supports payment recording.** | **VERIFIED** | Customer payments reduce `creditBalance` and carry excess over into `advanceBalance` (`UdhaarView.tsx`, `customerRoutes.js:91-104`, `businessService.js:520-572`, `voiceTools.ts:1302-1332`). |
| 7 | **It integrates Google Gemini API.** | **VERIFIED** | Uses `@google/genai` `3.6.1` with **Gemini Live API** (`models/gemini-3.8-live`, `v1alpha` ephemeral auth tokens in `voiceRoutes.js:6,426-467`, and `ai.live.connect` in `VoiceContext.tsx:538-556`). |
| 8 | **It uses natural-language processing.** | **PARTIALLY VERIFIED** | Relies primarily on multimodal Gemini Live LLM comprehension + structured function calling (`voiceRoutes.js:23-394`) alongside lightweight client-side Levenshtein/synonym fuzzy matching (`voiceTools.ts:437-582`) and regex confirmation classification (`voiceTools.ts:655-680`), rather than custom trained NLP models. |
| 9 | **It supports voice input.** | **VERIFIED** (Code-level; live mic unverified in audit) | Browser `getUserMedia` + `AudioWorklet` (`pcm-capture-worklet.js`, `VoiceContext.tsx:647-695`) streams 16 kHz PCM audio into Gemini Live. |
| 10 | **It supports spoken AI responses.** | **VERIFIED** (Code-level; live audio unverified in audit) | Gemini Live `responseModalities: ['AUDIO']` outputs 24 kHz PCM queued through `PcmPlaybackQueue` (`audioUtils.ts:32-107`, `VoiceContext.tsx:511-514`). |
| 11 | **It supports Hindi, Marathi, Hinglish and English.** | **PARTIALLY VERIFIED** | System instruction (`voiceRoutes.js:10`), Devanagari font (`index.html:10`), Hindi/Marathi product synonyms (`voiceTools.ts:437-456`), and multilingual confirmation regex (`voiceTools.ts:663-674`, unit-tested) are implemented, **but** live multilingual ASR/TTS across all 4 languages was not tested in this audit. |
| 12 | **It uses React.** | **VERIFIED** | `react` & `react-dom` `18.3.1` with TypeScript (`frontend/package.json`, `frontend/src/App.tsx`). |
| 13 | **It uses Node.js and Express.** | **VERIFIED** | Node.js CommonJS + Express `4.22.3` (`backend/package.json`, `backend/src/server.js`). |
| 14 | **It uses MongoDB.** | **VERIFIED** | `mongoose` `8.24.11` models (`Product`, `Customer`, `Transaction`, `Reminder`) and `connectDB()` (`backend/src/config/db.js`). (MongoDB daemon was offline during audit.) |
| 15 | **It has backend validation.** | **PARTIALLY VERIFIED** | Basic `if` guards, aggregated stock pre-checks (`transactionRoutes.js:39-65`), missing-key/rate-limit checks (`voiceRoutes.js:420,401`), and Mongoose min/enum schemas exist, **but** `PATCH /api/reminders/:id` allows unvalidated mass assignment (`reminderRoutes.js:62`), regex search lacks escaping, `creditLimit` is unchecked, and Mongoose validation errors return HTTP 500. |
| 16 | **It has error handling.** | **VERIFIED** | Express 4-argument error middleware (`server.js:35-41`), token endpoint HTTP status mapping (`voiceRoutes.js:468-479`), `ApiError` (`client.ts:12-19`), and UI error toasts — with minor gaps (`TodayRemindersWidget.tsx` & clipboard copy lack `try/catch`). |
| 17 | **It has a working end-to-end AI-to-business-operation workflow.** | **PARTIALLY VERIFIED** | Complete code pipeline exists (Gemini Live tool calls -> `prepareWriteAction` -> 60s Confirmation Card -> confirmed REST API write -> DB service -> UI refresh -> session feedback) and passes mocked-`fetch` unit tests (`voiceToolsAndConfirmation.test.ts`), **but** end-to-end execution with live Gemini Live audio + live MongoDB was not verified during this audit. |

### Corrected Technical Abstract (161 Words)

KaamKiBaat is a full-stack business management web prototype built for Indian *kirana* stores and small retailers, combining a manual dashboard with a confirmation-gated **Gemini Live API** voice assistant. Built with **React 18**, **TypeScript**, **Tailwind CSS**, **Node.js**, **Express**, and **MongoDB (Mongoose)**, the application manages real-time inventory, multi-line product sales, customer profiles, *udhaar* credit and payment ledgers (with automatic advance-balance tracking), low-stock alerts, store reminders in Indian Standard Time (IST), and WhatsApp-shareable daily summaries (*"Aaj Ka Hisaab"*). On activation, the voice module mints single-use backend ephemeral tokens (`POST /api/voice/token`) and streams bidirectional 16 kHz/24 kHz PCM audio via `AudioWorklet` directly to Google's `models/gemini-3.8-live` model using `@google/genai`, supporting 18 function declarations across Hindi, Hinglish, Marathi, and English prompts. To prevent accidental mutations, all nine write operations are marked `Behavior.BLOCKING`, pre-validated against live store data, and gated by an interactive 60-second UI and spoken confirmation workflow. TypeScript checks, Vite builds, and mocked unit tests pass; live database, authentication, and multi-user hardening remain for production readiness.
