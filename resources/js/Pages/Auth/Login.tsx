import { Head, useForm } from '@inertiajs/react';
import type { FormEvent } from 'react';
import Icon from '@/Components/Icon';
import { Button, Field, Input } from '@/Components/ui';

export default function Login() {
    const form = useForm({ login: '', password: '', remember: false });

    const submit = (e: FormEvent) => {
        e.preventDefault();
        form.post('/login', { onFinish: () => form.reset('password') });
    };

    return (
        <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-pink-50 via-white to-pink-100/60 px-4">
            <Head title="เข้าสู่ระบบ" />
            <div className="w-full max-w-sm">
                <div className="mb-6 text-center">
                    <span className="mx-auto mb-3 grid h-14 w-14 place-items-center rounded-2xl bg-pink-500 text-white shadow-md shadow-pink-200">
                        <Icon name="box" className="h-7 w-7" />
                    </span>
                    <h1 className="text-2xl font-semibold text-gray-800">
                        Pink<span className="text-pink-500">Stock</span>
                    </h1>
                    <p className="mt-1 text-sm text-gray-500">ระบบจัดการสต็อกสินค้า</p>
                </div>

                <form onSubmit={submit} className="space-y-4 rounded-2xl border border-pink-100 bg-white p-6 shadow-sm">
                    <Field label="ชื่อผู้ใช้ หรือ อีเมล" error={form.errors.login}>
                        <Input
                            autoFocus
                            autoComplete="username"
                            value={form.data.login}
                            onChange={(e) => form.setData('login', e.target.value)}
                            placeholder="admin หรือ admin@example.com"
                        />
                    </Field>
                    <Field label="รหัสผ่าน" error={form.errors.password}>
                        <Input
                            type="password"
                            autoComplete="current-password"
                            value={form.data.password}
                            onChange={(e) => form.setData('password', e.target.value)}
                            placeholder="••••••••"
                        />
                    </Field>
                    <label className="flex items-center gap-2 text-sm text-gray-600">
                        <input
                            type="checkbox"
                            className="h-4 w-4 rounded border-pink-300 accent-pink-500"
                            checked={form.data.remember}
                            onChange={(e) => form.setData('remember', e.target.checked)}
                        />
                        จดจำการเข้าสู่ระบบ
                    </label>
                    <Button type="submit" className="w-full py-2.5" disabled={form.processing}>
                        {form.processing ? 'กำลังเข้าสู่ระบบ…' : 'เข้าสู่ระบบ'}
                    </Button>
                </form>

                <p className="mt-4 text-center text-xs text-gray-400">ทดสอบ: admin / staff · รหัสผ่าน password123</p>
            </div>
        </div>
    );
}
