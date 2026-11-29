import { Link } from '@inertiajs/react';
import QRCode from 'qrcode';
import { useState } from 'react';
import Icon from '@/Components/Icon';
import AdjustStockModal from '@/Components/products/AdjustStockModal';
import QrCode, { productUrl } from '@/Components/QrCode';
import StockBadge from '@/Components/StockBadge';
import { Badge, Button, Card } from '@/Components/ui';
import AppLayout from '@/Layouts/AppLayout';
import { formatDateTime, formatMoney, formatNumber } from '@/lib/format';
import type { Product } from '@/types';

export default function ProductShow({ product }: { product: Product }) {
    const [adjust, setAdjust] = useState<'IN' | 'OUT' | null>(null);

    const downloadQr = async () => {
        const url = await QRCode.toDataURL(productUrl(product.id), { width: 600, margin: 2, color: { dark: '#500724', light: '#ffffff' } });
        const a = document.createElement('a');
        a.href = url;
        a.download = `QR-${product.sku}.png`;
        a.click();
    };

    return (
        <AppLayout
            title={product.name}
            actions={
                <Link href="/">
                    <Button variant="secondary">‹ กลับหน้ารายการสินค้า</Button>
                </Link>
            }
        >
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
                {/* Product info */}
                <Card className="overflow-hidden lg:col-span-2">
                    <div className="grid grid-cols-1 sm:grid-cols-2">
                        {product.image_url ? (
                            <img src={product.image_url} alt={product.name} className="aspect-square w-full object-cover" />
                        ) : (
                            <div className="grid aspect-square w-full place-items-center bg-pink-50 text-pink-200">
                                <Icon name="image" className="h-20 w-20" />
                            </div>
                        )}
                        <div className="flex flex-col gap-4 p-5 sm:p-6">
                            <div className="flex flex-wrap items-center gap-2">
                                <span className="font-mono text-xs text-gray-400">{product.sku}</span>
                                {product.category && <Badge>{product.category.name}</Badge>}
                                <StockBadge status={product.stock_status} />
                            </div>
                            <div className="text-3xl font-semibold text-pink-600">{formatMoney(product.price)}</div>
                            <div className="grid grid-cols-2 gap-3 rounded-xl bg-pink-50/70 p-3 text-sm">
                                <div>
                                    <div className="text-gray-500">คงเหลือ</div>
                                    <div className="text-lg font-semibold text-gray-800">{formatNumber(product.quantity)} ชิ้น</div>
                                </div>
                                <div>
                                    <div className="text-gray-500">สต็อกขั้นต่ำ</div>
                                    <div className="text-lg font-semibold text-gray-800">{formatNumber(product.min_stock)} ชิ้น</div>
                                </div>
                                <div className="col-span-2">
                                    <div className="text-gray-500">มูลค่ารวม</div>
                                    <div className="text-lg font-semibold text-gray-800">{formatMoney(Number(product.price) * product.quantity)}</div>
                                </div>
                            </div>
                            <div className="mt-auto flex gap-2">
                                <Button className="flex-1" onClick={() => setAdjust('IN')}>
                                    <Icon name="plus" className="h-4 w-4" /> รับเข้า
                                </Button>
                                <Button className="flex-1" variant="secondary" disabled={product.quantity === 0} onClick={() => setAdjust('OUT')}>
                                    <Icon name="minus" className="h-4 w-4" /> เบิกออก
                                </Button>
                            </div>
                            <p className="text-xs text-gray-400">อัปเดตล่าสุด {formatDateTime(product.updated_at)}</p>
                        </div>
                    </div>
                </Card>

                {/* QR */}
                <Card className="p-5 text-center">
                    <h2 className="mb-3 font-semibold text-gray-800">QR Code สินค้านี้</h2>
                    <QrCode text={productUrl(product.id)} size={200} className="mx-auto rounded-lg border border-pink-100" />
                    <p className="mt-2 text-xs break-all text-gray-400">{productUrl(product.id)}</p>
                    <div className="mt-3 flex justify-center gap-2">
                        <Button variant="secondary" onClick={downloadQr}>
                            <Icon name="download" className="h-4 w-4" /> ดาวน์โหลด PNG
                        </Button>
                        <Link href={`/qr-labels?product=${product.id}`}>
                            <Button variant="ghost">พิมพ์ฉลาก</Button>
                        </Link>
                    </div>
                </Card>
            </div>

            {adjust && <AdjustStockModal product={product} type={adjust} onClose={() => setAdjust(null)} />}
        </AppLayout>
    );
}
