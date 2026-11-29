import { Link } from '@inertiajs/react';
import type { Paginated } from '@/types';
import { cn } from '@/lib/format';

export default function Pagination<T>({ page }: { page: Paginated<T> }) {
    if (page.last_page <= 1) {
        return page.total > 0 ? <p className="px-4 py-3 text-xs text-gray-400">ทั้งหมด {page.total} รายการ</p> : null;
    }

    const label = (l: string) => l.replace('&laquo; Previous', '‹').replace('Next &raquo;', '›').replace(/&laquo;|&raquo;/g, '');

    return (
        <div className="flex flex-col items-center justify-between gap-3 border-t border-pink-100 px-4 py-3 sm:flex-row">
            <p className="text-xs text-gray-500">
                แสดง {page.from}–{page.to} จาก {page.total} รายการ
            </p>
            <nav className="flex flex-wrap gap-1">
                {page.links.map((l, i) =>
                    l.url ? (
                        <Link
                            key={i}
                            href={l.url}
                            preserveScroll
                            preserveState
                            className={cn(
                                'min-w-8 rounded-lg px-2.5 py-1 text-center text-sm',
                                l.active ? 'bg-pink-500 text-white' : 'text-gray-600 hover:bg-pink-50 hover:text-pink-600',
                            )}
                        >
                            {label(l.label)}
                        </Link>
                    ) : (
                        <span key={i} className="min-w-8 px-2.5 py-1 text-center text-sm text-gray-300">
                            {label(l.label)}
                        </span>
                    ),
                )}
            </nav>
        </div>
    );
}
