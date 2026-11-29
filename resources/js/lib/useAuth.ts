import { usePage } from '@inertiajs/react';
import type { SharedProps } from '@/types';

export function useAuth() {
    const { auth } = usePage<SharedProps>().props;
    return { user: auth.user, isAdmin: auth.user?.role === 'admin' };
}
