import QRCode from 'qrcode';
import { useEffect, useState } from 'react';

/** Renders `text` as a QR code image (generated in the browser, no external service). */
export default function QrCode({ text, size = 180, className }: { text: string; size?: number; className?: string }) {
    const [src, setSrc] = useState<string | null>(null);

    useEffect(() => {
        let alive = true;
        QRCode.toDataURL(text, { width: size * 2, margin: 1, errorCorrectionLevel: 'M', color: { dark: '#500724', light: '#ffffff' } })
            .then((url) => alive && setSrc(url))
            .catch(() => alive && setSrc(null));
        return () => {
            alive = false;
        };
    }, [text, size]);

    return src ? (
        <img src={src} width={size} height={size} alt={`QR: ${text}`} className={className} />
    ) : (
        <div style={{ width: size, height: size }} className={`animate-pulse rounded-lg bg-pink-50 ${className ?? ''}`} />
    );
}

export const productUrl = (id: number) => `${window.location.origin}/products/${id}`;
