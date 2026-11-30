import React from 'react';
import { Bell, CheckCircle2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Reminder } from '../../types';
import { api } from '../../api/client';
import { useBusiness } from '../../context/BusinessContext';

interface TodayRemindersWidgetProps {
  reminders: Reminder[];
}

export const TodayRemindersWidget: React.FC<TodayRemindersWidgetProps> = ({ reminders }) => {
  const { refreshAll } = useBusiness();

  const handleToggle = async (r: Reminder) => {
    await api.updateReminder(r._id, { completed: !r.completed });
    await refreshAll();
  };

  return (
    <div className="bg-surface rounded-2xl border border-surface-border shadow-card p-5">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <Bell className="w-5 h-5 text-accent-orange" />
          <h3 className="text-base font-bold text-text-primary">Pending Reminders</h3>
        </div>
        <Link to="/reminders" className="text-xs font-semibold text-brand-600 hover:underline">
          Manage All
        </Link>
      </div>

      {reminders.length === 0 ? (
        <p className="text-sm text-text-secondary py-4">No pending reminders.</p>
      ) : (
        <div className="space-y-2.5">
          {reminders.map((rem) => (
            <div
              key={rem._id}
              className="flex items-start gap-3 p-3 rounded-xl bg-surface-soft border border-surface-border"
            >
              <button
                type="button"
                onClick={() => handleToggle(rem)}
                className="mt-0.5 text-text-muted hover:text-accent-green transition-colors"
                title="Mark complete"
              >
                <CheckCircle2 className="w-5 h-5" />
              </button>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-text-primary">{rem.title}</p>
                <p className="text-xs text-text-secondary mt-0.5">
                  {new Date(rem.dueDate).toLocaleDateString('en-IN', {
                    timeZone: 'Asia/Kolkata',
                    day: 'numeric',
                    month: 'short',
                  })}{' '}
                  • {rem.dueTimeText}
                </p>
              </div>
              <span
                className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full ${
                  rem.priority === 'high'
                    ? 'bg-red-100 text-accent-red'
                    : 'bg-amber-100 text-accent-amber'
                }`}
              >
                {rem.priority}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
