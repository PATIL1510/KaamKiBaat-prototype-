# KaamKiBaat (काम की बात)
### Voice-First AI Business Companion for India's Small Businesses
> **"Your Business. Your Voice. | Manage your business by simply speaking."**

[![Node.js](https://img.shields.io/badge/Node.js-v20+-green.svg)](https://nodejs.org/)
[![React](https://img.shields.io/badge/React-v18-blue.svg)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-v5-blue.svg)](https://www.typescriptlang.org/)
[![MongoDB](https://img.shields.io/badge/MongoDB-Live%20Mongoose-brightgreen.svg)](https://www.mongodb.com/)
[![TailwindCSS](https://img.shields.io/badge/TailwindCSS-v3.4-38B2AC.svg)](https://tailwindcss.com/)

---

## 1. Project Overview & Vision

**KaamKiBaat** is an end-to-end, production-ready, voice-first web application designed specifically for India's kirana store owners, street vendors, local retailers, and home entrepreneurs. 

Instead of forcing busy shopkeepers to navigate complicated ERP screens or write in manual bahi-khatas while attending to customers, **KaamKiBaat allows them to simply speak naturally in Hindi, Marathi, Hinglish, or English**.

### Core Voice Interaction Flow
$$\text{User Speaks} \longrightarrow \text{Multilingual NLP} \longrightarrow \text{Compound Intent Extraction} \longrightarrow \text{Atomic Business Update} \longrightarrow \text{Voice \& Visual Confirmation}$$

---

## 2. Key Capabilities & Features

### 🎙️ 1. Advanced Multilingual & Compound Voice NLP
- **Multi-Action Compound Sentences**: Can parse complex sentences with multiple clauses joined by *aur*, *and*, *aani*, or commas.
  - *Example:* `"10 kilo sugar aayi, 2 kilo bik gayi aur Ramesh ne 500 rupaye udhaar liye."`
  - Instantly executes:
    1. **ADD_INVENTORY**: 10 kg Sugar (Stock increases from 25 to 35 kg)
    2. **RECORD_SALE**: 2 kg Sugar sold (Stock updates to 33 kg, ₹88 sale logged)
    3. **RECORD_CREDIT**: ₹500 credit added to Ramesh Patil (Balance updates to ₹1,700)
- **Code-Switching Support**: Seamlessly understands Hinglish, Hindi, Marathi, and Indian English.
- **Context Inheritance**: In compound sentences (e.g. *"10 kilo sugar aayi, 2 kilo bik gayi"*), subsequent clauses inherit the product context automatically.

### 📦 2. Real-time Inventory Management
- Live product catalog with automated stock status tracking (**Healthy**, **Low Stock**, **Critical/Out of Stock**).
- Minimum stock threshold alerts (e.g., Amul Milk and Sliced Bread alert triggers).
- Quick stock adjustments (+ Stock Delivery, - Reduction, Damaged goods logging).

### 🛒 3. Sales & Billing
- Fast sales recording via voice (*"5 packet Maggi bik gaye"*) or manual line-item entry.
- Automatic inventory decrement with stock validation (prevents selling more than available stock).
- Revenue tracking with clear separation between sales volume and true profit.

### 💳 4. Udhaar / Customer Credit (Khata)
- Digital ledger for customer credit balances and payments.
- Automatic detection of highest outstanding balances (*"Kiska udhaar sabse zyada hai?"*).
- Advance payment tracking if customer pays more than outstanding due.

### 👥 5. Customer Directory
- Customer profiles, phone numbers, credit limits, and individual transaction history.
- Smart disambiguation when multiple customers have similar names.

### ⏰ 6. Natural Language Reminders
- Speak tasks naturally: *"Kal subah milk order karna yaad dilana"* or *"Shaam 6 baje supplier ko payment karna"*.
- Intelligent extraction of target dates, times, and priority levels.

### 📊 7. Daily Business Summary ("Aaj Ka Hisaab")
- Spoken and visual business hisaab: *"Aaj ka hisaab batao"*.
- Generates today's total sales, number of transactions, credit given, cash collected, and low stock watchlist.
- One-click WhatsApp sharing for daily ledger reports.

### ↩️ 8. Voice Undo & Correction Engine
- Reversible transaction history: *"Undo last action"* or *"Pichla action wapas lo"*.
- Never deletes audit trail silently; cleanly transitions transaction state to `undone` while adjusting balances back.

---

## 3. Technology Stack & Architecture

| Layer | Technologies Used |
|---|---|
| **Frontend** | React 18, TypeScript, Vite, Tailwind CSS, Lucide React, React Router 7 |
| **Backend** | Node.js, Express.js, REST APIs, Morgan Logging, CORS |
| **Database** | MongoDB with Mongoose ODM (Tested on live local MongoDB service) |
| **Speech & Audio** | Web Speech API (`SpeechRecognition` & `SpeechSynthesis`), Audio Level Visualizer |
| **NLP Engine** | Modular multilingual rule/tokenization engine + Context Memory + Compound Sentence Splitter |

---

## 4. Design System & Branding

- **Brand Name**: KaamKiBaat (काम की बात)
- **Tagline**: *"Your Business. Your Voice."*
- **Color Palette**:
  - **Primary**: Deep Indigo Blue (`#2847D9`)
  - **Primary Dark**: `#1835B5`
  - **Accent**: Warm Amber/Orange (`#F59E0B`)
  - **Success / Revenue**: Emerald Green (`#16A34A`)
  - **Error / Alerts**: Crimson Red (`#DC2626`)
  - **Background**: Warm Off-White (`#F8F9FC`)
  - **Surface**: Pure White (`#FFFFFF`)

---

## 5. Quick Start & Setup Instructions

### Prerequisites
- Node.js (v18 or higher)
- npm (v9 or higher)
- MongoDB running locally on `mongodb://127.0.0.1:27017` (or MongoDB Atlas)

### 1. Clone & Enter Directory
```bash
cd d:\KaamKiBaat
```

### 2. Backend Setup
```bash
cd backend
npm install
# Seed the initial realistic Kirana store data (Maggi, Sugar, Rice, Milk, Ramesh, etc.)
node src/config/seed.js
# Start the backend API server
npm run dev
```
*Backend runs on `http://localhost:5000` (API base: `http://localhost:5000/api`).*

### 3. Frontend Setup
In a separate terminal:
```bash
cd frontend
npm install
npm run dev
```
*Frontend runs on `http://localhost:5173`.*

---

## 6. Official Hackathon Demonstration Script

The application is pre-loaded with realistic demo data and includes 10 clickable **"Try saying..."** demo chips so judges can test voice workflows with one click or real microphone input.

| Step | User Action / Speech Command | What Happens Under the Hood |
|---|---|---|
| **1** | Open Dashboard | Displays Today's Sales, Transactions count, Pending Udhaar (₹2,350), Low-stock alerts (Milk, Bread), and Recent Activity. |
| **2** | Speak or Click: `"10 kilo sugar aayi, 2 kilo bik gayi aur Ramesh ne 500 rupaye udhaar liye."` | **Compound sentence with 3 actions.** The NLP parser breaks this down, adds 10 kg sugar, sells 2 kg sugar, and debits ₹500 to Ramesh. |
| **3** | Visual & Audio Response | AI confirms: *"Done! 10 kg Sugar stock mein add ki, 2 kg sale record ki, Ramesh Patil ka ₹500 udhaar update kiya."* Confetti fires and all dashboard metrics update live. |
| **4** | Speak or Click: `"Aaj ka hisaab batao."` | Generates dynamic daily business report with total sales, transactions, credit issued, payments received, and low stock items. |
| **5** | Speak or Click: `"Kaunse products ka stock kam hai?"` | Returns products below minimum stock: *"Amul Taaza Milk, Sliced Bread ka stock low hai. Total 2 items restock karne honge."* |
| **6** | Speak or Click: `"Kal subah milk order karna yaad dilana."` | Creates a scheduled reminder for Tomorrow at 08:00 AM. |
| **7** | Speak or Click: `"Undo last action."` | Reverses the last transaction safely, restoring previous stock or customer credit balance. |

---

## 7. REST API Endpoints

- `GET /api/dashboard/metrics` - Real-time metrics, low-stock items, recent activity, pending reminders
- `GET /api/dashboard/daily-summary` - Comprehensive hisaab report & spoken text
- `POST /api/voice/process` - Natural language speech transcript processor (single & compound actions)
- `POST /api/voice/undo` - Voice-triggered undo operation
- `POST /api/voice/confirm` - Disambiguation resolution (e.g., selecting between 2 customers)
- `GET /api/products` - Product inventory list with search, category & stock filters
- `POST /api/products/:id/adjust` - Add/reduce stock or mark as ordered
- `GET /api/customers` - Customer directory with outstanding credit balances
- `POST /api/customers/:id/credit` - Add credit/udhaar
- `POST /api/customers/:id/payment` - Record payment received
- `GET /api/transactions` - Complete audit trail of business transactions
- `GET /api/reminders` - Business reminders & task manager
- `POST /api/settings/reset-demo` - Instantly restores clean demo dataset

---

## 8. License

Designed and built for India's retail backbone. Open source for hackathon demonstration.
