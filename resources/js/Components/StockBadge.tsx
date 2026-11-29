import type { StockStatus } from '@/types';
import { Badge } from './ui';

const map: Record<StockStatus, { label: string; tone: 'red' | 'orange' | 'green'; dot: string }> = {
    out: { label: 'สินค้าหมด', tone: 'red', dot: 'bg-red-500' },
    low: { label: 'ใกล้หมด', tone: 'orange', dot: 'bg-orange-500' },
    normal: { label: 'ปกติ', tone: 'green', dot: 'bg-emerald-500' },
};

export default function StockBadge({ status }: { status: StockStatus }) {
    const s = map[status];
    return (
        <Badge tone={s.tone}>
            <span className={`mr-1.5 h-1.5 w-1.5 rounded-full ${s.dot}`} />
            {s.label}
        </Badge>
    );
}
