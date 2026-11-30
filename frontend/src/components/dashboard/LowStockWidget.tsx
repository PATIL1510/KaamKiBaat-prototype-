import React from 'react';
import { AlertTriangle, CheckCircle2, PackagePlus } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Product } from '../../types';

interface LowStockWidgetProps {
  items: Product[];
}

export const LowStockWidget: React.FC<LowStockWidgetProps> = ({ items }) => {
  return (
    <div className="bg-surface rounded-2xl border border-surface-border shadow-card p-5">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <AlertTriangle className="w-5 h-5 text-accent-red" />
          <h3 className="text-base font-bold text-text-primary">Low Stock Alerts</h3>
        </div>
        <Link to="/inventory" className="text-xs font-semibold text-brand-600 hover:underline">
          View Inventory
        </Link>
      </div>

      {items.length === 0 ? (
        <div className="flex items-center gap-2 text-sm text-accent-green py-4">
          <CheckCircle2 className="w-5 h-5" />
          <span>All products are sufficiently stocked.</span>
        </div>
      ) : (
        <div className="space-y-3">
          {items.map((item) => (
            <div
              key={item._id}
              className="flex items-center justify-between p-3 rounded-xl bg-red-50/70 border border-red-100"
            >
              <div>
                <p className="text-sm font-semibold text-text-primary">{item.name}</p>
                <p className="text-xs text-text-secondary">
                  Min required: {item.minStock} {item.unit}
                  {item.isOrdered && ' • Ordered'}
                </p>
              </div>
              <div className="text-right">
                <span className="inline-flex items-center gap-1 text-xs font-bold px-2.5 py-1 rounded-full bg-red-100 text-accent-red">
                  <PackagePlus className="w-3.5 h-3.5" />
                  {item.stock} {item.unit} left
                </span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
