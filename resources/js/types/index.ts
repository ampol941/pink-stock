export type Role = 'admin' | 'staff';

export interface User {
    id: number;
    name: string;
    username: string;
    email: string | null;
    role: Role;
}

export interface Category {
    id: number;
    name: string;
    description?: string | null;
    products_count?: number;
}

export type StockStatus = 'out' | 'low' | 'normal';

export interface Product {
    id: number;
    sku: string;
    name: string;
    category_id: number;
    category: Pick<Category, 'id' | 'name'> | null;
    price: string;
    quantity: number;
    min_stock: number;
    image_path: string | null;
    image_url: string | null;
    stock_status: StockStatus;
    created_at: string;
    updated_at: string;
}

export interface SiteReview {
    id: number;
    user_id: number;
    rating: number;
    comment: string | null;
    created_at: string;
    updated_at: string;
    user: Pick<User, 'id' | 'name' | 'username'> | null;
}

export type ActionType = 'IN' | 'OUT' | 'EDIT';

export interface StockLog {
    id: number;
    action_type: ActionType;
    amount: number;
    note: string | null;
    created_at: string;
    product: Pick<Product, 'id' | 'sku' | 'name'> | null;
    user: Pick<User, 'id' | 'name' | 'username'> | null;
}

export interface PaginationLink {
    url: string | null;
    label: string;
    active: boolean;
}

export interface Paginated<T> {
    data: T[];
    current_page: number;
    last_page: number;
    from: number | null;
    to: number | null;
    total: number;
    links: PaginationLink[];
}

export interface SharedProps {
    appName: string;
    auth: { user: User | null };
    flash: { success: string | null; error: string | null };
    errors: Record<string, string>;
    [key: string]: unknown;
}
