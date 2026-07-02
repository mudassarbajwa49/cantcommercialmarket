import React from 'react';
import { Menu, Search, Bell } from 'lucide-react';

const Topbar = ({ onMenuClick }) => {
  return (
    <header className="h-16 bg-white/80 backdrop-blur-md border-b border-slate-200 flex items-center justify-between px-4 sticky top-0 z-30">
      
      {/* Mobile Menu Button & Search */}
      <div className="flex items-center gap-4 flex-1">
        <button 
          onClick={onMenuClick}
          className="p-2 -ml-2 text-slate-500 hover:bg-slate-100 rounded-xl md:hidden transition-colors"
        >
          <Menu size={24} />
        </button>
        
        <div className="hidden sm:flex items-center gap-2 px-3 py-2 bg-slate-100/80 hover:bg-slate-100 rounded-xl max-w-sm w-full transition-colors group">
          <Search size={18} className="text-slate-400 group-hover:text-primary-500 transition-colors" />
          <input 
            type="text" 
            placeholder="Search shops, owners, receipts..." 
            className="bg-transparent border-none outline-none text-sm w-full placeholder-slate-400 text-slate-700"
          />
        </div>
      </div>

      {/* Right Actions */}
      <div className="flex items-center gap-3">
        <button className="p-2 text-slate-400 hover:text-primary-600 hover:bg-primary-50 rounded-xl transition-colors relative">
          <Bell size={20} />
          <span className="absolute top-2 right-2.5 w-2 h-2 bg-danger-500 rounded-full border border-white"></span>
        </button>
        
        <div className="w-9 h-9 rounded-full bg-gradient-to-tr from-primary-600 to-primary-400 flex items-center justify-center text-white font-semibold shadow-sm border-2 border-white cursor-pointer hover:shadow-md transition-shadow">
          A
        </div>
      </div>
    </header>
  );
};

export default Topbar;
