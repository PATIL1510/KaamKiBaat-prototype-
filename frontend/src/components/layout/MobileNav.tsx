import React from 'react';
import { NavLink } from 'react-router-dom';
import { LayoutDashboard, Package, ShoppingCart, BookOpen } from 'lucide-react';

const MOBILE_ITEMS = [
  { to: '/', label: 'Home', icon: LayoutDashboard },
  { to: '/inventory', label: 'Stock', icon: Package },
  { to: '/sales', label: 'Sales', icon: ShoppingCart },
  { to: '/udhaar', label: 'Udhaar', icon: BookOpen },
];

export const MobileNav: React.FC = () => {
  return (
    <nav className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-surface border-t border-surface-border flex items-center justify-around py-2">
      {MOBILE_ITEMS.map((item) => {
        const Icon = item.icon;
        return (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.to === '/'}
            className={({ isActive }) =>
              `flex flex-col items-center gap-0.5 px-3 py-1 rounded-lg text-[11px] font-medium ${
                isActive ? 'text-brand-600 font-semibold' : 'text-text-secondary'
              }`
            }
          >
            <Icon className="w-5 h-5" />
            <span>{item.label}</span>
          </NavLink>
        );
      })}
    </nav>
  );
};
