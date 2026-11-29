import { useForm } from '@inertiajs/react';
import { useEffect, useState, type FormEvent } from 'react';
import type { Category, Product } from '@/types';
import Icon from '../Icon';
import Modal from '../Modal';
import { Button, Field, Input, Select } from '../ui';

interface Props {
    open: boolean;
    product: Product | null; // null = create
    categories: Pick<Category, 'id' | 'name'>[];
    onClose: () => void;
}

interface FormShape {
    sku: string;
    name: string;
    category_id: string;
    price: string;
    quantity: string;
    min_stock: string;
    image: File | null;
    remove_image: boolean;
}

export default function ProductFormModal({ open, product, categories, onClose }: Props) {
    const editing = product !== null;

    const form = useForm<FormShape>({
        sku: product?.sku ?? '',
        name: product?.name ?? '',
        category_id: product ? String(product.category_id) : categories[0] ? String(categories[0].id) : '',
        price: product?.price ?? '',
        quantity: product ? String(product.quantity) : '0',
        min_stock: product ? String(product.min_stock) : '5',
        image: null,
        remove_image: false,
    });

    const [preview, setPreview] = useState<string | null>(product?.image_url ?? null);

    useEffect(() => {
        if (!form.data.image) return;
        const url = URL.createObjectURL(form.data.image);
        setPreview(url);
        return () => URL.revokeObjectURL(url);
    }, [form.data.image]);

    const submit = (e: FormEvent) => {
        e.preventDefault();
        const options = { forceFormData: true, preserveScroll: true, onSuccess: () => onClose() };
        if (editing) {
            // PHP can't parse multipart PUT bodies → POST + method spoofing.
            form.transform((d) => ({ ...d, _method: 'put' }));
            form.post(`/products/${product.id}`, options);
        } else {
            form.post('/products', options);
        }
    };

    const clearImage = () => {
        form.setData((d) => ({ ...d, image: null, remove_image: true }));
        setPreview(null);
    };

    const e = form.errors;

    return (
        <Modal open={open} onClose={onClose} title={editing ? `แก้ไขสินค้า · ${product.sku}` : 'เพิ่มสินค้าใหม่'} size="lg">
            <form onSubmit={submit} className="space-y-4">
                <div className="flex flex-col gap-4 sm:flex-row">
                    <div className="flex flex-col items-center gap-2 sm:w-40">
                        {preview ? (
                            <img src={preview} alt="" className="h-32 w-32 rounded-xl border border-pink-100 object-cover" />
                        ) : (
                            <div className="grid h-32 w-32 place-items-center rounded-xl border-2 border-dashed border-pink-200 bg-pink-50 text-pink-300">
                                <Icon name="image" className="h-8 w-8" />
                            </div>
                        )}
                        <label className="cursor-pointer text-sm font-medium text-pink-600 hover:text-pink-700">
                            {preview ? 'เปลี่ยนรูป' : 'อัปโหลดรูป'}
                            <input
                                type="file"
                                accept="image/png,image/jpeg,image/webp,image/gif"
                                className="hidden"
                                onChange={(ev) => {
                                    const file = ev.target.files?.[0] ?? null;
                                    form.setData((d) => ({ ...d, image: file, remove_image: false }));
                                    ev.target.value = '';
                                }}
                            />
                        </label>
                        {preview && (
                            <button type="button" onClick={clearImage} className="text-xs text-gray-400 hover:text-red-500">
                                ลบรูป
                            </button>
                        )}
                        {e.image && <p className="text-center text-xs text-red-500">{e.image}</p>}
                        <p className="text-center text-[11px] text-gray-400">JPG, PNG, WEBP ≤ 2MB</p>
                    </div>

                    <div className="grid flex-1 grid-cols-1 gap-4 sm:grid-cols-2">
                        <Field label="รหัส SKU" error={e.sku}>
                            <Input value={form.data.sku} onChange={(ev) => form.setData('sku', ev.target.value)} placeholder="เช่น STA-003" />
                        </Field>
                        <Field label="หมวดหมู่" error={e.category_id}>
                            <Select value={form.data.category_id} onChange={(ev) => form.setData('category_id', ev.target.value)}>
                                {categories.length === 0 && <option value="">— ยังไม่มีหมวดหมู่ —</option>}
                                {categories.map((c) => (
                                    <option key={c.id} value={c.id}>
                                        {c.name}
                                    </option>
                                ))}
                            </Select>
                        </Field>
                        <div className="sm:col-span-2">
                            <Field label="ชื่อสินค้า" error={e.name}>
                                <Input value={form.data.name} onChange={(ev) => form.setData('name', ev.target.value)} />
                            </Field>
                        </div>
                        <Field label="ราคา (บาท)" error={e.price}>
                            <Input type="number" min="0" step="0.01" value={form.data.price} onChange={(ev) => form.setData('price', ev.target.value)} />
                        </Field>
                        <Field label="จำนวนคงเหลือ" error={e.quantity} hint={editing ? 'การแก้ไขจำนวนจะถูกบันทึกเป็นประวัติ EDIT' : undefined}>
                            <Input type="number" min="0" step="1" value={form.data.quantity} onChange={(ev) => form.setData('quantity', ev.target.value)} />
                        </Field>
                        <Field label="สต็อกขั้นต่ำ (แจ้งเตือน)" error={e.min_stock}>
                            <Input type="number" min="0" step="1" value={form.data.min_stock} onChange={(ev) => form.setData('min_stock', ev.target.value)} />
                        </Field>
                    </div>
                </div>

                {form.progress && (
                    <div className="h-1.5 overflow-hidden rounded-full bg-pink-100">
                        <div className="h-full bg-pink-500 transition-all" style={{ width: `${form.progress.percentage ?? 0}%` }} />
                    </div>
                )}

                <div className="flex justify-end gap-2 border-t border-pink-100 pt-4">
                    <Button variant="secondary" onClick={onClose}>
                        ยกเลิก
                    </Button>
                    <Button type="submit" disabled={form.processing}>
                        {form.processing ? 'กำลังบันทึก…' : editing ? 'บันทึกการแก้ไข' : 'เพิ่มสินค้า'}
                    </Button>
                </div>
            </form>
        </Modal>
    );
}
