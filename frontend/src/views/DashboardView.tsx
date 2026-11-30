import React from 'react';
import { useBusiness } from '../context/BusinessContext';
import { MetricsGrid } from '../components/dashboard/MetricsGrid';
import { LowStockWidget } from '../components/dashboard/LowStockWidget';
import { RecentActivityWidget } from '../components/dashboard/RecentActivityWidget';
import { TodayRemindersWidget } from '../components/dashboard/TodayRemindersWidget';

export const DashboardView: React.FC = () => {
  const { metrics, loading, error } = useBusiness();

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-text-primary">Business Dashboard</h2>
        <p className="text-sm text-text-secondary">
          Real-time overview of today's sales, pending udhaar, low-stock alerts, and reminders.
        </p>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-sm text-accent-red">
          {error}
        </div>
      )}

      {loading && !metrics ? (
        <div className="p-8 text-center text-sm text-text-secondary">Loading business metrics...</div>
      ) : (
        <>
          <MetricsGrid metrics={metrics} />
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 space-y-6">
              <RecentActivityWidget transactions={metrics?.recentActivity ?? []} />
            </div>
            <div className="space-y-6">
              <LowStockWidget items={metrics?.lowStockItems ?? []} />
              <TodayRemindersWidget reminders={metrics?.pendingReminders ?? []} />
            </div>
          </div>
        </>
      )}
    </div>
  );
};
