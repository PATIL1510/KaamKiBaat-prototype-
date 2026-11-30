import React, { useMemo, useState } from 'react';
import { UserPlus, Search, Phone, MapPin, History, X } from 'lucide-react';
import { useBusiness } from '../context/BusinessContext';
import { useToast } from '../context/ToastContext';
import { api } from '../api/client';
import { Customer, Transaction } from '../types';

export const CustomersView: React.FC = () => {
  const { customers, refreshAll } = useBusiness();
  const { showToast } = useToast();

  const [search, setSearch] = useState('');
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({ name: '', phone: '', address: '', creditLimit: '5000', notes: '' });
  const [historyCustomer, setHistoryCustomer] = useState<Customer | null>(null);
  const [historyTxns, setHistoryTxns] = useState<Transaction[]>([]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return customers;
    return customers.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.phone.toLowerCase().includes(q) ||
        c.address.toLowerCase().includes(q)
    );
  }, [customers, search]);

  const handleAddCustomer = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.createCustomer({
        name: form.name,
        phone: form.phone,
        address: form.address,
        creditLimit: Number(form.creditLimit),
        notes: form.notes,
      });
      await refreshAll();
      showToast(`Customer ${form.name} added`, 'success');
      setShowAdd(false);
      setForm({ name: '', phone: '', address: '', creditLimit: '5000', notes: '' });
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to add customer', 'error');
    }
  };

  const openHistory = async (cust: Customer) => {
    setHistoryCustomer(cust);
    try {
      const txns = await api.getCustomerTransactions(cust._id);
      setHistoryTxns(txns);
    } catch (err) {
      setHistoryTxns([]);
      showToast(err instanceof Error ? err.message : 'Failed to load customer history', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-text-primary">Customer Directory</h2>
          <p className="text-sm text-text-secondary">
            Customer profiles, credit limits, and individual transaction history.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowAdd((v) => !v)}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-sm font-semibold"
        >
          <UserPlus className="w-4 h-4" /> Add Customer
        </button>
      </div>

      {showAdd && (
        <form
          onSubmit={handleAddCustomer}
          className="bg-surface rounded-2xl border border-surface-border shadow-card p-5 grid grid-cols-1 sm:grid-cols-2 gap-4"
        >
          <input
            required
            placeholder="Full Name"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            className="rounded-xl border border-surface-border px-3 py-2 text-sm"
          />
          <input
            placeholder="Phone Number"
            value={form.phone}
            onChange={(e) => setForm({ ...form, phone: e.target.value })}
            className="rounded-xl border border-surface-border px-3 py-2 text-sm"
          />
          <input
            placeholder="Address"
            value={form.address}
            onChange={(e) => setForm({ ...form, address: e.target.value })}
            className="rounded-xl border border-surface-border px-3 py-2 text-sm"
          />
          <input
            type="number"
            min="0"
            placeholder="Credit Limit (₹)"
            value={form.creditLimit}
            onChange={(e) => setForm({ ...form, creditLimit: e.target.value })}
            className="rounded-xl border border-surface-border px-3 py-2 text-sm"
          />
          <div className="sm:col-span-2 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowAdd(false)}
              className="px-4 py-2 rounded-xl border border-surface-border text-sm"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-brand-600 text-white text-sm font-semibold"
            >
              Save Customer
            </button>
          </div>
        </form>
      )}

      <div className="relative">
        <Search className="w-4 h-4 text-text-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search customer by name, phone, or address..."
          className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-surface border border-surface-border text-sm focus:outline-none focus:border-brand-600"
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {filtered.map((c) => (
          <div
            key={c._id}
            className="bg-surface rounded-2xl border border-surface-border shadow-card p-5 space-y-3"
          >
            <div className="flex items-start justify-between">
              <div>
                <h3 className="text-base font-bold text-text-primary">{c.name}</h3>
                <div className="flex flex-wrap gap-3 text-xs text-text-secondary mt-1">
                  {c.phone && (
                    <span className="inline-flex items-center gap-1">
                      <Phone className="w-3.5 h-3.5" /> {c.phone}
                    </span>
                  )}
                  {c.address && (
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5" /> {c.address}
                    </span>
                  )}
                </div>
              </div>
              <div className="text-right">
                <span className="text-xs text-text-secondary">Udhaar</span>
                <p className="text-base font-bold text-text-primary">
                  ₹{c.creditBalance.toLocaleString('en-IN')}
                </p>
              </div>
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-surface-border">
              <span className="text-xs text-text-muted">
                Credit Limit: ₹{c.creditLimit.toLocaleString('en-IN')}
              </span>
              <button
                type="button"
                onClick={() => openHistory(c)}
                className="inline-flex items-center gap-1 text-xs font-semibold text-brand-600 hover:underline"
              >
                <History className="w-3.5 h-3.5" /> View History
              </button>
            </div>
          </div>
        ))}
      </div>

      {historyCustomer && (
        <div className="fixed inset-0 z-50 bg-brand-900/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-surface rounded-2xl border border-surface-border shadow-card-hover max-w-lg w-full p-6 max-h-[80vh] flex flex-col">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-base font-bold text-text-primary">
                  {historyCustomer.name} — Transaction History
                </h3>
                <p className="text-xs text-text-secondary">
                  Current Udhaar: ₹{historyCustomer.creditBalance.toLocaleString('en-IN')}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setHistoryCustomer(null)}
                className="p-1.5 rounded-lg hover:bg-surface-muted"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="overflow-y-auto divide-y divide-surface-border flex-1">
              {historyTxns.length === 0 ? (
                <p className="text-sm text-text-secondary py-6 text-center">
                  No transactions recorded yet for this customer.
                </p>
              ) : (
                historyTxns.map((tx) => (
                  <div key={tx._id} className="py-3 flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-text-primary">{tx.description}</p>
                      <p className="text-xs text-text-muted">
                        {new Date(tx.createdAt).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })}
                      </p>
                    </div>
                    <span
                      className={`text-sm font-bold ${
                        tx.type === 'credit' ? 'text-accent-amber' : 'text-accent-green'
                      }`}
                    >
                      {tx.type === 'credit' ? '+' : '-'}₹{tx.amount.toLocaleString('en-IN')}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
