import React from 'react';
import { AlertCircle } from 'lucide-react';

const FormInput = React.forwardRef(({ 
  label, 
  id, 
  error, 
  type = 'text', 
  className = '', 
  leftIcon: LeftIcon,
  rightIcon: RightIcon,
  onRightIconClick,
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
        
        <input
          ref={ref}
          id={id}
          type={type}
          className={`
            block w-full rounded-xl border text-sm transition-all duration-200 shadow-sm
            ${LeftIcon ? 'pl-10' : 'pl-3'}
            ${RightIcon || error ? 'pr-10' : 'pr-3'}
            py-2.5
            ${error 
              ? 'border-danger-300 focus:border-danger-500 focus:ring-danger-500/20 bg-danger-50/10' 
              : 'border-slate-300 focus:border-primary-500 focus:ring-primary-500/20 bg-white hover:border-slate-400'
            }
            focus:outline-none focus:ring-4
            disabled:bg-slate-50 disabled:text-slate-500 disabled:border-slate-200 disabled:cursor-not-allowed
          `}
          {...props}
        />
        
        {error ? (
          <div className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none text-danger-500">
            <AlertCircle size={18} />
          </div>
        ) : RightIcon ? (
          <button
            type="button"
            onClick={onRightIconClick}
            disabled={props.disabled}
            className={`absolute inset-y-0 right-0 pr-3 flex items-center ${onRightIconClick ? 'cursor-pointer hover:text-slate-600' : 'pointer-events-none'} text-slate-400 transition-colors`}
          >
            <RightIcon size={18} />
          </button>
        ) : null}
      </div>
      
      {error && (
        <p className="mt-1.5 text-xs text-danger-600 font-medium animate-in fade-in slide-in-from-top-1">
          {error.message || error}
        </p>
      )}
    </div>
  );
});

FormInput.displayName = 'FormInput';

export default FormInput;
