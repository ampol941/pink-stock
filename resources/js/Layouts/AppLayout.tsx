import { Head, Link, router, usePage } from '@inertiajs/react';
import { useState, type ReactNode } from 'react';
import FlashToast from '@/Components/FlashToast';
import Icon from '@/Components/Icon';
import { Badge } from '@/Components/ui';
import { cn } from '@/lib/format';
import { useAuth } from '@/lib/useAuth';

interface NavItem {
    href: string;
    label: string;
    match: (url: string) => boolean;
    adminOnly?: boolean;
}

const nav: NavItem[] = [
    { href: '/', label: 'แดชบอร์ด / สินค้า', match: (u) => u === '/' || u.startsWith('/?') || u.startsWith('/products/') },
    { href: '/qr-labels', label: 'พิมพ์ QR', match: (u) => u.startsWith('/qr-labels') },
    { href: '/categories', label: 'หมวดหมู่', match: (u) => u.startsWith('/categories'), adminOnly: true },
    { href: '/history', label: 'ประวัติสต็อก', match: (u) => u.startsWith('/history'), adminOnly: true },
    { href: '/feedback', label: 'รีวิวเว็บไซต์', match: (u) => u.startsWith('/feedback') },
];

export default function AppLayout({ title, actions, children }: { title: string; actions?: ReactNode; children: ReactNode }) {
    const { url } = usePage();
    const { user, isAdmin } = useAuth();
    const [open, setOpen] = useState(false);
    const items = nav.filter((n) => !n.adminOnly || isAdmin);

    const logout = () => router.post('/logout');

    const linkClass = (active: boolean) =>
        cn('rounded-lg px-3 py-2 text-sm font-medium transition', active ? 'bg-pink-500 text-white shadow-sm' : 'text-gray-600 hover:bg-pink-50 hover:text-pink-600');

    return (
        <div className="min-h-screen bg-pink-50/40">
            <Head title={title} />
            <FlashToast />

            <header className="sticky top-0 z-40 border-b print:hidden border-pink-100 bg-white/90 backdrop-blur">
                <div className="mx-auto flex h-16 max-w-7xl items-center gap-4 px-4 sm:px-6">
                    <Link href="/" className="flex items-center gap-2">
                        <span className="grid h-9 w-9 place-items-center rounded-xl bg-pink-500 text-white shadow-sm">
                            <Icon name="box" />
                        </span>
                        <span className="text-lg font-semibold text-gray-800">
                            Pink<span className="text-pink-500">Stock</span>
                        </span>
                    </Link>

                    <nav className="ml-6 hidden items-center gap-1 md:flex">
                        {items.map((n) => (
                            <Link key={n.href} href={n.href} className={linkClass(n.match(url))}>
                                {n.label}
                            </Link>
                        ))}
                    </nav>

                    <div className="ml-auto hidden items-center gap-3 md:flex">
                        <div className="text-right leading-tight">
                            <div className="text-sm font-medium text-gray-700">{user?.name}</div>
                            <div className="text-xs text-gray-400">@{user?.username}</div>
                        </div>
                        <Badge tone={isAdmin ? 'pink' : 'gray'}>{isAdmin ? 'Admin' : 'Staff'}</Badge>
                        <button onClick={logout} className="rounded-lg p-2 text-gray-400 hover:bg-pink-50 hover:text-pink-600" title="ออกจากระบบ">
                            <Icon name="logout" />
                        </button>
                    </div>

                    <button className="ml-auto rounded-lg p-2 text-gray-500 hover:bg-pink-50 md:hidden" onClick={() => setOpen((o) => !o)} aria-label="เมนู">
                        <Icon name={open ? 'x' : 'menu'} />
                    </button>
                </div>

                {open && (
                    <div className="border-t border-pink-100 bg-white px-4 py-3 md:hidden">
                        <div className="flex flex-col gap-1">
                            {items.map((n) => (
                                <Link key={n.href} href={n.href} className={linkClass(n.match(url))} onClick={() => setOpen(false)}>
                                    {n.label}
                                </Link>
                            ))}
                        </div>
                        <div className="mt-3 flex items-center justify-between border-t border-pink-100 pt-3">
                            <div className="flex items-center gap-2 text-sm">
                                <span className="font-medium text-gray-700">{user?.name}</span>
                                <Badge tone={isAdmin ? 'pink' : 'gray'}>{isAdmin ? 'Admin' : 'Staff'}</Badge>
                            </div>
                            <button onClick={logout} className="flex items-center gap-1 text-sm text-pink-600">
                                <Icon name="logout" className="h-4 w-4" /> ออกจากระบบ
                            </button>
                        </div>
                    </div>
                )}
            </header>

            <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8 print:max-w-none print:p-0">
                <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <h1 className="text-xl font-semibold text-gray-800 sm:text-2xl print:hidden">{title}</h1>
                    {actions && <div className="flex flex-wrap gap-2 print:hidden">{actions}</div>}
                </div>
                {children}
            </main>
        </div>
    );
}
