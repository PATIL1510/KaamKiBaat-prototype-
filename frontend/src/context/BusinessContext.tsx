import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api } from '../api/client';
import { Customer, DashboardMetrics, Product, Reminder, Transaction } from '../types';

interface BusinessContextValue {
  metrics: DashboardMetrics | null;
  products: Product[];
  customers: Customer[];
  transactions: Transaction[];
  reminders: Reminder[];
  loading: boolean;
  error: string | null;
  refreshAll: () => Promise<void>;
}

const BusinessContext = createContext<BusinessContextValue | undefined>(undefined);

export const BusinessProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [metrics, setMetrics] = useState<DashboardMetrics | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [reminders, setReminders] = useState<Reminder[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const refreshAll = useCallback(async () => {
    try {
      setError(null);
      const [m, p, c, t, r] = await Promise.all([
        api.getDashboardMetrics(),
        api.getProducts(),
        api.getCustomers(),
        api.getTransactions({ limit: 100 }),
        api.getReminders(),
      ]);
      setMetrics(m);
      setProducts(p);
      setCustomers(c);
      setTransactions(t);
      setReminders(r);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load business data');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshAll();
  }, [refreshAll]);

  return (
    <BusinessContext.Provider
      value={{
        metrics,
        products,
        customers,
        transactions,
        reminders,
        loading,
        error,
        refreshAll,
      }}
    >
      {children}
    </BusinessContext.Provider>
  );
};

export function useBusiness() {
  const ctx = useContext(BusinessContext);
  if (!ctx) throw new Error('useBusiness must be used within BusinessProvider');
  return ctx;
}
