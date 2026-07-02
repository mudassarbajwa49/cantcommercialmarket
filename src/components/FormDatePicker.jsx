import React from 'react';
import { AlertCircle, Calendar } from 'lucide-react';

/**
 * A simple native date picker for use with react-hook-form.
 * 
 * Note: While `type="date"` is standard, its visual appearance relies on the browser.
 * In a real-world complex app, you might swap this with react-datepicker or similar.
 */
const FormDatePicker = React.forwardRef(({ 
  label, 
  id, 
  error, 
  className = '', 
  ...props 
}, ref) => {
  return (
    <div className={`w-full ${className}`}>
      {label && (
        <label htmlFor={id} className="block text-sm font-medium text-slate-700 mb-1.5">
          {label}
          {props.required && <span className="text-danger-500 ml-1">*</span>}
        </label>
      )}
      
      <div className="relative">
        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
          <Calendar size={18} />
        </div>
        
        <input
          ref={ref}
          id={id}
          type="date"
          className={`
            block w-full rounded-xl border text-sm transition-all duration-200 shadow-sm
            pl-10
            ${error ? 'pr-10 border-danger-300 focus:border-danger-500 focus:ring-danger-500/20 bg-danger-50/10' : 'pr-3 border-slate-300 focus:border-primary-500 focus:ring-primary-500/20 bg-white hover:border-slate-400'}
            py-2.5
            focus:outline-none focus:ring-4
            disabled:bg-slate-50 disabled:text-slate-500 disabled:border-slate-200 disabled:cursor-not-allowed
            [&::-webkit-calendar-picker-indicator]:opacity-0 [&::-webkit-calendar-picker-indicator]:absolute [&::-webkit-calendar-picker-indicator]:inset-0 [&::-webkit-calendar-picker-indicator]:w-full [&::-webkit-calendar-picker-indicator]:cursor-pointer
          `}
          {...props}
        />
        
        {error && (
          <div className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none text-danger-500 z-10">
            <AlertCircle size={18} />
          </div>
        )}
      </div>
      
      {error && (
        <p className="mt-1.5 text-xs text-danger-600 font-medium animate-in fade-in slide-in-from-top-1">
          {error.message || error}
        </p>
      )}
    </div>
  );
});

FormDatePicker.displayName = 'FormDatePicker';

export default FormDatePicker;
