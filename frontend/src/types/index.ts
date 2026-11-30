export type StockStatus = 'healthy' | 'low' | 'out_of_stock';

export interface Product {
  _id: string;
  name: string;
  category: string;
  unit: string;
  stock: number;
  minStock: number;
  price: number;
  costPrice: number;
  aliases: string[];
  isOrdered: boolean;
  lastRestockedAt: string | null;
  stockStatus: StockStatus;
  createdAt: string;
  updatedAt: string;
}

export interface Customer {
  _id: string;
  name: string;
  phone: string;
  address: string;
  creditBalance: number;
  advanceBalance: number;
  creditLimit: number;
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export type TransactionType =
  | 'sale'
  | 'inventory_add'
  | 'inventory_reduce'
  | 'inventory_damage'
  | 'credit'
  | 'payment'
  | 'reminder';

export interface Transaction {
  _id: string;
  type: TransactionType;
  status: 'completed' | 'undone';
  description: string;
  amount: number;
  profit: number;
  quantity: number;
  unit: string;
  product?: string | null;
  productName?: string;
  customer?: string | null;
  customerName?: string;
  batchId?: string | null;
  createdAt: string;
  undoneAt?: string | null;
}

export interface Reminder {
  _id: string;
  title: string;
  dueDate: string;
  dueTimeText: string;
  priority: 'low' | 'medium' | 'high';
  completed: boolean;
  createdAt: string;
}

export interface DashboardMetrics {
  todaySales: number;
  todayProfit: number;
  todayTransactionsCount: number;
  pendingUdhaar: number;
  totalAdvance: number;
  lowStockCount: number;
  lowStockItems: Product[];
  recentActivity: Transaction[];
  pendingReminders: Reminder[];
}

export interface DailySummary {
  date: string;
  totalSales: number;
  totalProfit: number;
  transactionsCount: number;
  creditGiven: number;
  cashCollected: number;
  inventoryAddedCount: number;
  pendingUdhaar: number;
  lowStockItems: Product[];
  whatsappText: string;
}
