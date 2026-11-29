import { Link, router } from '@inertiajs/react';
import { useEffect, useRef, useState } from 'react';
import ConfirmModal from '@/Components/ConfirmModal';
import Icon, { type IconName } from '@/Components/Icon';
import Pagination from '@/Components/Pagination';
import AdjustStockModal from '@/Components/products/AdjustStockModal';
import ProductFormModal from '@/Components/products/ProductFormModal';
import ProductThumb from '@/Components/products/ProductThumb';
import StockBadge from '@/Components/StockBadge';
import { Badge, Button, Card, Input, Select, TableWrap, Td, Th } from '@/Components/ui';
import AppLayout from '@/Layouts/AppLayout';
import { cn, formatDateTime, formatMoney, formatNumber, timeAgo } from '@/lib/format';
import { useAuth } from '@/lib/useAuth';
import type { Category, Paginated, Product } from '@/types';

interface Props {
    stats: { totalProducts: number; totalValue: number; totalCategories: number; lowStock: number };
    products: Paginated<Product>;
    categories: Pick<Category, 'id' | 'name'>[];
    filters: { search: string; category: string; status: string };
}

function StatCard({ icon, label, value, tone = 'pink' }: { icon: IconName; label: string; value: string; tone?: 'pink' | 'orange' }) {
    return (
        <Card className="flex items-center gap-4 p-5">
            <span className={cn('grid h-12 w-12 shrink-0 place-items-center rounded-xl', tone === 'pink' ? 'bg-pink-100 text-pink-600' : 'bg-orange-100 text-orange-600')}>
                <Icon name={icon} className="h-6 w-6" />
            </span>
            <div className="min-w-0">
                <p className="text-sm text-gray-500">{label}</p>
                <p className="truncate text-2xl font-semibold text-gray-800">{value}</p>
            </div>
        </Card>
    );
}

export default function Dashboard({ stats, products, categories, filters }: Props) {
    const { isAdmin } = useAuth();
    const [search, setSearch] = useState(filters.search);
    const [formOpen, setFormOpen] = useState(false);
    const [editing, setEditing] = useState<Product | null>(null);
    const [adjust, setAdjust] = useState<{ product: Product; type: 'IN' | 'OUT' } | null>(null);
    const [deleting, setDeleting] = useState<Product | null>(null);
    const [deleteBusy, setDeleteBusy] = useState(false);

    const applyFilters = (next: Partial<Props['filters']>) => {
        const params = { ...filters, search, ...next };
        const query = Object.fromEntries(Object.entries(params).filter(([, v]) => v !== ''));
        router.get('/', query, { preserveState: true, preserveScroll: true, replace: true });
    };

    // Real-time search (debounced 300ms); skip the first render.
    const first = useRef(true);
    useEffect(() => {
        if (first.current) {
            first.current = false;
            return;
        }
        const t = setTimeout(() => applyFilters({ search }), 300);
        return () => clearTimeout(t);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [search]);

    const openCreate = () => {
        setEditing(null);
        setFormOpen(true);
    };
    const openEdit = (p: Product) => {
        setEditing(p);
        setFormOpen(true);
    };

    const confirmDelete = () => {
        if (!deleting) return;
        router.delete(`/products/${deleting.id}`, {
            preserveScroll: true,
            onStart: () => setDeleteBusy(true),
            onFinish: () => {
                setDeleteBusy(false);
                setDeleting(null);
            },
        });
    };

    const hasFilters = filters.search || filters.category || filters.status;

    return (
        <AppLayout
            title="แดชบอร์ด"
            actions={
                isAdmin && (
                    <>
                        <a href="/products/export">
                            <Button variant="secondary">
                                <Icon name="download" className="h-4 w-4" /> Export CSV
                            </Button>
                        </a>
                        <Button onClick={openCreate}>
                            <Icon name="plus" className="h-4 w-4" /> เพิ่มสินค้า
                        </Button>
                    </>
                )
            }
        >
            {/* Summary cards */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <StatCard icon="box" label="สินค้าทั้งหมด" value={`${formatNumber(stats.totalProducts)} รายการ`} />
                <StatCard icon="cash" label="มูลค่าสต็อกรวม" value={formatMoney(stats.totalValue)} />
                <StatCard icon="tag" label="หมวดหมู่ทั้งหมด" value={`${formatNumber(stats.totalCategories)} หมวด`} />
                <StatCard icon="alert" label="ใกล้หมด / หมดสต็อก" value={`${formatNumber(stats.lowStock)} รายการ`} tone="orange" />
            </div>

            {/* Products table */}
            <Card className="mt-6 overflow-hidden">
                <div className="flex flex-col gap-3 border-b border-pink-100 p-4 lg:flex-row lg:items-center">
                    <h2 className="font-semibold text-gray-800">รายการสินค้า</h2>
                    <div className="flex flex-1 flex-col gap-2 sm:flex-row lg:justify-end">
                        <div className="relative sm:w-72">
                            <Icon name="search" className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-pink-300" />
                            <Input className="pl-9" placeholder="ค้นหาชื่อสินค้า หรือ SKU…" value={search} onChange={(e) => setSearch(e.target.value)} />
                        </div>
                        <Select className="sm:w-48" value={filters.category} onChange={(e) => applyFilters({ category: e.target.value })}>
                            <option value="">ทุกหมวดหมู่</option>
                            {categories.map((c) => (
                                <option key={c.id} value={c.id}>
                                    {c.name}
                                </option>
                            ))}
                        </Select>
                        <Select className="sm:w-48" value={filters.status} onChange={(e) => applyFilters({ status: e.target.value })}>
                            <option value="">ทุกสถานะ</option>
                            <option value="low">ใกล้หมด / หมด</option>
                            <option value="out">สินค้าหมด</option>
                            <option value="normal">ปกติ</option>
                        </Select>
                        {hasFilters && (
                            <Button
                                variant="ghost"
                                onClick={() => {
                                    setSearch('');
                                    router.get('/', {}, { preserveState: true, replace: true });
                                }}
                            >
                                ล้างตัวกรอง
                            </Button>
                        )}
                    </div>
                </div>

                <TableWrap>
                    <thead>
                        <tr>
                            <Th>สินค้า</Th>
                            <Th>SKU</Th>
                            <Th>หมวดหมู่</Th>
                            <Th className="text-right">ราคา</Th>
                            <Th className="text-right">คงเหลือ</Th>
                            <Th>สถานะ</Th>
                            <Th>อัปเดตล่าสุด</Th>
                            <Th className="text-center">ปรับสต็อก</Th>
                            {isAdmin && <Th className="text-right">จัดการ</Th>}
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-pink-50">
                        {products.data.map((p) => (
                            <tr key={p.id} className="hover:bg-pink-50/40">
                                <Td>
                                    <div className="flex min-w-48 items-center gap-3">
                                        <ProductThumb product={p} />
                                        <Link href={`/products/${p.id}`} className="font-medium text-gray-800 hover:text-pink-600 hover:underline">
                                            {p.name}
                                        </Link>
                                    </div>
                                </Td>
                                <Td className="font-mono text-xs whitespace-nowrap text-gray-500">{p.sku}</Td>
                                <Td>{p.category && <Badge>{p.category.name}</Badge>}</Td>
                                <Td className="text-right whitespace-nowrap">{formatMoney(p.price)}</Td>
                                <Td className="text-right whitespace-nowrap">
                                    <span className="font-semibold text-gray-800">{formatNumber(p.quantity)}</span>
                                    <span className="block text-[11px] text-gray-400">ขั้นต่ำ {p.min_stock}</span>
                                </Td>
                                <Td>
                                    <StockBadge status={p.stock_status} />
                                </Td>
                                <Td className="whitespace-nowrap">
                                    <span className="block text-gray-600">{formatDateTime(p.updated_at)}</span>
                                    <span className="text-xs text-gray-400">{timeAgo(p.updated_at)}</span>
                                </Td>
                                <Td>
                                    <div className="flex justify-center gap-1.5">
                                        <button
                                            onClick={() => setAdjust({ product: p, type: 'IN' })}
                                            className="grid h-8 w-8 place-items-center rounded-lg bg-pink-500 text-white shadow-sm hover:bg-pink-600"
                                            title="รับเข้า (IN)"
                                        >
                                            <Icon name="plus" className="h-4 w-4" />
                                        </button>
                                        <button
                                            onClick={() => setAdjust({ product: p, type: 'OUT' })}
                                            disabled={p.quantity === 0}
                                            className="grid h-8 w-8 place-items-center rounded-lg border border-pink-200 bg-white text-pink-600 hover:bg-pink-50 disabled:cursor-not-allowed disabled:opacity-40"
                                            title="เบิกออก (OUT)"
                                        >
                                            <Icon name="minus" className="h-4 w-4" />
                                        </button>
                                    </div>
                                </Td>
                                {isAdmin && (
                                    <Td>
                                        <div className="flex justify-end gap-1">
                                            <button onClick={() => openEdit(p)} className="rounded-lg p-2 text-gray-400 hover:bg-pink-50 hover:text-pink-600" title="แก้ไข">
                                                <Icon name="edit" className="h-4 w-4" />
                                            </button>
                                            <button onClick={() => setDeleting(p)} className="rounded-lg p-2 text-gray-400 hover:bg-red-50 hover:text-red-500" title="ลบ">
                                                <Icon name="trash" className="h-4 w-4" />
                                            </button>
                                        </div>
                                    </Td>
                                )}
                            </tr>
                        ))}
                        {products.data.length === 0 && (
                            <tr>
                                <td colSpan={isAdmin ? 9 : 8} className="px-4 py-14 text-center">
                                    <div className="mx-auto mb-3 grid h-14 w-14 place-items-center rounded-full bg-pink-50 text-pink-300">
                                        <Icon name="box" className="h-7 w-7" />
                                    </div>
                                    <p className="text-gray-500">{hasFilters ? 'ไม่พบสินค้าที่ตรงกับเงื่อนไข' : 'ยังไม่มีสินค้า'}</p>
                                </td>
                            </tr>
                        )}
                    </tbody>
                </TableWrap>
                <Pagination page={products} />
            </Card>

            {formOpen && (
                <ProductFormModal key={editing?.id ?? 'new'} open product={editing} categories={categories} onClose={() => setFormOpen(false)} />
            )}
            {adjust && <AdjustStockModal key={`${adjust.product.id}-${adjust.type}`} product={adjust.product} type={adjust.type} onClose={() => setAdjust(null)} />}
            <ConfirmModal
                open={deleting !== null}
                title="ยืนยันการลบสินค้า"
                message={
                    <>
                        ต้องการลบ <b>{deleting?.name}</b> ({deleting?.sku}) ใช่หรือไม่? ประวัติสต็อกของสินค้านี้จะถูกลบด้วย
                    </>
                }
                processing={deleteBusy}
                onConfirm={confirmDelete}
                onClose={() => setDeleting(null)}
            />
        </AppLayout>
    );
}
