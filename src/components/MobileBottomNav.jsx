import React from 'react';
import { NavLink } from 'react-router-dom';
import { LayoutDashboard, Store, CreditCard, Files, Settings } from 'lucide-react';

const MobileBottomNav = () => {
  const navItems = [
    { to: '/dashboard', icon: LayoutDashboard, label: 'Home' },
    { to: '/shops',     icon: Store,           label: 'Shops' },
    { to: '/payments',  icon: CreditCard,      label: 'Payments' },
    { to: '/documents', icon: Files,           label: 'Docs' },
    { to: '/settings',  icon: Settings,        label: 'Settings' },
  ];

  return (
    <nav className="fixed bottom-0 left-0 right-0 bg-white/90 backdrop-blur-lg border-t border-slate-200 flex items-center justify-around pb-safe z-40 shadow-[0_-4px_6px_-1px_rgba(0,0,0,0.05)]">
      {navItems.map((item) => (
        <NavLink
          key={item.to}
          to={item.to}
          className={({ isActive }) =>
            `flex flex-col items-center gap-1 py-3 px-2 w-full transition-colors ${
              isActive ? 'text-primary-600' : 'text-slate-400 hover:text-slate-600'
            }`
          }
        >
          {({ isActive }) => (
            <>
              <item.icon size={22} className={isActive ? 'fill-primary-50 stroke-primary-600' : ''} />
              <span className={`text-[10px] font-medium ${isActive ? 'text-primary-700' : ''}`}>
                {item.label}
              </span>
            </>
          )}
        </NavLink>
      ))}
    </nav>
  );
};

export default MobileBottomNav;
