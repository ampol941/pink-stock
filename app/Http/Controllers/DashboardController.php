<?php

namespace App\Http\Controllers;

use App\Models\Category;
use App\Models\Product;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class DashboardController extends Controller
{
    public function __invoke(Request $request): Response
    {
        $filters = $request->validate([
            'search' => ['nullable', 'string', 'max:100'],
            'category' => ['nullable', 'integer'],
            'status' => ['nullable', 'in:low,out,normal'],
        ]);

        $products = Product::query()
            ->with('category:id,name')
            ->search($filters['search'] ?? null)
            ->when($filters['category'] ?? null, fn ($q, $id) => $q->where('category_id', $id))
            ->when($filters['status'] ?? null, fn ($q, $status) => match ($status) {
                'low' => $q->lowStock(),
                'out' => $q->outOfStock(),
                'normal' => $q->whereColumn('quantity', '>', 'min_stock'),
            })
            ->latest('updated_at')
            ->paginate(10)
            ->withQueryString();

        return Inertia::render('Dashboard', [
            'stats' => [
                'totalProducts' => Product::count(),
                'totalValue' => (float) Product::query()->selectRaw('COALESCE(SUM(price * quantity), 0) as total')->value('total'),
                'totalCategories' => Category::count(),
                'lowStock' => Product::lowStock()->count(),
            ],
            'products' => $products,
            'categories' => Category::orderBy('name')->get(['id', 'name']),
            'filters' => [
                'search' => $filters['search'] ?? '',
                'category' => isset($filters['category']) ? (string) $filters['category'] : '',
                'status' => $filters['status'] ?? '',
            ],
        ]);
    }
}
