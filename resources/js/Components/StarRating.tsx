import { useState } from 'react';
import { cn } from '@/lib/format';

const STAR = 'M11.48 3.5a.56.56 0 011.04 0l2.12 5.11a.56.56 0 00.48.35l5.52.44c.5.04.7.66.32.99l-4.2 3.6a.56.56 0 00-.18.56l1.28 5.39a.56.56 0 01-.84.61l-4.73-2.89a.56.56 0 00-.58 0l-4.73 2.89a.56.56 0 01-.84-.61l1.28-5.39a.56.56 0 00-.18-.56l-4.2-3.6a.56.56 0 01.32-.99l5.52-.44a.56.56 0 00.48-.35l2.12-5.11z';

/** Read-only stars; supports fractional values (e.g. 4.3). */
export function Stars({ value, className = 'h-4 w-4' }: { value: number; className?: string }) {
    return (
        <span className="inline-flex items-center gap-0.5" aria-label={`${value.toFixed(1)} จาก 5 ดาว`}>
            {[1, 2, 3, 4, 5].map((i) => {
                const fill = Math.max(0, Math.min(1, value - (i - 1))) * 100;
                return (
                    <span key={i} className={cn('relative inline-block', className)}>
                        <svg viewBox="0 0 24 24" className="absolute inset-0 h-full w-full text-pink-100" fill="currentColor" aria-hidden="true">
                            <path d={STAR} />
                        </svg>
                        <span className="absolute inset-0 overflow-hidden" style={{ width: `${fill}%` }}>
                            <svg viewBox="0 0 24 24" className={cn('text-amber-400', className)} fill="currentColor" aria-hidden="true">
                                <path d={STAR} />
                            </svg>
                        </span>
                    </span>
                );
            })}
        </span>
    );
}

const LABELS = ['', 'ไม่พอใจมาก', 'ไม่พอใจ', 'พอใช้', 'พอใจ', 'พอใจมาก'];

/** Clickable 1–5 star input with hover preview. */
export function StarInput({ value, onChange }: { value: number; onChange: (v: number) => void }) {
    const [hover, setHover] = useState(0);
    const shown = hover || value;
    return (
        <div className="flex flex-wrap items-center gap-3">
            <div className="flex gap-1" onMouseLeave={() => setHover(0)} role="radiogroup" aria-label="ให้คะแนน">
                {[1, 2, 3, 4, 5].map((i) => (
                    <button
                        key={i}
                        type="button"
                        role="radio"
                        aria-checked={value === i}
                        aria-label={`${i} ดาว`}
                        onMouseEnter={() => setHover(i)}
                        onClick={() => onChange(i)}
                        className="rounded p-0.5 transition hover:scale-110 focus:outline-none focus-visible:ring-2 focus-visible:ring-pink-300"
                    >
                        <svg viewBox="0 0 24 24" className={cn('h-9 w-9', i <= shown ? 'text-amber-400' : 'text-pink-100')} fill="currentColor">
                            <path d={STAR} />
                        </svg>
                    </button>
                ))}
            </div>
            <span className="text-sm font-medium text-gray-600">{shown ? `${shown} ดาว · ${LABELS[shown]}` : 'แตะดาวเพื่อให้คะแนน'}</span>
        </div>
    );
}
