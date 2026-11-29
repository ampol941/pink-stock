<?php

namespace Database\Seeders;

use App\Models\Category;
use App\Models\Product;
use App\Models\SiteReview;
use App\Models\StockLog;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Storage;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        Storage::disk('public')->deleteDirectory('products');

        $admin = User::create([
            'name' => 'ผู้ดูแลระบบ',
            'username' => 'admin',
            'email' => 'admin@example.com',
            'password' => 'password123',
            'role' => User::ROLE_ADMIN,
        ]);

        $staff = User::create([
            'name' => 'พนักงานคลัง',
            'username' => 'staff',
            'email' => 'staff@example.com',
            'password' => 'password123',
            'role' => User::ROLE_STAFF,
        ]);

        $cats = collect([
            ['name' => 'เครื่องเขียน', 'description' => 'ปากกา ดินสอ สมุด และอุปกรณ์สำนักงาน'],
            ['name' => 'อุปกรณ์ไอที', 'description' => 'เมาส์ คีย์บอร์ด สายชาร์จ และอุปกรณ์เสริม'],
            ['name' => 'เครื่องดื่ม', 'description' => 'กาแฟ ชา และเครื่องดื่มบรรจุขวด'],
            ['name' => 'ของใช้ในบ้าน', 'description' => 'ผลิตภัณฑ์ทำความสะอาดและของใช้ทั่วไป'],
        ])->mapWithKeys(fn ($c) => [$c['name'] => Category::create($c)]);

        // [sku, name, category, price, qty, min_stock, image color (RGB) or null]
        $products = [
            ['STA-001', 'ปากกาเจลสีชมพู 0.5 มม.', 'เครื่องเขียน', 15.00, 120, 20, [244, 114, 182]],
            ['STA-002', 'สมุดโน้ต A5 ปกแข็ง', 'เครื่องเขียน', 89.00, 8, 10, [251, 207, 232]],   // ใกล้หมด
            ['IT-001', 'เมาส์ไร้สาย Silent Click', 'อุปกรณ์ไอที', 390.00, 35, 5, [196, 181, 253]],
            ['IT-002', 'สาย USB-C to USB-C 1 เมตร', 'อุปกรณ์ไอที', 159.00, 0, 10, null],          // หมด
            ['IT-003', 'คีย์บอร์ดบลูทูธ Mini', 'อุปกรณ์ไอที', 890.00, 3, 5, null],                // ใกล้หมด
            ['BEV-001', 'กาแฟดริปคั่วกลาง (10 ซอง)', 'เครื่องดื่ม', 220.00, 48, 12, [217, 119, 6]],
            ['BEV-002', 'ชาเขียวมัทฉะผง 100 กรัม', 'เครื่องดื่ม', 350.00, 0, 5, null],             // หมด
            ['HOM-001', 'น้ำยาล้างจาน กลิ่นพีช 500 มล.', 'ของใช้ในบ้าน', 45.00, 60, 15, null],
        ];

        foreach ($products as [$sku, $name, $cat, $price, $qty, $min, $color]) {
            $product = Product::create([
                'sku' => $sku,
                'name' => $name,
                'category_id' => $cats[$cat]->id,
                'price' => $price,
                'quantity' => $qty,
                'min_stock' => $min,
                'image_path' => $color ? $this->makeImage($sku, $color) : null,
            ]);

            // Sample history: initial receipt, then some issues for a realistic log.
            $received = $qty + ($qty === 0 ? 10 : 5);
            $product->stockLogs()->create([
                'user_id' => $admin->id,
                'action_type' => StockLog::TYPE_IN,
                'amount' => $received,
                'note' => 'รับสินค้าล็อตแรก',
                'created_at' => now()->subDays(7),
                'updated_at' => now()->subDays(7),
            ]);
            $product->stockLogs()->create([
                'user_id' => $staff->id,
                'action_type' => StockLog::TYPE_OUT,
                'amount' => $received - $qty,
                'note' => 'เบิกใช้งานภายใน',
                'created_at' => now()->subDays(2),
                'updated_at' => now()->subDays(2),
            ]);
        }

        // Sample website reviews (one per user)
        SiteReview::create(['user_id' => $admin->id, 'rating' => 5, 'comment' => 'ใช้งานง่าย หน้าตาสวย ดูภาพรวมสต็อกได้ในหน้าเดียว']);
        SiteReview::create(['user_id' => $staff->id, 'rating' => 4, 'comment' => 'ปรับสต็อกเร็วดี อยากให้มีแจ้งเตือนเมื่อของใกล้หมด']);
    }

    /** Generate a simple rounded-gradient product image with GD (if available). */
    private function makeImage(string $sku, array $rgb): ?string
    {
        if (! function_exists('imagecreatetruecolor')) {
            return null;
        }

        $size = 200;
        $img = imagecreatetruecolor($size, $size);
        for ($y = 0; $y < $size; $y++) {
            $t = $y / $size;
            $c = imagecolorallocate($img,
                (int) ($rgb[0] + (255 - $rgb[0]) * $t * 0.6),
                (int) ($rgb[1] + (255 - $rgb[1]) * $t * 0.6),
                (int) ($rgb[2] + (255 - $rgb[2]) * $t * 0.6));
            imageline($img, 0, $y, $size, $y, $c);
        }
        $white = imagecolorallocatealpha($img, 255, 255, 255, 40);
        imagefilledellipse($img, 100, 100, 110, 110, $white);
        imagestring($img, 5, 100 - (int) (strlen($sku) * 4.5), 92, $sku, imagecolorallocate($img, 120, 40, 80));

        ob_start();
        imagepng($img);
        $png = ob_get_clean();
        imagedestroy($img);

        $path = 'products/'.strtolower($sku).'.png';
        Storage::disk('public')->put($path, $png);

        return $path;
    }
}
