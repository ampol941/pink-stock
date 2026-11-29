import type { ReactNode } from 'react';
import Modal from './Modal';
import { Button } from './ui';

interface Props {
    open: boolean;
    title: string;
    message: ReactNode;
    confirmLabel?: string;
    processing?: boolean;
    onConfirm: () => void;
    onClose: () => void;
}

export default function ConfirmModal({ open, title, message, confirmLabel = 'ลบ', processing, onConfirm, onClose }: Props) {
    return (
        <Modal open={open} onClose={onClose} title={title} size="sm">
            <div className="text-sm text-gray-600">{message}</div>
            <div className="mt-6 flex justify-end gap-2">
                <Button variant="secondary" onClick={onClose}>ยกเลิก</Button>
                <Button variant="danger" onClick={onConfirm} disabled={processing}>{confirmLabel}</Button>
            </div>
        </Modal>
    );
}
