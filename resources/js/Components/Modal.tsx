import { useEffect, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { cn } from '@/lib/format';
import Icon from './Icon';

interface Props {
    open: boolean;
    onClose: () => void;
    title: ReactNode;
    children: ReactNode;
    size?: 'sm' | 'md' | 'lg';
}

export default function Modal({ open, onClose, title, children, size = 'md' }: Props) {
    useEffect(() => {
        if (!open) return;
        const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
        document.addEventListener('keydown', onKey);
        document.body.style.overflow = 'hidden';
        return () => {
            document.removeEventListener('keydown', onKey);
            document.body.style.overflow = '';
        };
    }, [open, onClose]);

    if (!open) return null;

    const widths = { sm: 'max-w-sm', md: 'max-w-lg', lg: 'max-w-2xl' };

    return createPortal(
        <div className="fixed inset-0 z-50 flex items-end justify-center p-3 sm:items-center sm:p-6" role="dialog" aria-modal="true">
            <div className="absolute inset-0 bg-pink-950/20 backdrop-blur-[2px]" onClick={onClose} />
            <div className={cn('relative max-h-[92vh] w-full overflow-y-auto rounded-2xl border border-pink-100 bg-white shadow-xl', widths[size])}>
                <div className="sticky top-0 z-10 flex items-center justify-between border-b border-pink-100 bg-white px-5 py-4">
                    <h3 className="text-base font-semibold text-gray-800">{title}</h3>
                    <button type="button" onClick={onClose} className="rounded-lg p-1 text-gray-400 hover:bg-pink-50 hover:text-pink-600" aria-label="ปิด">
                        <Icon name="x" />
                    </button>
                </div>
                <div className="px-5 py-5">{children}</div>
            </div>
        </div>,
        document.body,
    );
}
