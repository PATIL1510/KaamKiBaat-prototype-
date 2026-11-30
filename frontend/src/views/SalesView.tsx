import React, { useState } from 'react';
import { ShoppingCart, Plus, Trash2 } from 'lucide-react';
import { useBusiness } from '../context/BusinessContext';
import { useToast } from '../context/ToastContext';
import { api } from '../api/client';

interface LineItem {
  productId: string;
  quantity: number;
}

export const SalesView: React.FC = () => {
  const { products, transactions, refreshAll } = useBusiness();
  const { showToast } = useToast();

  const [lines, setLines] = useState<LineItem[]>([{ productId: '', quantity: 1 }]);
  const [submitting, setSubmitting] = useState(false);

  const salesTransactions = transactions.filter((t) => t.type === 'sale');

  const addLine = () => {
    setLines((prev) => [...prev, { productId: '', quantity: 1 }]);
  };

  const removeLine = (index: number) => {
    setLines((prev) => prev.filter((_, i) => i !== index));
  };

  const updateLine = (index: number, patch: Partial<LineItem>) => {
    setLines((prev) => prev.map((line, i) => (i === index ? { ...line, ...patch } : line)));
  };

  const totalEstimate = lines.reduce((sum, line) => {
    const prod = products.find((p) => p._id === line.productId);
    return sum + (prod ? prod.price * line.quantity : 0);
  }, 0);

  const handleRecordSale = async (e: React.FormEvent) => {
    e.preventDefault();
    const valid = lines.filter((l) => l.productId && l.quantity > 0);
    if (valid.length === 0) {
      showToast('Select at least one product and quantity', 'error');
      return;
    }

    setSubmitting(true);
    try {
      await api.recordManualSale(valid);
      await refreshAll();
      showToast(`Sale recorded! Total ₹${totalEstimate.toLocaleString('en-IN')}`, 'success');
      setLines([{ productId: '', quantity: 1 }]);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to record sale', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-text-primary">Sales & Billing</h2>
        <p className="text-sm text-text-secondary">
          Record fast manual line-item sales and track sales history.
        </p>
      </div>

      <form
        onSubmit={handleRecordSale}
        className="bg-surface rounded-2xl border border-surface-border shadow-card p-5 space-y-4"
      >
        <div className="flex items-center justify-between">
          <h3 className="text-base font-bold text-text-primary flex items-center gap-2">
            <ShoppingCart className="w-5 h-5 text-brand-600" />
            New Sale Entry
          </h3>
          <button
            type="button"
            onClick={addLine}
            className="inline-flex items-center gap-1 text-xs font-semibold text-brand-600 hover:underline"
          >
            <Plus className="w-4 h-4" /> Add Line Item
          </button>
        </div>

        <div className="space-y-3">
          {lines.map((line, idx) => (
            <div key={idx} className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center">
              <select
                value={line.productId}
                onChange={(e) => updateLine(idx, { productId: e.target.value })}
                className="flex-1 rounded-xl border border-surface-border px-3 py-2.5 text-sm bg-white"
              >
                <option value="">-- Select Product --</option>
                {products.map((p) => (
                  <option key={p._id} value={p._id}>
                    {p.name} (₹{p.price}/{p.unit} • Stock: {p.stock} {p.unit})
                  </option>
                ))}
              </select>
              <input
                type="number"
                min="0.01"
                step="any"
                value={line.quantity}
                onChange={(e) => updateLine(idx, { quantity: Number(e.target.value) })}
                className="w-full sm:w-28 rounded-xl border border-surface-border px-3 py-2.5 text-sm"
                placeholder="Qty"
              />
              {lines.length > 1 && (
                <button
                  type="button"
                  onClick={() => removeLine(idx)}
                  className="p-2.5 rounded-xl text-accent-red hover:bg-red-50"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </div>
          ))}
        </div>

        <div className="pt-3 border-t border-surface-border flex items-center justify-between">
          <div>
            <span className="text-xs text-text-secondary">Bill Total</span>
            <p className="text-xl font-bold text-text-primary">
              ₹{totalEstimate.toLocaleString('en-IN')}
            </p>
          </div>
          <button
            type="submit"
            disabled={submitting}
            className="px-5 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-sm font-semibold disabled:opacity-50"
          >
            Complete Sale
          </button>
        </div>
      </form>

      <div className="bg-surface rounded-2xl border border-surface-border shadow-card p-5">
        <h3 className="text-base font-bold text-text-primary mb-4">Sales History</h3>
        {salesTransactions.length === 0 ? (
          <p className="text-sm text-text-secondary py-4">No sales recorded yet.</p>
        ) : (
        <div className="divide-y divide-surface-border">
          {salesTransactions.map((tx) => (
            <div key={tx._id} className="py-3 flex items-center justify-between">
              <div>
                <p
                  className={`text-sm font-medium ${
                    tx.status === 'undone' ? 'line-through text-text-muted' : 'text-text-primary'
                  }`}
                >
                  {tx.description}
                </p>
                <p className="text-xs text-text-secondary">
                  {new Date(tx.createdAt).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })}
                  {tx.status === 'undone' ? ' • UNDONE' : ''}
                </p>
              </div>
              <div className="text-right">
                <p className="text-sm font-bold text-accent-green">
                  ₹{tx.amount.toLocaleString('en-IN')}
                </p>
                <p className="text-xs text-text-muted">Profit: ₹{tx.profit.toLocaleString('en-IN')}</p>
              </div>
            </div>
          ))}
        </div>
        )}
      </div>
    </div>
  );
};
