import React from 'react';
import { AlertCircle, ChevronDown } from 'lucide-react';

const FormSelect = React.forwardRef(({ 
  label, 
  id, 
  error, 
  options = [], 
  className = '', 
  placeholder = 'Select an option',
  leftIcon: LeftIcon,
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
        {LeftIcon && (
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
            <LeftIcon size={18} />
          </div>
        )}
        
        <select
          ref={ref}
          id={id}
          className={`
            block w-full rounded-xl border text-sm transition-all duration-200 shadow-sm appearance-none
            ${LeftIcon ? 'pl-10' : 'pl-3'}
            ${error ? 'pr-10' : 'pr-10'}
            py-2.5
            ${error 
              ? 'border-danger-300 focus:border-danger-500 focus:ring-danger-500/20 bg-danger-50/10' 
              : 'border-slate-300 focus:border-primary-500 focus:ring-primary-500/20 bg-white hover:border-slate-400'
            }
            focus:outline-none focus:ring-4
            disabled:bg-slate-50 disabled:text-slate-500 disabled:border-slate-200 disabled:cursor-not-allowed
          `}
          {...props}
        >
          <option value="" disabled className="text-slate-400">
            {placeholder}
          </option>
          {options.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
        
        {/* Custom Chevron for select */}
        <div className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none text-slate-400">
          {error ? <AlertCircle size={18} className="text-danger-500" /> : <ChevronDown size={18} />}
        </div>
      </div>
      
      {error && (
        <p className="mt-1.5 text-xs text-danger-600 font-medium animate-in fade-in slide-in-from-top-1">
          {error.message || error}
        </p>
      )}
    </div>
  );
});

FormSelect.displayName = 'FormSelect';

export default FormSelect;
