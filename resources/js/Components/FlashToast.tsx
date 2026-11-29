import { usePage } from '@inertiajs/react';
import { useEffect, useState } from 'react';
import type { SharedProps } from '@/types';
import Icon from './Icon';

export default function FlashToast() {
    const { flash } = usePage<SharedProps>().props;
    const [toast, setToast] = useState<{ type: 'success' | 'error'; msg: string } | null>(null);

    useEffect(() => {
        if (flash.success) setToast({ type: 'success', msg: flash.success });
        else if (flash.error) setToast({ type: 'error', msg: flash.error });
        else return;
        const t = setTimeout(() => setToast(null), 3500);
        return () => clearTimeout(t);
    }, [flash]);

    if (!toast) return null;

    const ok = toast.type === 'success';
    return (
        <div className="fixed top-4 right-4 left-4 z-[60] flex justify-center sm:left-auto sm:justify-end">
            <div className={`flex max-w-sm items-start gap-2 rounded-xl border bg-white px-4 py-3 text-sm shadow-lg ${ok ? 'border-pink-200 text-gray-700' : 'border-red-200 text-red-600'}`}>
                <span className={`mt-0.5 rounded-full p-0.5 ${ok ? 'bg-pink-500 text-white' : 'bg-red-500 text-white'}`}>
                    <Icon name={ok ? 'check' : 'x'} className="h-3.5 w-3.5" />
                </span>
                <span className="flex-1">{toast.msg}</span>
                <button onClick={() => setToast(null)} className="text-gray-300 hover:text-gray-500" aria-label="ปิด">
                    <Icon name="x" className="h-4 w-4" />
                </button>
            </div>
        </div>
    );
}
