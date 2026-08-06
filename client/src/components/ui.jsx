import { CheckCircle2, Eye, EyeOff, Loader2, User, X, XCircle } from 'lucide-react';
import { useState } from 'react';
import { cn } from '../utils/cn';

export function Button({ className, variant = 'primary', size = 'md', loading, children, ...props }) {
  const variants = {
    primary: 'bg-teal-600 text-white hover:bg-teal-700',
    secondary: 'bg-[#0000000d] text-slate-900 hover:bg-slate-100 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700',
    ghost: 'hover:bg-slate-100 dark:hover:bg-slate-800',
    danger: 'bg-rose-600 text-white hover:bg-rose-700',
    lightDanger: 'bg-rose-500 text-white hover:bg-rose-500'
  };

  const sizes = {
    sm: 'h-9 px-3 text-sm',
    md: 'h-11 px-4',
    icon: 'h-10 w-10 p-0'
  };

  return (
    <button
      className={cn(
        'focus-ring inline-flex items-center justify-center gap-2 rounded-md font-medium transition disabled:opacity-60 disabled:cursor-not-allowed',
        variants[variant],
        sizes[size],
        className
      )}
      disabled={loading || props.disabled}
      {...props}
    >
      {loading && <Loader2 className="h-4 w-4 animate-spin" />}
      {children}
    </button>
  );
}

export function Input({ label, error, className, ...props }) {
  return (
    <label className="grid gap-1.5 text-sm font-medium text-slate-700 dark:text-slate-200">
      {label}
      <input className={cn('focus-ring h-11 rounded-md border border-slate-200 bg-white px-3 text-slate-950 shadow-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white', className)} {...props} />
      {error && <span className="text-xs text-rose-600">{error}</span>}
    </label>
  );
}

export function PasswordInput({ label, error, className, ...props }) {
  const [visible, setVisible] = useState(false);
  return (
    <label className="grid gap-1.5 text-sm font-medium text-slate-700 dark:text-slate-200">
      {label}
      <span className="relative block">
        <input className={cn('focus-ring h-11 w-full rounded-md border border-slate-200 bg-white px-3 pr-11 text-slate-950 shadow-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white', className)} type={visible ? 'text' : 'password'} {...props} />
        <button type="button" aria-label={visible ? 'Hide password' : 'Show password'} className="absolute right-2 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded hover:bg-slate-100 dark:hover:bg-slate-800" onClick={() => setVisible((value) => !value)}>
          {visible ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
        </button>
      </span>
      {error && <span className="text-xs text-rose-600">{error}</span>}
    </label>
  );
}

export function Avatar({ src, name, size = 'md' }) {
  const sizes = { sm: 'h-9 w-9', md: 'h-12 w-12', lg: 'h-20 w-20' };
  return (
    <div className={cn('grid shrink-0 place-items-center overflow-hidden rounded-full bg-teal-100 text-teal-700 ring-2 ring-white dark:bg-teal-950 dark:text-teal-200 dark:ring-slate-900', sizes[size])} title={name}>
      {src ? <img src={src} alt={name || 'Profile'} className="h-full w-full object-cover" /> : <User className={size === 'lg' ? 'h-9 w-9' : 'h-5 w-5'} />}
    </div>
  );
}

export function Textarea({ label, error, className, ...props }) {
  return (
    <label className="grid gap-1.5 text-sm font-medium text-slate-700 dark:text-slate-200">
      {label}
      <textarea className={cn('focus-ring min-h-24 rounded-md border border-slate-200 bg-white px-3 py-2 text-slate-950 shadow-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white', className)} {...props} />
      {error && <span className="text-xs text-rose-600">{error}</span>}
    </label>
  );
}

export function Select({ label, children, ...props }) {
  return (
    <label className="grid gap-1.5 text-sm font-medium text-slate-700 dark:text-slate-200">
      {label}
      <select className="focus-ring h-11 rounded-md border border-slate-200 bg-white px-3 text-slate-950 dark:border-slate-700 dark:bg-slate-900 dark:text-white" {...props}>{children}</select>
    </label>
  );
}

export function Card({ className, ...props }) {
  return <div className={cn('glass rounded-lg p-5 shadow-glow', className)} {...props} />;
}

export function EmptyState({ icon: Icon, title, body, action }) {
  return (
    <Card className="grid place-items-center py-12 text-center">
      {Icon && <Icon className="mb-3 h-10 w-10 text-teal-600" />}
      <h3 className="text-lg font-semibold text-slate-950 dark:text-white">{title}</h3>
      <p className="mt-1 max-w-md text-sm text-slate-600 dark:text-slate-300">{body}</p>
      {action && <div className="mt-4">{action}</div>}
    </Card>
  );
}

export function Skeleton({ className }) {
  return <div className={cn('animate-pulse border rounded-md bg-slate-200 dark:bg-slate-800', className)} />;
}

export function Toast({ toast, onClose }) {
  if (!toast) return null;
  const Icon = toast.type === 'error' ? XCircle : CheckCircle2;
  const color = toast.type === 'error' ? 'text-rose-600' : 'text-teal-600';
  return (
    <div className="fixed right-4 top-4 z-50 max-w-sm rounded-lg border border-slate-200 bg-white p-4 shadow-xl dark:border-slate-700 dark:bg-slate-900">
      <button aria-label="Close" onClick={onClose} className="absolute right-2 top-2 rounded p-1 hover:bg-slate-100 dark:hover:bg-slate-800"><X className="h-4 w-4" /></button>
      <div className="flex gap-3 pr-6">
        <Icon className={`mt-0.5 h-5 w-5 shrink-0 ${color}`} />
        <div>
          <p className="font-semibold text-slate-950 dark:text-white">{toast.title}</p>
          {toast.body && <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">{toast.body}</p>}
        </div>
      </div>
    </div>
  );
}

export function ConfirmDialog({ open, title, body, confirmLabel = 'Confirm', onConfirm, onCancel }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-40 grid place-items-center bg-slate-950/50 p-4">
      <Card className="w-full max-w-md bg-white dark:bg-slate-900">
        <h2 className="text-lg font-semibold text-slate-950 dark:text-white">{title}</h2>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">{body}</p>
        <div className="mt-5 flex justify-end gap-2">
          <Button variant="secondary" onClick={onCancel}>Cancel</Button>
          <Button variant="danger" onClick={onConfirm}>{confirmLabel}</Button>
        </div>
      </Card>
    </div>
  );
}
