import type { InputHTMLAttributes, TextareaHTMLAttributes, SelectHTMLAttributes } from 'react';

const baseInputClasses = `
  w-full px-3 py-2 rounded-lg border text-sm
  bg-white dark:bg-stone-800/60
  border-stone-200 dark:border-stone-700
  text-stone-900 dark:text-stone-100
  placeholder:text-stone-400 dark:placeholder:text-stone-500
  focus:outline-none focus:ring-2 focus:ring-blue-500/40 focus:border-blue-500 dark:focus:border-blue-500
  transition-colors
`;

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
}

interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  error?: string;
}

interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  options: { value: string; label: string }[];
}

export function Input({ label, error, className = '', ...props }: InputProps) {
  return (
    <div className="flex flex-col gap-1">
      {label && <label className="text-sm font-medium text-stone-700 dark:text-stone-300">{label}</label>}
      <input {...props} className={`${baseInputClasses} ${error ? 'border-red-400 dark:border-red-500' : ''} ${className}`} />
      {error && <p className="text-xs text-red-500">{error}</p>}
    </div>
  );
}

export function Textarea({ label, error, className = '', ...props }: TextareaProps) {
  return (
    <div className="flex flex-col gap-1">
      {label && <label className="text-sm font-medium text-stone-700 dark:text-stone-300">{label}</label>}
      <textarea
        {...props}
        className={`${baseInputClasses} resize-y min-h-24 ${error ? 'border-red-400 dark:border-red-500' : ''} ${className}`}
      />
      {error && <p className="text-xs text-red-500">{error}</p>}
    </div>
  );
}

export function Select({ label, options, className = '', ...props }: SelectProps) {
  return (
    <div className="flex flex-col gap-1">
      {label && <label className="text-sm font-medium text-stone-700 dark:text-stone-300">{label}</label>}
      <select {...props} className={`${baseInputClasses} ${className}`}>
        {options.map(opt => (
          <option key={opt.value} value={opt.value}>{opt.label}</option>
        ))}
      </select>
    </div>
  );
}
