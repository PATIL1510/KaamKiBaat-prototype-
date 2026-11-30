import React, { useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { api } from '../api/client';
import { useBusiness } from '../context/BusinessContext';
import { useToast } from '../context/ToastContext';

export const SettingsView: React.FC = () => {
  const { refreshAll } = useBusiness();
  const { showToast } = useToast();
  const [resetting, setResetting] = useState(false);

  const handleResetDemo = async () => {
    setResetting(true);
    try {
      const res = await api.resetDemoData();
      await refreshAll();
      showToast(res.message, 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to reset demo data', 'error');
    } finally {
      setResetting(false);
    }
  };

  return (
    <div className="space-y-6 max-w-2xl">
      <div>
        <h2 className="text-xl font-bold text-text-primary">Settings</h2>
        <p className="text-sm text-text-secondary">
          Manage demo dataset controls.
        </p>
      </div>

      <div className="bg-surface rounded-2xl border border-surface-border shadow-card p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h3 className="text-sm font-bold text-text-primary">Reset Demo Dataset</h3>
          <p className="text-xs text-text-secondary mt-0.5">
            Instantly restore the clean Kirana store demo data (Sugar 25 kg, Pending Udhaar ₹2,350, Milk & Bread low stock).
          </p>
        </div>
        <button
          type="button"
          onClick={handleResetDemo}
          disabled={resetting}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-red-50 hover:bg-red-100 text-accent-red border border-red-200 text-sm font-semibold shrink-0 disabled:opacity-50"
        >
          <RotateCcw className="w-4 h-4" />
          {resetting ? 'Resetting...' : 'Reset Demo Data'}
        </button>
      </div>
    </div>
  );
};
