import type { Product } from '@/types';
import Icon from '../Icon';

export default function ProductThumb({ product, size = 'h-11 w-11' }: { product: Pick<Product, 'image_url' | 'name'>; size?: string }) {
    return product.image_url ? (
        <img src={product.image_url} alt={product.name} className={`${size} shrink-0 rounded-lg border border-pink-100 object-cover`} loading="lazy" />
    ) : (
        <div className={`${size} grid shrink-0 place-items-center rounded-lg bg-pink-100 text-pink-300`}>
            <Icon name="image" className="h-5 w-5" />
        </div>
    );
}
