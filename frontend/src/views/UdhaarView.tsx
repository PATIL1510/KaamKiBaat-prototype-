import React, { useState } from 'react';
import { BookOpen, ArrowUpRight, ArrowDownLeft } from 'lucide-react';
import { useBusiness } from '../context/BusinessContext';
import { useToast } from '../context/ToastContext';
import { api } from '../api/client';
import { Customer } from '../types';

export const UdhaarView: React.FC = () => {
  const { customers, refreshAll } = useBusiness();
  const { showToast } = useToast();

  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null);
  const [actionType, setActionType] = useState<'credit' | 'payment'>('credit');
  const [amount, setAmount] = useState('');
  const [note, setNote] = useState('');

  const totalUdhaar = customers.reduce((s, c) => s + c.creditBalance, 0);
  const totalAdvance = customers.reduce((s, c) => s + (c.advanceBalance || 0), 0);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCustomer || !amount) return;
    try {
      const res =
        actionType === 'credit'
          ? await api.addCustomerCredit(selectedCustomer._id, Number(amount), note)
          : await api.recordCustomerPayment(selectedCustomer._id, Number(amount), note);
      await refreshAll();
      showToast(res.message, 'success');
      setSelectedCustomer(null);
      setAmount('');
      setNote('');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to update udhaar', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-text-primary">Udhaar / Customer Credit (Khata)</h2>
          <p className="text-sm text-text-secondary">
            Track customer credit balances, payments, and advance balances.
          </p>
        </div>
        <div className="flex gap-3">
          <div className="bg-surface px-4 py-2.5 rounded-xl border border-surface-border">
            <span className="text-xs text-text-secondary">Total Pending</span>
            <p className="text-base font-bold text-accent-amber">
              ₹{totalUdhaar.toLocaleString('en-IN')}
            </p>
          </div>
          {totalAdvance > 0 && (
            <div className="bg-surface px-4 py-2.5 rounded-xl border border-surface-border">
              <span className="text-xs text-text-secondary">Advance Held</span>
              <p className="text-base font-bold text-accent-green">
                ₹{totalAdvance.toLocaleString('en-IN')}
              </p>
            </div>
          )}
        </div>
      </div>

      {selectedCustomer && (
        <form
          onSubmit={handleSubmit}
          className="bg-surface rounded-2xl border border-brand-200 shadow-card p-5 space-y-4"
        >
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-text-primary">
              {actionType === 'credit' ? 'Add Credit (Udhaar)' : 'Record Payment'} —{' '}
              {selectedCustomer.name}
            </h3>
            <button
              type="button"
              onClick={() => setSelectedCustomer(null)}
              className="text-xs text-text-secondary hover:text-text-primary"
            >
              Cancel
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              type="number"
              min="1"
              required
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="Amount (₹)"
              className="rounded-xl border border-surface-border px-3 py-2 text-sm"
            />
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Note (optional)"
              className="rounded-xl border border-surface-border px-3 py-2 text-sm"
            />
          </div>
          <div className="flex justify-end">
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-sm font-semibold"
            >
              Save Entry
            </button>
          </div>
        </form>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {customers.map((c, index) => (
          <div
            key={c._id}
            className="bg-surface rounded-2xl border border-surface-border shadow-card p-5 flex flex-col justify-between gap-4"
          >
            <div className="flex items-start justify-between">
              <div>
                <div className="flex items-center gap-2">
                  <BookOpen className="w-4 h-4 text-brand-600" />
                  <h3 className="text-base font-bold text-text-primary">{c.name}</h3>
                  {index === 0 && c.creditBalance > 0 && (
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-100 text-accent-amber">
                      Highest Due
                    </span>
                  )}
                </div>
                <p className="text-xs text-text-secondary mt-1">
                  {c.phone || 'No phone'} • Limit: ₹{c.creditLimit.toLocaleString('en-IN')}
                </p>
              </div>
              <div className="text-right">
                <span className="text-xs text-text-secondary">Balance Due</span>
                <p
                  className={`text-lg font-bold ${
                    c.creditBalance > 0 ? 'text-accent-amber' : 'text-accent-green'
                  }`}
                >
                  ₹{c.creditBalance.toLocaleString('en-IN')}
                </p>
                {c.advanceBalance > 0 && (
                  <p className="text-xs font-semibold text-accent-green">
                    Advance: ₹{c.advanceBalance.toLocaleString('en-IN')}
                  </p>
                )}
              </div>
            </div>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => {
                  setSelectedCustomer(c);
                  setActionType('credit');
                  setAmount('');
                  setNote('');
                }}
                className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-amber-50 hover:bg-amber-100 text-accent-amber text-xs font-semibold"
              >
                <ArrowUpRight className="w-4 h-4" /> Add Udhaar
              </button>
              <button
                type="button"
                onClick={() => {
                  setSelectedCustomer(c);
                  setActionType('payment');
                  setAmount('');
                  setNote('');
                }}
                className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-accent-green text-xs font-semibold"
              >
                <ArrowDownLeft className="w-4 h-4" /> Record Payment
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
