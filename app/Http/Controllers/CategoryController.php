<?php

namespace App\Http\Controllers;

use App\Models\Category;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class CategoryController extends Controller
{
    private const ATTRIBUTES = ['name' => 'ชื่อหมวดหมู่', 'description' => 'คำอธิบาย'];

    public function index(): Response
    {
        Gate::authorize('admin');

        return Inertia::render('Categories/Index', [
            'categories' => Category::withCount('products')->orderBy('name')->get(),
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        Gate::authorize('admin');
        Category::create($request->validate([
            'name' => ['required', 'string', 'max:100', Rule::unique('categories', 'name')],
            'description' => ['nullable', 'string', 'max:500'],
        ], [], self::ATTRIBUTES));

        return back()->with('success', 'เพิ่มหมวดหมู่เรียบร้อยแล้ว');
    }

    public function update(Request $request, Category $category): RedirectResponse
    {
        Gate::authorize('admin');
        $category->update($request->validate([
            'name' => ['required', 'string', 'max:100', Rule::unique('categories', 'name')->ignore($category)],
            'description' => ['nullable', 'string', 'max:500'],
        ], [], self::ATTRIBUTES));

        return back()->with('success', 'แก้ไขหมวดหมู่เรียบร้อยแล้ว');
    }

    public function destroy(Category $category): RedirectResponse
    {
        Gate::authorize('admin');

        // Products cascade at the DB level; clean up their image files first.
        $images = $category->products()->whereNotNull('image_path')->pluck('image_path')->all();
        $count = $category->products()->count();
        $category->delete();
        Storage::disk('public')->delete($images);

        return back()->with('success', "ลบหมวดหมู่ \"{$category->name}\" และสินค้า {$count} รายการแล้ว");
    }
}
