import React from 'react';
import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  Package,
  ShoppingCart,
  BookOpen,
  Users,
  Bell,
  FileBarChart2,
  Settings,
} from 'lucide-react';

export const NAV_ITEMS = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/inventory', label: 'Inventory', icon: Package },
  { to: '/sales', label: 'Sales & Billing', icon: ShoppingCart },
  { to: '/udhaar', label: 'Udhaar Khata', icon: BookOpen },
  { to: '/customers', label: 'Customers', icon: Users },
  { to: '/reminders', label: 'Reminders', icon: Bell },
  { to: '/reports', label: 'Daily Reports', icon: FileBarChart2 },
  { to: '/settings', label: 'Settings', icon: Settings },
];

export const Sidebar: React.FC = () => {
  return (
    <aside className="hidden md:flex md:flex-col w-64 bg-surface border-r border-surface-border shrink-0">
      <div className="h-16 px-5 flex items-center gap-3 border-b border-surface-border">
        <img src="/logo.svg" alt="KaamKiBaat" className="w-9 h-9 rounded-xl" />
        <div>
          <h1 className="text-base font-bold text-text-primary leading-tight">
            KaamKiBaat <span className="font-devanagari text-xs text-brand-600">काम की बात</span>
          </h1>
          <p className="text-[11px] text-text-secondary">Small Business Companion</p>
        </div>
      </div>

      <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-brand-50 text-brand-700 font-semibold'
                    : 'text-text-secondary hover:bg-surface-soft hover:text-text-primary'
                }`
              }
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span>{item.label}</span>
            </NavLink>
          );
        })}
      </nav>
    </aside>
  );
};
