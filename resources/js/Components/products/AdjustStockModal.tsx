import { useForm } from '@inertiajs/react';
import type { FormEvent } from 'react';
import type { Product } from '@/types';
import { formatNumber } from '@/lib/format';
import Modal from '../Modal';
import { Button, Field, Input } from '../ui';
import ProductThumb from './ProductThumb';

interface Props {
    product: Product;
    type: 'IN' | 'OUT';
    onClose: () => void;
}

export default function AdjustStockModal({ product, type, onClose }: Props) {
    const form = useForm({ type, amount: '', note: '' });
    const isIn = type === 'IN';
    const amount = Number(form.data.amount) || 0;
    const after = product.quantity + (isIn ? amount : -amount);

    const submit = (e: FormEvent) => {
        e.preventDefault();
        form.post(`/products/${product.id}/adjust`, { preserveScroll: true, onSuccess: () => onClose() });
    };

    return (
        <Modal open onClose={onClose} title={isIn ? 'รับสินค้าเข้า (IN)' : 'เบิกสินค้าออก (OUT)'} size="sm">
            <form onSubmit={submit} className="space-y-4">
                <div className="flex items-center gap-3 rounded-xl bg-pink-50/70 p-3">
                    <ProductThumb product={product} />
                    <div className="min-w-0">
                        <div className="truncate font-medium text-gray-800">{product.name}</div>
                        <div className="text-xs text-gray-500">
                            {product.sku} · คงเหลือ <b className="text-gray-700">{formatNumber(product.quantity)}</b> ชิ้น
                        </div>
                    </div>
                </div>

                <Field label="จำนวน (ชิ้น)" error={form.errors.amount}>
                    <Input
                        type="number"
                        min="1"
                        max={isIn ? undefined : product.quantity}
                        step="1"
                        autoFocus
                        required
                        value={form.data.amount}
                        onChange={(e) => form.setData('amount', e.target.value)}
                    />
                </Field>
                <Field label="หมายเหตุ (ไม่บังคับ)" error={form.errors.note}>
                    <Input
                        value={form.data.note}
                        maxLength={255}
                        onChange={(e) => form.setData('note', e.target.value)}
                        placeholder={isIn ? 'เช่น รับจากซัพพลายเออร์' : 'เช่น เบิกให้แผนกบัญชี'}
                    />
                </Field>

                {amount > 0 && (
                    <p className={`text-sm ${after < 0 ? 'text-red-500' : 'text-gray-500'}`}>
                        คงเหลือหลังทำรายการ: <b>{formatNumber(after)}</b> ชิ้น {after < 0 && '(สต็อกไม่พอ)'}
                    </p>
                )}

                <div className="flex justify-end gap-2">
                    <Button variant="secondary" onClick={onClose}>
                        ยกเลิก
                    </Button>
                    <Button type="submit" variant={isIn ? 'primary' : 'danger'} disabled={form.processing || after < 0}>
                        {isIn ? 'ยืนยันรับเข้า' : 'ยืนยันเบิกออก'}
                    </Button>
                </div>
            </form>
        </Modal>
    );
}
