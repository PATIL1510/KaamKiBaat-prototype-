import React, { useEffect, useState } from 'react';
import { Share2, Copy } from 'lucide-react';
import { api } from '../api/client';
import { DailySummary } from '../types';
import { useBusiness } from '../context/BusinessContext';
import { useToast } from '../context/ToastContext';

export const ReportsView: React.FC = () => {
  const { metrics } = useBusiness();
  const { showToast } = useToast();
  const [summary, setSummary] = useState<DailySummary | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .getDailySummary()
      .then(setSummary)
      .catch((err) => showToast(err.message, 'error'))
      .finally(() => setLoading(false));
  }, [metrics, showToast]);

  const handleCopy = async () => {
    if (!summary) return;
    await navigator.clipboard.writeText(summary.whatsappText);
    showToast('Daily report copied to clipboard', 'success');
  };

  const whatsappUrl = summary
    ? `https://wa.me/?text=${encodeURIComponent(summary.whatsappText)}`
    : '#';

  if (loading) {
    return <div className="p-8 text-sm text-text-secondary">Loading daily hisaab report...</div>;
  }

  if (!summary) {
    return <div className="p-8 text-sm text-accent-red">Unable to load daily summary.</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-text-primary">Daily Business Summary ("Aaj Ka Hisaab")</h2>
          <p className="text-sm text-text-secondary">
            Shareable daily hisaab ledger report.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-accent-green hover:opacity-90 text-white text-sm font-semibold"
          >
            <Share2 className="w-4 h-4" /> Share on WhatsApp
          </a>
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-surface border border-surface-border text-text-primary text-sm font-semibold"
          >
            <Copy className="w-4 h-4" /> Copy
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-surface rounded-2xl border border-surface-border shadow-card p-5">
          <span className="text-xs font-semibold text-text-secondary uppercase">Total Sales</span>
          <p className="text-2xl font-bold text-accent-green mt-1">
            ₹{summary.totalSales.toLocaleString('en-IN')}
          </p>
          <p className="text-xs text-text-muted mt-1">{summary.transactionsCount} transactions</p>
        </div>
        <div className="bg-surface rounded-2xl border border-surface-border shadow-card p-5">
          <span className="text-xs font-semibold text-text-secondary uppercase">Estimated Profit</span>
          <p className="text-2xl font-bold text-brand-600 mt-1">
            ₹{summary.totalProfit.toLocaleString('en-IN')}
          </p>
        </div>
        <div className="bg-surface rounded-2xl border border-surface-border shadow-card p-5">
          <span className="text-xs font-semibold text-text-secondary uppercase">Udhaar Given Today</span>
          <p className="text-2xl font-bold text-accent-amber mt-1">
            ₹{summary.creditGiven.toLocaleString('en-IN')}
          </p>
        </div>
        <div className="bg-surface rounded-2xl border border-surface-border shadow-card p-5">
          <span className="text-xs font-semibold text-text-secondary uppercase">Cash Collected</span>
          <p className="text-2xl font-bold text-text-primary mt-1">
            ₹{summary.cashCollected.toLocaleString('en-IN')}
          </p>
        </div>
      </div>

      <div className="bg-surface rounded-2xl border border-surface-border shadow-card p-5">
        <h3 className="text-base font-bold text-text-primary mb-3">
          Low Stock Watchlist ({summary.lowStockItems.length})
        </h3>
        {summary.lowStockItems.length === 0 ? (
          <p className="text-sm text-accent-green">No low-stock items right now.</p>
        ) : (
          <div className="flex flex-wrap gap-2">
            {summary.lowStockItems.map((item) => (
              <span
                key={item._id}
                className="px-3 py-1.5 rounded-xl bg-red-50 border border-red-100 text-xs font-semibold text-accent-red"
              >
                {item.name}: {item.stock} {item.unit} left
              </span>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
