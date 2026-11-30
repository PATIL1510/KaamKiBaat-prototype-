import {
  Customer,
  DailySummary,
  DashboardMetrics,
  Product,
  Reminder,
  Transaction,
} from '../types';

const API_BASE = '/api';

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(options?.headers || {}),
    },
    ...options,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new ApiError(data.error || `Request failed (${res.status})`, res.status);
  }
  return data as T;
}

export const api = {
  // Dashboard
  getDashboardMetrics: () => request<DashboardMetrics>('/dashboard/metrics'),
  getDailySummary: () => request<DailySummary>('/dashboard/daily-summary'),

  // Products
  getProducts: (params?: { search?: string; category?: string; stockStatus?: string }) => {
    const qs = new URLSearchParams();
    if (params?.search) qs.set('search', params.search);
    if (params?.category && params.category !== 'all') qs.set('category', params.category);
    if (params?.stockStatus && params.stockStatus !== 'all') qs.set('stockStatus', params.stockStatus);
    const query = qs.toString();
    return request<Product[]>(`/products${query ? `?${query}` : ''}`);
  },
  createProduct: (payload: Partial<Product>) =>
    request<Product>('/products', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  adjustProduct: (
    id: string,
    payload: { type: 'add' | 'reduce' | 'damage' | 'mark_ordered'; quantity?: number; note?: string }
  ) =>
    request<{ product: Product; transaction: Transaction | null; message: string }>(
      `/products/${id}/adjust`,
      {
        method: 'POST',
        body: JSON.stringify(payload),
      }
    ),

  // Customers
  getCustomers: (search?: string) => {
    const query = search ? `?search=${encodeURIComponent(search)}` : '';
    return request<Customer[]>(`/customers${query}`);
  },
  createCustomer: (payload: Partial<Customer>) =>
    request<Customer>('/customers', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  getCustomerTransactions: (id: string) =>
    request<Transaction[]>(`/customers/${id}/transactions`),
  addCustomerCredit: (id: string, amount: number, description?: string) =>
    request<{ customer: Customer; transaction: Transaction; message: string }>(
      `/customers/${id}/credit`,
      {
        method: 'POST',
        body: JSON.stringify({ amount, description }),
      }
    ),
  recordCustomerPayment: (id: string, amount: number, description?: string) =>
    request<{ customer: Customer; transaction: Transaction; message: string }>(
      `/customers/${id}/payment`,
      {
        method: 'POST',
        body: JSON.stringify({ amount, description }),
      }
    ),

  // Transactions & Manual Sales
  getTransactions: (params?: { type?: string; status?: string; search?: string; limit?: number }) => {
    const qs = new URLSearchParams();
    if (params?.type && params.type !== 'all') qs.set('type', params.type);
    if (params?.status && params.status !== 'all') qs.set('status', params.status);
    if (params?.search) qs.set('search', params.search);
    if (params?.limit) qs.set('limit', String(params.limit));
    const query = qs.toString();
    return request<Transaction[]>(`/transactions${query ? `?${query}` : ''}`);
  },
  recordManualSale: (items: Array<{ productId: string; quantity: number; note?: string }>) =>
    request<{ success: boolean; transactions: Transaction[] }>('/transactions/sale', {
      method: 'POST',
      body: JSON.stringify({ items }),
    }),

  // Reminders
  getReminders: () => request<Reminder[]>('/reminders'),
  createReminder: (payload: {
    title: string;
    dueDate?: string;
    dueTimeText?: string;
    priority?: 'low' | 'medium' | 'high';
  }) =>
    request<Reminder>('/reminders', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  updateReminder: (id: string, payload: Partial<Reminder>) =>
    request<Reminder>(`/reminders/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  deleteReminder: (id: string) =>
    request<{ success: boolean }>(`/reminders/${id}`, { method: 'DELETE' }),

  // Settings
  resetDemoData: () =>
    request<{ success: boolean; message: string }>('/settings/reset-demo', {
      method: 'POST',
    }),

  // Voice Live API
  getVoiceToken: () =>
    request<{ token: string; model: string; expiresAt: string }>('/voice/token', {
      method: 'POST',
    }),
};
