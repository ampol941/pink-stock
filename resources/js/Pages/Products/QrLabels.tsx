import { router, usePage } from '@inertiajs/react';
import Icon from '@/Components/Icon';
import QrCode, { productUrl } from '@/Components/QrCode';
import { Button, Card, Select } from '@/Components/ui';
import AppLayout from '@/Layouts/AppLayout';
import { formatMoney } from '@/lib/format';
import type { Product } from '@/types';

type LabelProduct = Pick<Product, 'id' | 'sku' | 'name' | 'price' | 'category'>;

export default function QrLabels({ products }: { products: LabelProduct[] }) {
    const { url } = usePage();
    const selected = new URLSearchParams(url.split('?')[1] ?? '').get('product') ?? '';
    const list = selected ? products.filter((p) => String(p.id) === selected) : products;

    return (
        <AppLayout
            title="พิมพ์ฉลาก QR Code"
            actions={
                <Button onClick={() => window.print()}>
                    <Icon name="download" className="h-4 w-4" /> พิมพ์ / บันทึก PDF
                </Button>
            }
        >
            <Card className="mb-6 p-4 print:hidden">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                    <Select
                        className="sm:w-80"
                        value={selected}
                        onChange={(e) => router.get('/qr-labels', e.target.value ? { product: e.target.value } : {}, { preserveState: true, replace: true })}
                    >
                        <option value="">ทุกสินค้า ({products.length} รายการ)</option>
                        {products.map((p) => (
                            <option key={p.id} value={p.id}>
                                {p.sku} · {p.name}
                            </option>
                        ))}
                    </Select>
                    <p className="text-sm text-gray-500">
                        สแกนแล้วจะเปิดหน้าสินค้าที่ <span className="font-mono text-pink-600">{window.location.origin}</span>
                    </p>
                </div>
                <p className="mt-2 text-xs text-orange-600">
                    ⚠️ QR จะชี้ไปยังโดเมนที่เปิดหน้านี้อยู่ หากใช้ลิงก์ชั่วคราว (trycloudflare) แล้วลิงก์เปลี่ยน ต้องพิมพ์ฉลากใหม่
                </p>
            </Card>

            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 print:grid-cols-3 print:gap-3">
                {list.map((p) => (
                    <div key={p.id} className="flex break-inside-avoid flex-col items-center rounded-xl border-2 border-dashed border-pink-200 bg-white p-3 text-center">
                        <QrCode text={productUrl(p.id)} size={140} />
                        <div className="mt-2 line-clamp-2 text-sm font-semibold text-gray-800">{p.name}</div>
                        <div className="font-mono text-xs text-gray-500">{p.sku}</div>
                        <div className="text-sm font-medium text-pink-600">{formatMoney(p.price)}</div>
                    </div>
                ))}
            </div>
        </AppLayout>
    );
}
