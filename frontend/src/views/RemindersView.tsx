import React, { useState } from 'react';
import { Bell, Plus, CheckCircle2, Circle, Trash2 } from 'lucide-react';
import { useBusiness } from '../context/BusinessContext';
import { useToast } from '../context/ToastContext';
import { api } from '../api/client';
import { Reminder } from '../types';

export const RemindersView: React.FC = () => {
  const { reminders, refreshAll } = useBusiness();
  const { showToast } = useToast();

  const [title, setTitle] = useState('');
  const [dueDate, setDueDate] = useState(() =>
    new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' })
  );
  const [dueTimeText, setDueTimeText] = useState('09:00 AM');
  const [priority, setPriority] = useState<'low' | 'medium' | 'high'>('medium');

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    try {
      await api.createReminder({ title, dueDate, dueTimeText, priority });
      await refreshAll();
      showToast('Reminder added', 'success');
      setTitle('');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to create reminder', 'error');
    }
  };

  const toggleComplete = async (r: Reminder) => {
    try {
      await api.updateReminder(r._id, { completed: !r.completed });
      await refreshAll();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to update reminder', 'error');
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await api.deleteReminder(id);
      await refreshAll();
      showToast('Reminder deleted', 'info');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to delete reminder', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-text-primary">Business Reminders</h2>
        <p className="text-sm text-text-secondary">
          Create and manage business tasks, supplier payments, and restock reminders.
        </p>
      </div>

      <form
        onSubmit={handleAdd}
        className="bg-surface rounded-2xl border border-surface-border shadow-card p-5 grid grid-cols-1 md:grid-cols-4 gap-3"
      >
        <input
          required
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Reminder task..."
          className="md:col-span-2 rounded-xl border border-surface-border px-3 py-2 text-sm"
        />
        <input
          type="date"
          value={dueDate}
          onChange={(e) => setDueDate(e.target.value)}
          className="rounded-xl border border-surface-border px-3 py-2 text-sm"
        />
        <div className="flex gap-2">
          <select
            value={priority}
            onChange={(e) => setPriority(e.target.value as 'low' | 'medium' | 'high')}
            className="rounded-xl border border-surface-border px-2.5 py-2 text-sm bg-white"
          >
            <option value="low">Low</option>
            <option value="medium">Medium</option>
            <option value="high">High</option>
          </select>
          <input
            value={dueTimeText}
            onChange={(e) => setDueTimeText(e.target.value)}
            placeholder="09:00 AM"
            className="w-24 rounded-xl border border-surface-border px-2.5 py-2 text-sm"
          />
          <button
            type="submit"
            className="px-4 py-2 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-sm font-semibold inline-flex items-center gap-1"
          >
            <Plus className="w-4 h-4" /> Add
          </button>
        </div>
      </form>

      <div className="bg-surface rounded-2xl border border-surface-border shadow-card divide-y divide-surface-border">
        {reminders.length === 0 ? (
          <div className="p-8 text-center text-sm text-text-secondary">
            <Bell className="w-8 h-8 text-text-muted mx-auto mb-2" />
            No reminders yet.
          </div>
        ) : (
          reminders.map((rem) => (
            <div key={rem._id} className="p-4 flex items-center justify-between gap-3">
              <div className="flex items-start gap-3">
                <button
                  type="button"
                  onClick={() => toggleComplete(rem)}
                  className="mt-0.5 text-brand-600"
                >
                  {rem.completed ? (
                    <CheckCircle2 className="w-5 h-5 text-accent-green" />
                  ) : (
                    <Circle className="w-5 h-5 text-text-muted" />
                  )}
                </button>
                <div>
                  <p
                    className={`text-sm font-medium ${
                      rem.completed ? 'line-through text-text-muted' : 'text-text-primary'
                    }`}
                  >
                    {rem.title}
                  </p>
                  <p className="text-xs text-text-secondary mt-0.5">
                    {new Date(rem.dueDate).toLocaleDateString('en-IN', {
                      timeZone: 'Asia/Kolkata',
                      day: 'numeric',
                      month: 'short',
                      year: 'numeric',
                    })}{' '}
                    • {rem.dueTimeText}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <span
                  className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full ${
                    rem.priority === 'high'
                      ? 'bg-red-100 text-accent-red'
                      : rem.priority === 'medium'
                      ? 'bg-amber-100 text-accent-amber'
                      : 'bg-surface-muted text-text-secondary'
                  }`}
                >
                  {rem.priority}
                </span>
                <button
                  type="button"
                  onClick={() => handleDelete(rem._id)}
                  className="p-1.5 rounded-lg text-text-muted hover:text-accent-red hover:bg-red-50"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};
