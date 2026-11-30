import React from 'react';
import { IndianRupee, ShoppingBag, CreditCard, AlertTriangle } from 'lucide-react';
import { DashboardMetrics } from '../../types';

interface MetricsGridProps {
  metrics: DashboardMetrics | null;
}

export const MetricsGrid: React.FC<MetricsGridProps> = ({ metrics }) => {
  const cards = [
    {
      label: "Today's Sales",
      value: `₹${(metrics?.todaySales ?? 0).toLocaleString('en-IN')}`,
      sub: `Est. profit: ₹${(metrics?.todayProfit ?? 0).toLocaleString('en-IN')}`,
      icon: IndianRupee,
      color: 'bg-emerald-50 text-accent-green',
    },
    {
      label: 'Transactions Today',
      value: String(metrics?.todayTransactionsCount ?? 0),
      sub: 'Completed entries today',
      icon: ShoppingBag,
      color: 'bg-brand-50 text-brand-600',
    },
    {
      label: 'Pending Udhaar',
      value: `₹${(metrics?.pendingUdhaar ?? 0).toLocaleString('en-IN')}`,
      sub:
        (metrics?.totalAdvance ?? 0) > 0
          ? `Advance held: ₹${metrics?.totalAdvance.toLocaleString('en-IN')}`
          : 'Total customer credit due',
      icon: CreditCard,
      color: 'bg-amber-50 text-accent-amber',
    },
    {
      label: 'Low-Stock Alerts',
      value: String(metrics?.lowStockCount ?? 0),
      sub:
        (metrics?.lowStockCount ?? 0) > 0
          ? metrics?.lowStockItems.map((i) => i.name).slice(0, 2).join(', ')
          : 'All stock healthy',
      icon: AlertTriangle,
      color:
        (metrics?.lowStockCount ?? 0) > 0
          ? 'bg-red-50 text-accent-red'
          : 'bg-emerald-50 text-accent-green',
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {cards.map((card) => {
        const Icon = card.icon;
        return (
          <div
            key={card.label}
            className="bg-surface rounded-2xl border border-surface-border shadow-card hover:shadow-card-hover transition-shadow p-5"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-text-secondary uppercase tracking-wide">
                {card.label}
              </span>
              <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${card.color}`}>
                <Icon className="w-5 h-5" />
              </div>
            </div>
            <p className="text-2xl font-bold text-text-primary mt-2">{card.value}</p>
            <p className="text-xs text-text-secondary mt-1 truncate">{card.sub}</p>
          </div>
        );
      })}
    </div>
  );
};
