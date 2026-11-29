<?php

namespace App\Http\Controllers;

use App\Models\Product;
use App\Models\StockLog;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\StreamedResponse;

class ProductController extends Controller
{
    private const ATTRIBUTES = [
        'sku' => 'รหัส SKU',
        'name' => 'ชื่อสินค้า',
        'category_id' => 'หมวดหมู่',
        'price' => 'ราคา',
        'quantity' => 'จำนวน',
        'min_stock' => 'สต็อกขั้นต่ำ',
        'image' => 'รูปภาพ',
        'amount' => 'จำนวน',
        'note' => 'หมายเหตุ',
    ];

    private function rules(?Product $product = null): array
    {
        return [
            'sku' => ['required', 'string', 'max:50', Rule::unique('products', 'sku')->ignore($product)],
            'name' => ['required', 'string', 'max:255'],
            'category_id' => ['required', 'integer', 'exists:categories,id'],
            'price' => ['required', 'numeric', 'min:0', 'max:99999999.99'],
            'quantity' => ['required', 'integer', 'min:0', 'max:10000000'],
            'min_stock' => ['required', 'integer', 'min:0', 'max:10000000'],
            'image' => ['nullable', 'image', 'mimes:jpg,jpeg,png,webp,gif', 'max:2048'],
            'remove_image' => ['nullable', 'boolean'],
        ];
    }

    public function store(Request $request): RedirectResponse
    {
        Gate::authorize('admin');
        $data = $request->validate($this->rules(), [], self::ATTRIBUTES);

        DB::transaction(function () use ($request, $data) {
            $product = new Product(collect($data)->except(['image', 'remove_image'])->all());

            if ($request->hasFile('image')) {
                $product->image_path = $request->file('image')->store('products', 'public');
            }

            $product->save();

            if ($product->quantity > 0) {
                $product->stockLogs()->create([
                    'user_id' => $request->user()->id,
                    'action_type' => StockLog::TYPE_IN,
                    'amount' => $product->quantity,
                    'note' => 'สต็อกเริ่มต้นเมื่อเพิ่มสินค้า',
                ]);
            }
        });

        return back()->with('success', 'เพิ่มสินค้าเรียบร้อยแล้ว');
    }

    public function update(Request $request, Product $product): RedirectResponse
    {
        Gate::authorize('admin');
        $data = $request->validate($this->rules($product), [], self::ATTRIBUTES);

        $oldImage = $product->image_path;
        $newImage = null;

        DB::transaction(function () use ($request, $data, $product, &$newImage) {
            $product = Product::lockForUpdate()->findOrFail($product->id);
            $oldQty = $product->quantity;

            $product->fill(collect($data)->except(['image', 'remove_image'])->all());

            if ($request->hasFile('image')) {
                $newImage = $request->file('image')->store('products', 'public');
                $product->image_path = $newImage;
            } elseif ($request->boolean('remove_image')) {
                $product->image_path = null;
            }

            $product->save();

            if ($product->quantity !== $oldQty) {
                $product->stockLogs()->create([
                    'user_id' => $request->user()->id,
                    'action_type' => StockLog::TYPE_EDIT,
                    'amount' => $product->quantity - $oldQty,
                    'note' => "แก้ไขจำนวนจาก {$oldQty} เป็น {$product->quantity}",
                ]);
            }
        });

        // Remove the previous file only after the DB change is committed.
        if ($oldImage && ($newImage || $request->boolean('remove_image'))) {
            Storage::disk('public')->delete($oldImage);
        }

        return back()->with('success', 'แก้ไขสินค้าเรียบร้อยแล้ว');
    }

    public function destroy(Product $product): RedirectResponse
    {
        Gate::authorize('admin');

        $image = $product->image_path;
        $product->delete();

        if ($image) {
            Storage::disk('public')->delete($image);
        }

        return back()->with('success', "ลบสินค้า \"{$product->name}\" แล้ว");
    }

    /** Product detail page — the target of each product's QR code. */
    public function show(Product $product): Response
    {
        return Inertia::render('Products/Show', [
            'product' => $product->load('category:id,name'),
        ]);
    }

    /** Printable QR labels for all products. */
    public function qrLabels(): Response
    {
        return Inertia::render('Products/QrLabels', [
            'products' => Product::with('category:id,name')->orderBy('sku')->get(['id', 'sku', 'name', 'category_id', 'price']),
        ]);
    }

    /** Quick stock adjust (IN / OUT) — available to admin and staff. */
    public function adjust(Request $request, Product $product): RedirectResponse
    {
        $data = $request->validate([
            'type' => ['required', Rule::in([StockLog::TYPE_IN, StockLog::TYPE_OUT])],
            'amount' => ['required', 'integer', 'min:1', 'max:10000000'],
            'note' => ['nullable', 'string', 'max:255'],
        ], [], self::ATTRIBUTES);

        $product = DB::transaction(function () use ($request, $data, $product) {
            $locked = Product::lockForUpdate()->findOrFail($product->id);

            if ($data['type'] === StockLog::TYPE_OUT && $locked->quantity < $data['amount']) {
                throw ValidationException::withMessages([
                    'amount' => "จำนวนคงเหลือไม่พอ (คงเหลือ {$locked->quantity} ชิ้น)",
                ]);
            }

            $locked->quantity += $data['type'] === StockLog::TYPE_IN ? $data['amount'] : -$data['amount'];
            $locked->save();

            $locked->stockLogs()->create([
                'user_id' => $request->user()->id,
                'action_type' => $data['type'],
                'amount' => $data['amount'],
                'note' => $data['note'] ?? null,
            ]);

            return $locked;
        });

        $verb = $data['type'] === StockLog::TYPE_IN ? 'รับเข้า' : 'เบิกออก';

        return back()->with('success', "{$verb} \"{$product->name}\" {$data['amount']} ชิ้น (คงเหลือ {$product->quantity})");
    }

    public function export(): StreamedResponse
    {
        Gate::authorize('admin');

        $filename = 'products-'.now()->format('Ymd-His').'.csv';

        return response()->streamDownload(function () {
            $out = fopen('php://output', 'w');
            fwrite($out, chr(0xEF).chr(0xBB).chr(0xBF)); // UTF-8 BOM for Excel

            fputcsv($out, ['SKU', 'ชื่อสินค้า', 'หมวดหมู่', 'ราคา', 'จำนวนคงเหลือ', 'สต็อกขั้นต่ำ', 'มูลค่ารวม', 'สถานะ', 'อัปเดตล่าสุด']);

            Product::with('category:id,name')->orderBy('sku')->chunk(500, function ($products) use ($out) {
                foreach ($products as $p) {
                    fputcsv($out, [
                        $p->sku,
                        $p->name,
                        $p->category?->name,
                        number_format((float) $p->price, 2, '.', ''),
                        $p->quantity,
                        $p->min_stock,
                        number_format((float) $p->price * $p->quantity, 2, '.', ''),
                        Product::STATUS_LABELS[$p->stock_status],
                        $p->updated_at?->format('Y-m-d H:i:s'),
                    ]);
                }
            });

            fclose($out);
        }, $filename, ['Content-Type' => 'text/csv; charset=UTF-8']);
    }
}
