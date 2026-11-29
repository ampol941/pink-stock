import { router, useForm } from '@inertiajs/react';
import { useState, type FormEvent } from 'react';
import ConfirmModal from '@/Components/ConfirmModal';
import Icon from '@/Components/Icon';
import Modal from '@/Components/Modal';
import { Badge, Button, Card, Field, Input, TableWrap, Td, Textarea, Th } from '@/Components/ui';
import AppLayout from '@/Layouts/AppLayout';
import { formatDateTime } from '@/lib/format';
import type { Category } from '@/types';

type Row = Category & { products_count: number; updated_at: string };

function CategoryForm({ category, onClose }: { category: Row | null; onClose: () => void }) {
    const form = useForm({ name: category?.name ?? '', description: category?.description ?? '' });

    const submit = (e: FormEvent) => {
        e.preventDefault();
        const opts = { preserveScroll: true, onSuccess: () => onClose() };
        if (category) form.put(`/categories/${category.id}`, opts);
        else form.post('/categories', opts);
    };

    return (
        <Modal open onClose={onClose} title={category ? 'แก้ไขหมวดหมู่' : 'เพิ่มหมวดหมู่'}>
            <form onSubmit={submit} className="space-y-4">
                <Field label="ชื่อหมวดหมู่" error={form.errors.name}>
                    <Input autoFocus value={form.data.name} onChange={(e) => form.setData('name', e.target.value)} />
                </Field>
                <Field label="คำอธิบาย (ไม่บังคับ)" error={form.errors.description}>
                    <Textarea rows={3} value={form.data.description} onChange={(e) => form.setData('description', e.target.value)} />
                </Field>
                <div className="flex justify-end gap-2">
                    <Button variant="secondary" onClick={onClose}>
                        ยกเลิก
                    </Button>
                    <Button type="submit" disabled={form.processing}>
                        บันทึก
                    </Button>
                </div>
            </form>
        </Modal>
    );
}

export default function CategoriesIndex({ categories }: { categories: Row[] }) {
    const [editing, setEditing] = useState<Row | null | undefined>(undefined); // undefined = closed, null = create
    const [deleting, setDeleting] = useState<Row | null>(null);
    const [busy, setBusy] = useState(false);

    const confirmDelete = () => {
        if (!deleting) return;
        router.delete(`/categories/${deleting.id}`, {
            preserveScroll: true,
            onStart: () => setBusy(true),
            onFinish: () => {
                setBusy(false);
                setDeleting(null);
            },
        });
    };

    return (
        <AppLayout
            title="จัดการหมวดหมู่"
            actions={
                <Button onClick={() => setEditing(null)}>
                    <Icon name="plus" className="h-4 w-4" /> เพิ่มหมวดหมู่
                </Button>
            }
        >
            <Card className="overflow-hidden">
                <TableWrap>
                    <thead>
                        <tr>
                            <Th>ชื่อหมวดหมู่</Th>
                            <Th>คำอธิบาย</Th>
                            <Th className="text-center">จำนวนสินค้า</Th>
                            <Th>อัปเดตล่าสุด</Th>
                            <Th className="text-right">จัดการ</Th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-pink-50">
                        {categories.map((c) => (
                            <tr key={c.id} className="hover:bg-pink-50/40">
                                <Td>
                                    <Badge>{c.name}</Badge>
                                </Td>
                                <Td className="min-w-56 text-gray-500">{c.description || <span className="text-gray-300">—</span>}</Td>
                                <Td className="text-center font-medium">{c.products_count}</Td>
                                <Td className="whitespace-nowrap text-gray-500">{formatDateTime(c.updated_at)}</Td>
                                <Td>
                                    <div className="flex justify-end gap-1">
                                        <button onClick={() => setEditing(c)} className="rounded-lg p-2 text-gray-400 hover:bg-pink-50 hover:text-pink-600" title="แก้ไข">
                                            <Icon name="edit" className="h-4 w-4" />
                                        </button>
                                        <button onClick={() => setDeleting(c)} className="rounded-lg p-2 text-gray-400 hover:bg-red-50 hover:text-red-500" title="ลบ">
                                            <Icon name="trash" className="h-4 w-4" />
                                        </button>
                                    </div>
                                </Td>
                            </tr>
                        ))}
                        {categories.length === 0 && (
                            <tr>
                                <td colSpan={5} className="px-4 py-12 text-center text-gray-500">
                                    ยังไม่มีหมวดหมู่
                                </td>
                            </tr>
                        )}
                    </tbody>
                </TableWrap>
            </Card>

            {editing !== undefined && <CategoryForm key={editing?.id ?? 'new'} category={editing} onClose={() => setEditing(undefined)} />}
            <ConfirmModal
                open={deleting !== null}
                title="ยืนยันการลบหมวดหมู่"
                message={
                    <>
                        ต้องการลบหมวดหมู่ <b>{deleting?.name}</b> ใช่หรือไม่?
                        {deleting && deleting.products_count > 0 && (
                            <p className="mt-2 rounded-lg bg-red-50 p-3 text-red-600">
                                ⚠️ สินค้าในหมวดนี้ {deleting.products_count} รายการ (และประวัติสต็อก) จะถูกลบไปด้วย
                            </p>
                        )}
                    </>
                }
                processing={busy}
                onConfirm={confirmDelete}
                onClose={() => setDeleting(null)}
            />
        </AppLayout>
    );
}
