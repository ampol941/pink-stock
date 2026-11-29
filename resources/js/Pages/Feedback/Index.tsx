import { router, useForm } from '@inertiajs/react';
import { useState, type FormEvent } from 'react';
import ConfirmModal from '@/Components/ConfirmModal';
import Icon from '@/Components/Icon';
import Pagination from '@/Components/Pagination';
import { StarInput, Stars } from '@/Components/StarRating';
import { Badge, Button, Card, Field, Textarea } from '@/Components/ui';
import AppLayout from '@/Layouts/AppLayout';
import { formatDateTime, timeAgo } from '@/lib/format';
import { useAuth } from '@/lib/useAuth';
import type { Paginated, SiteReview } from '@/types';

interface Props {
    summary: { average: number; total: number; distribution: { star: number; count: number }[] };
    reviews: Paginated<SiteReview>;
    myReview: SiteReview | null;
}

function ReviewForm({ myReview }: { myReview: SiteReview | null }) {
    const form = useForm({ rating: myReview?.rating ?? 0, comment: myReview?.comment ?? '' });

    const submit = (e: FormEvent) => {
        e.preventDefault();
        form.post('/feedback', { preserveScroll: true });
    };

    return (
        <form onSubmit={submit} className="space-y-4">
            <div>
                <StarInput value={form.data.rating} onChange={(v) => form.setData('rating', v)} />
                {form.errors.rating && <p className="mt-1 text-xs text-red-500">{form.errors.rating}</p>}
            </div>
            <Field label="ความคิดเห็น / ข้อเสนอแนะ (ไม่บังคับ)" error={form.errors.comment}>
                <Textarea
                    rows={4}
                    maxLength={1000}
                    value={form.data.comment}
                    onChange={(e) => form.setData('comment', e.target.value)}
                    placeholder="ใช้งานเว็บไซต์แล้วเป็นอย่างไรบ้าง อยากให้ปรับปรุงหรือเพิ่มอะไร…"
                />
            </Field>
            <div className="flex items-center justify-between gap-2">
                <span className="text-xs text-gray-400">{form.data.comment.length}/1000</span>
                <Button type="submit" disabled={form.processing || form.data.rating === 0}>
                    {myReview ? 'บันทึกการแก้ไข' : 'ส่งรีวิว'}
                </Button>
            </div>
        </form>
    );
}

export default function FeedbackIndex({ summary, reviews, myReview }: Props) {
    const { user, isAdmin } = useAuth();
    const [deleting, setDeleting] = useState<SiteReview | null>(null);
    const [busy, setBusy] = useState(false);
    const max = Math.max(1, ...summary.distribution.map((d) => d.count));

    const confirmDelete = () => {
        if (!deleting) return;
        router.delete(`/feedback/${deleting.id}`, {
            preserveScroll: true,
            onStart: () => setBusy(true),
            onFinish: () => {
                setBusy(false);
                setDeleting(null);
            },
        });
    };

    return (
        <AppLayout title="รีวิวเว็บไซต์">
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
                <div className="space-y-6">
                    {/* Summary */}
                    <Card className="p-5">
                        <h2 className="mb-4 font-semibold text-gray-800">ความพึงพอใจต่อเว็บไซต์</h2>
                        <div className="text-center">
                            <div className="text-5xl font-bold text-gray-800">{summary.total > 0 ? summary.average.toFixed(1) : '–'}</div>
                            <Stars value={summary.average} className="h-6 w-6" />
                            <div className="mt-1 text-sm text-gray-500">จาก {summary.total} รีวิว</div>
                        </div>
                        <div className="mt-5 space-y-1.5">
                            {summary.distribution.map((d) => (
                                <div key={d.star} className="flex items-center gap-2 text-sm">
                                    <span className="w-10 text-gray-600">{d.star} ★</span>
                                    <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-pink-50">
                                        <div className="h-full rounded-full bg-amber-400" style={{ width: `${(d.count / max) * 100}%` }} />
                                    </div>
                                    <span className="w-8 text-right text-gray-500">{d.count}</span>
                                </div>
                            ))}
                        </div>
                    </Card>

                    {/* My review */}
                    <Card className="p-5">
                        <h2 className="mb-1 font-semibold text-gray-800">{myReview ? 'รีวิวของคุณ (แก้ไขได้)' : 'ให้คะแนนเว็บไซต์นี้'}</h2>
                        <p className="mb-4 text-xs text-gray-400">แต่ละบัญชีให้คะแนนได้ 1 ครั้ง ส่งซ้ำจะเป็นการแก้ไขรีวิวเดิม</p>
                        <ReviewForm key={myReview?.updated_at ?? 'new'} myReview={myReview} />
                    </Card>
                </div>

                {/* All comments */}
                <Card className="self-start lg:col-span-2">
                    <h2 className="border-b border-pink-100 px-5 py-4 font-semibold text-gray-800">ความคิดเห็นทั้งหมด ({reviews.total})</h2>
                    <ul className="divide-y divide-pink-50">
                        {reviews.data.map((r) => (
                            <li key={r.id} className="flex gap-3 px-5 py-4">
                                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-pink-100 text-sm font-semibold text-pink-600">
                                    {(r.user?.name ?? '?').charAt(0)}
                                </span>
                                <div className="min-w-0 flex-1">
                                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                                        <span className="font-medium text-gray-800">{r.user?.name ?? 'ผู้ใช้ที่ถูกลบ'}</span>
                                        {r.user_id === user?.id && <Badge>คุณ</Badge>}
                                        <Stars value={r.rating} className="h-3.5 w-3.5" />
                                        <span className="text-xs text-gray-400" title={formatDateTime(r.updated_at)}>
                                            {timeAgo(r.updated_at)}
                                        </span>
                                    </div>
                                    {r.comment ? (
                                        <p className="mt-1 text-sm break-words whitespace-pre-line text-gray-600">{r.comment}</p>
                                    ) : (
                                        <p className="mt-1 text-sm text-gray-300 italic">ไม่มีความคิดเห็น</p>
                                    )}
                                </div>
                                {(isAdmin || r.user_id === user?.id) && (
                                    <button onClick={() => setDeleting(r)} className="self-start rounded-lg p-2 text-gray-300 hover:bg-red-50 hover:text-red-500" title="ลบรีวิว">
                                        <Icon name="trash" className="h-4 w-4" />
                                    </button>
                                )}
                            </li>
                        ))}
                        {reviews.data.length === 0 && <li className="px-5 py-10 text-center text-sm text-gray-500">ยังไม่มีความคิดเห็น เป็นคนแรกที่รีวิวเว็บไซต์นี้!</li>}
                    </ul>
                    <Pagination page={reviews} />
                </Card>
            </div>

            <ConfirmModal
                open={deleting !== null}
                title="ลบรีวิว"
                message={<>ต้องการลบรีวิวของ <b>{deleting?.user?.name}</b> ใช่หรือไม่?</>}
                processing={busy}
                onConfirm={confirmDelete}
                onClose={() => setDeleting(null)}
            />
        </AppLayout>
    );
}
