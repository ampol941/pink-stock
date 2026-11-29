import type { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode, SelectHTMLAttributes, TextareaHTMLAttributes } from 'react';
import { cn } from '@/lib/format';

type Variant = 'primary' | 'secondary' | 'danger' | 'ghost';

const variants: Record<Variant, string> = {
    primary: 'bg-pink-500 hover:bg-pink-600 text-white shadow-sm',
    secondary: 'bg-white border border-pink-200 text-pink-600 hover:bg-pink-50',
    danger: 'bg-red-500 hover:bg-red-600 text-white shadow-sm',
    ghost: 'text-gray-500 hover:bg-pink-50 hover:text-pink-600',
};

export function Button({ variant = 'primary', className, ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant }) {
    return (
        <button
            type="button"
            {...props}
            className={cn(
                'inline-flex items-center justify-center gap-1.5 rounded-lg px-4 py-2 text-sm font-medium transition focus:outline-none focus-visible:ring-2 focus-visible:ring-pink-300 disabled:cursor-not-allowed disabled:opacity-50',
                variants[variant],
                className,
            )}
        />
    );
}

export const inputClass =
    'block w-full rounded-lg border border-pink-200 bg-white px-3 py-2 text-sm text-gray-700 placeholder:text-gray-400 focus:border-pink-400 focus:ring-2 focus:ring-pink-200 focus:outline-none';

export function Field({ label, error, children, hint }: { label: string; error?: string; hint?: string; children: ReactNode }) {
    return (
        <label className="block">
            <span className="mb-1 block text-sm font-medium text-gray-600">{label}</span>
            {children}
            {hint && !error && <span className="mt-1 block text-xs text-gray-400">{hint}</span>}
            {error && <span className="mt-1 block text-xs text-red-500">{error}</span>}
        </label>
    );
}

export const Input = ({ className, ...p }: InputHTMLAttributes<HTMLInputElement>) => <input {...p} className={cn(inputClass, className)} />;
export const Select = ({ className, ...p }: SelectHTMLAttributes<HTMLSelectElement>) => <select {...p} className={cn(inputClass, 'pr-8', className)} />;
export const Textarea = ({ className, ...p }: TextareaHTMLAttributes<HTMLTextAreaElement>) => <textarea {...p} className={cn(inputClass, className)} />;

export function Card({ className, children }: { className?: string; children: ReactNode }) {
    return <div className={cn('rounded-xl border border-pink-100 bg-white shadow-sm', className)}>{children}</div>;
}

/** Wrapper that makes wide tables scroll horizontally on mobile. */
export function TableWrap({ children }: { children: ReactNode }) {
    return (
        <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-pink-100 text-sm">{children}</table>
        </div>
    );
}

export const Th = ({ children, className }: { children?: ReactNode; className?: string }) => (
    <th className={cn('bg-pink-50/70 px-4 py-3 text-left text-xs font-semibold tracking-wide whitespace-nowrap text-pink-700 uppercase', className)}>{children}</th>
);
export const Td = ({ children, className }: { children?: ReactNode; className?: string }) => (
    <td className={cn('px-4 py-3 align-middle', className)}>{children}</td>
);

export function Badge({ tone = 'pink', children }: { tone?: 'pink' | 'red' | 'orange' | 'green' | 'blue' | 'gray'; children: ReactNode }) {
    const tones = {
        pink: 'bg-pink-100 text-pink-700 ring-pink-200',
        red: 'bg-red-50 text-red-600 ring-red-200',
        orange: 'bg-orange-50 text-orange-600 ring-orange-200',
        green: 'bg-emerald-50 text-emerald-600 ring-emerald-200',
        blue: 'bg-sky-50 text-sky-600 ring-sky-200',
        gray: 'bg-gray-100 text-gray-600 ring-gray-200',
    };
    return <span className={cn('inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium whitespace-nowrap ring-1 ring-inset', tones[tone])}>{children}</span>;
}
