import { router } from '@inertiajs/react';
import { useEffect, useRef, useState } from 'react';
import Icon from '@/Components/Icon';
import Pagination from '@/Components/Pagination';
import { Badge, Card, Input, Select, TableWrap, Td, Th } from '@/Components/ui';
import AppLayout from '@/Layouts/AppLayout';
import { formatDateTime, formatNumber, timeAgo } from '@/lib/format';
import type { ActionType, Paginated, StockLog } from '@/types';

const typeMeta: Record<ActionType, { label: string; tone: 'green' | 'red' | 'blue' }> = {
    IN: { label: 'IN · รับเข้า', tone: 'green' },
    OUT: { label: 'OUT · เบิกออก', tone: 'red' },
    EDIT: { label: 'EDIT · แก้ไข', tone: 'blue' },
};

function amountText(log: StockLog) {
    if (log.action_type === 'IN') return { text: `+${formatNumber(log.amount)}`, cls: 'text-emerald-600' };
    if (log.action_type === 'OUT') return { text: `−${formatNumber(log.amount)}`, cls: 'text-red-500' };
    return { text: log.amount > 0 ? `+${formatNumber(log.amount)}` : `−${formatNumber(Math.abs(log.amount))}`, cls: 'text-sky-600' };
}

export default function HistoryIndex({ logs, filters }: { logs: Paginated<StockLog>; filters: { type: string; search: string } }) {
    const [search, setSearch] = useState(filters.search);

    const apply = (next: Partial<typeof filters>) => {
        const q = Object.fromEntries(Object.entries({ ...filters, search, ...next }).filter(([, v]) => v !== ''));
        router.get('/history', q, { preserveState: true, preserveScroll: true, replace: true });
    };

    const first = useRef(true);
    useEffect(() => {
        if (first.current) {
            first.current = false;
            return;
        }
        const t = setTimeout(() => apply({ search }), 300);
        return () => clearTimeout(t);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [search]);

    return (
        <AppLayout title="ประวัติการเคลื่อนไหวสต็อก">
            <Card className="overflow-hidden">
                <div className="flex flex-col gap-2 border-b border-pink-100 p-4 sm:flex-row sm:justify-end">
                    <div className="relative sm:w-72">
                        <Icon name="search" className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-pink-300" />
                        <Input className="pl-9" placeholder="ค้นหาชื่อสินค้า หรือ SKU…" value={search} onChange={(e) => setSearch(e.target.value)} />
                    </div>
                    <Select className="sm:w-48" value={filters.type} onChange={(e) => apply({ type: e.target.value })}>
                        <option value="">ทุกประเภท</option>
                        <option value="IN">IN · รับเข้า</option>
                        <option value="OUT">OUT · เบิกออก</option>
                        <option value="EDIT">EDIT · แก้ไข</option>
                    </Select>
                </div>
                <TableWrap>
                    <thead>
                        <tr>
                            <Th>เวลาที่ทำรายการ</Th>
                            <Th>สินค้า</Th>
                            <Th>ประเภท</Th>
                            <Th className="text-right">จำนวน</Th>
                            <Th>หมายเหตุ</Th>
                            <Th>ผู้ทำรายการ</Th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-pink-50">
                        {logs.data.map((log) => {
                            const amt = amountText(log);
                            return (
                                <tr key={log.id} className="hover:bg-pink-50/40">
                                    <Td className="whitespace-nowrap">
                                        <span className="block text-gray-700">{formatDateTime(log.created_at)}</span>
                                        <span className="text-xs text-gray-400">{timeAgo(log.created_at)}</span>
                                    </Td>
                                    <Td className="min-w-48">
                                        <span className="block font-medium text-gray-800">{log.product?.name ?? '—'}</span>
                                        <span className="font-mono text-xs text-gray-400">{log.product?.sku}</span>
                                    </Td>
                                    <Td>
                                        <Badge tone={typeMeta[log.action_type].tone}>{typeMeta[log.action_type].label}</Badge>
                                    </Td>
                                    <Td className={`text-right font-semibold whitespace-nowrap ${amt.cls}`}>{amt.text}</Td>
                                    <Td className="min-w-48 text-gray-500">{log.note || <span className="text-gray-300">—</span>}</Td>
                                    <Td className="whitespace-nowrap">{log.user?.name ?? '—'}</Td>
                                </tr>
                            );
                        })}
                        {logs.data.length === 0 && (
                            <tr>
                                <td colSpan={6} className="px-4 py-12 text-center text-gray-500">
                                    ไม่พบประวัติการเคลื่อนไหว
                                </td>
                            </tr>
                        )}
                    </tbody>
                </TableWrap>
                <Pagination page={logs} />
            </Card>
        </AppLayout>
    );
}
