const money = new Intl.NumberFormat('th-TH', { style: 'currency', currency: 'THB', minimumFractionDigits: 2 });
const number = new Intl.NumberFormat('th-TH');
const dateTime = new Intl.DateTimeFormat('th-TH', { dateStyle: 'medium', timeStyle: 'short' });
const relative = new Intl.RelativeTimeFormat('th', { numeric: 'auto' });

export const formatMoney = (v: number | string) => money.format(Number(v));
export const formatNumber = (v: number | string) => number.format(Number(v));
export const formatDateTime = (iso: string) => dateTime.format(new Date(iso));

/** e.g. "2 ชั่วโมงที่แล้ว", "เมื่อวาน" */
export function timeAgo(iso: string): string {
    const diff = (new Date(iso).getTime() - Date.now()) / 1000;
    const units: [Intl.RelativeTimeFormatUnit, number][] = [
        ['year', 31536000],
        ['month', 2592000],
        ['week', 604800],
        ['day', 86400],
        ['hour', 3600],
        ['minute', 60],
    ];
    for (const [unit, secs] of units) {
        if (Math.abs(diff) >= secs) return relative.format(Math.round(diff / secs), unit);
    }
    return 'เมื่อสักครู่';
}

export const cn = (...classes: (string | false | null | undefined)[]) => classes.filter(Boolean).join(' ');
