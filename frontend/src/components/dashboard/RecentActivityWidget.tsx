import React from 'react';
import { History } from 'lucide-react';
import { Transaction } from '../../types';

interface RecentActivityWidgetProps {
  transactions: Transaction[];
}

export const RecentActivityWidget: React.FC<RecentActivityWidgetProps> = ({ transactions }) => {
  return (
    <div className="bg-surface rounded-2xl border border-surface-border shadow-card p-5">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <History className="w-5 h-5 text-brand-600" />
          <h3 className="text-base font-bold text-text-primary">Recent Activity</h3>
        </div>
      </div>

      {transactions.length === 0 ? (
        <p className="text-sm text-text-secondary py-4">No recent transactions yet.</p>
      ) : (
        <div className="divide-y divide-surface-border">
          {transactions.slice(0, 6).map((tx) => (
            <div key={tx._id} className="py-3 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <p
                    className={`text-sm font-medium truncate ${
                      tx.status === 'undone'
                        ? 'line-through text-text-muted'
                        : 'text-text-primary'
                    }`}
                  >
                    {tx.description}
                  </p>
                  {tx.status === 'undone' && (
                    <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-surface-muted text-text-secondary">
                      Undone
                    </span>
                  )}
                </div>
                <p className="text-xs text-text-muted mt-0.5">
                  {new Date(tx.createdAt).toLocaleTimeString('en-IN', {
                    timeZone: 'Asia/Kolkata',
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </p>
              </div>
              {tx.amount > 0 && (
                <span
                  className={`text-sm font-bold shrink-0 ${
                    tx.status === 'undone'
                      ? 'text-text-muted line-through'
                      : tx.type === 'credit'
                      ? 'text-accent-amber'
                      : 'text-accent-green'
                  }`}
                >
                  ₹{tx.amount.toLocaleString('en-IN')}
                </span>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
