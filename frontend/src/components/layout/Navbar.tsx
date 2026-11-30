import React from 'react';
import { RefreshCw } from 'lucide-react';
import { useBusiness } from '../../context/BusinessContext';

export const Navbar: React.FC = () => {
  const { refreshAll, loading } = useBusiness();

  return (
    <header className="h-16 bg-surface border-b border-surface-border px-4 md:px-6 flex items-center justify-between shrink-0">
      <div className="flex items-center gap-2.5 md:hidden">
        <img src="/logo.svg" alt="KaamKiBaat" className="w-8 h-8 rounded-lg" />
        <span className="font-bold text-text-primary text-sm">KaamKiBaat</span>
      </div>

      <div className="hidden md:block">
        <p className="text-sm font-medium text-text-secondary">
          Business Management Companion for India's Small Businesses
        </p>
      </div>

      <div className="flex items-center gap-2.5">
        <button
          type="button"
          onClick={() => refreshAll()}
          disabled={loading}
          className="p-2 rounded-xl border border-surface-border text-text-secondary hover:text-text-primary hover:bg-surface-soft transition-colors"
          title="Refresh data"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
        </button>
      </div>
    </header>
  );
};
