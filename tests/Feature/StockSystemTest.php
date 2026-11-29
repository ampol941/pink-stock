<?php

namespace Tests\Feature;

use App\Models\Category;
use App\Models\Product;
use App\Models\StockLog;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class StockSystemTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        // Fake the disk BEFORE seeding so tests never touch real storage files.
        Storage::fake('public');
        $this->seed();
    }

    private function admin(): User
    {
        return User::where('username', 'admin')->firstOrFail();
    }

    private function staff(): User
    {
        return User::where('username', 'staff')->firstOrFail();
    }

    public function test_guest_is_redirected_to_login(): void
    {
        $this->get('/')->assertRedirect('/login');
    }

    public function test_login_with_username_and_with_email(): void
    {
        $this->post('/login', ['login' => 'admin', 'password' => 'password123'])->assertRedirect('/');
        $this->assertAuthenticatedAs($this->admin());
        $this->post('/logout')->assertRedirect('/login');
        $this->assertGuest();

        $this->post('/login', ['login' => 'staff@example.com', 'password' => 'password123'])->assertRedirect('/');
        $this->assertAuthenticatedAs($this->staff());
    }

    public function test_login_fails_with_wrong_password(): void
    {
        $this->post('/login', ['login' => 'admin', 'password' => 'nope'])->assertSessionHasErrors('login');
        $this->assertGuest();
    }

    public function test_dashboard_stats_and_filters(): void
    {
        $expectedValue = Product::all()->sum(fn ($p) => $p->price * $p->quantity);

        $this->actingAs($this->staff())->get('/')
            ->assertInertia(fn (Assert $page) => $page
                ->component('Dashboard')
                ->where('stats.totalProducts', 8)
                ->where('stats.totalCategories', 4)
                ->where('stats.lowStock', 4)
                ->where('stats.totalValue', fn ($v) => abs($v - $expectedValue) < 0.01)
                ->has('products.data', 8));

        $this->actingAs($this->staff())->get('/?status=out')
            ->assertInertia(fn (Assert $page) => $page->has('products.data', 2));

        $this->actingAs($this->staff())->get('/?search=IT-00')
            ->assertInertia(fn (Assert $page) => $page->has('products.data', 3));
    }

    public function test_stock_status_badges(): void
    {
        $this->assertSame('out', Product::where('sku', 'IT-002')->first()->stock_status);
        $this->assertSame('low', Product::where('sku', 'STA-002')->first()->stock_status);
        $this->assertSame('normal', Product::where('sku', 'STA-001')->first()->stock_status);
    }

    public function test_staff_can_adjust_stock_in_and_out_with_log(): void
    {
        $p = Product::where('sku', 'STA-001')->first(); // qty 120

        $this->actingAs($this->staff())
            ->post("/products/{$p->id}/adjust", ['type' => 'IN', 'amount' => 10, 'note' => 'รับเพิ่ม'])
            ->assertSessionHasNoErrors();
        $this->actingAs($this->staff())
            ->post("/products/{$p->id}/adjust", ['type' => 'OUT', 'amount' => 30]);

        $this->assertSame(100, $p->fresh()->quantity);
        $this->assertDatabaseHas('stock_logs', ['product_id' => $p->id, 'user_id' => $this->staff()->id, 'action_type' => 'IN', 'amount' => 10, 'note' => 'รับเพิ่ม']);
        $this->assertDatabaseHas('stock_logs', ['product_id' => $p->id, 'action_type' => 'OUT', 'amount' => 30]);
    }

    public function test_stock_out_cannot_go_negative(): void
    {
        $p = Product::where('sku', 'IT-003')->first(); // qty 3
        $logs = StockLog::count();

        $this->actingAs($this->staff())
            ->post("/products/{$p->id}/adjust", ['type' => 'OUT', 'amount' => 4])
            ->assertSessionHasErrors('amount');

        $this->assertSame(3, $p->fresh()->quantity);
        $this->assertSame($logs, StockLog::count());
    }

    public function test_staff_is_blocked_from_admin_actions(): void
    {
        $staff = $this->staff();
        $p = Product::first();
        $c = Category::first();

        $this->actingAs($staff)->delete("/products/{$p->id}")->assertForbidden();
        $this->actingAs($staff)->delete("/categories/{$c->id}")->assertForbidden();
        $this->actingAs($staff)->post('/products', [])->assertForbidden();
        $this->actingAs($staff)->put("/products/{$p->id}", [])->assertForbidden();
        $this->actingAs($staff)->post('/categories', ['name' => 'x'])->assertForbidden();
        $this->actingAs($staff)->get('/products/export')->assertForbidden();
        $this->actingAs($staff)->get('/history')->assertForbidden();
        $this->actingAs($staff)->get('/categories')->assertForbidden();

        $this->assertModelExists($p);
        $this->assertModelExists($c);
    }

    public function test_admin_crud_product_with_image_and_edit_log(): void
    {
        $admin = $this->admin();
        $cat = Category::first();

        $this->actingAs($admin)->post('/products', [
            'sku' => 'NEW-001', 'name' => 'สินค้าใหม่', 'category_id' => $cat->id,
            'price' => '99.50', 'quantity' => 12, 'min_stock' => 3,
            'image' => UploadedFile::fake()->image('a.png', 100, 100),
        ])->assertSessionHasNoErrors();

        $p = Product::where('sku', 'NEW-001')->firstOrFail();
        Storage::disk('public')->assertExists($p->image_path);
        $this->assertStringStartsWith('products/', $p->image_path);

        // Update via POST + _method=put (as the multipart form does), changing quantity → EDIT log.
        $old = $p->image_path;
        $this->actingAs($admin)->post("/products/{$p->id}", [
            '_method' => 'put', 'sku' => 'NEW-001', 'name' => 'สินค้าใหม่ (แก้)', 'category_id' => $cat->id,
            'price' => '120', 'quantity' => 7, 'min_stock' => 3,
            'image' => UploadedFile::fake()->image('b.jpg'),
        ])->assertSessionHasNoErrors();

        $p->refresh();
        $this->assertSame(7, $p->quantity);
        Storage::disk('public')->assertMissing($old);
        Storage::disk('public')->assertExists($p->image_path);
        $this->assertDatabaseHas('stock_logs', ['product_id' => $p->id, 'action_type' => 'EDIT', 'amount' => -5]);

        $this->actingAs($admin)->delete("/products/{$p->id}")->assertRedirect();
        $this->assertModelMissing($p);
        Storage::disk('public')->assertMissing($p->image_path);
    }

    public function test_admin_category_crud_and_cascade(): void
    {
        $admin = $this->admin();
        $this->actingAs($admin)->post('/categories', ['name' => 'ทดสอบ'])->assertSessionHasNoErrors();
        $c = Category::where('name', 'ทดสอบ')->firstOrFail();
        $this->actingAs($admin)->put("/categories/{$c->id}", ['name' => 'ทดสอบ 2', 'description' => 'd'])->assertSessionHasNoErrors();
        $this->assertSame('ทดสอบ 2', $c->fresh()->name);

        $it = Category::where('name', 'อุปกรณ์ไอที')->first();
        Storage::disk('public')->assertExists('products/it-001.png');
        $this->actingAs($admin)->delete("/categories/{$it->id}");
        Storage::disk('public')->assertMissing('products/it-001.png');
        $this->assertSame(0, Product::where('category_id', $it->id)->count());
        $this->assertSame(5, Product::count());
    }

    public function test_admin_history_page(): void
    {
        $this->actingAs($this->admin())->get('/history?type=OUT')
            ->assertInertia(fn (Assert $page) => $page
                ->component('History/Index')
                ->has('logs.data', 8)
                ->has('logs.data.0.product.name')
                ->has('logs.data.0.user.name'));
    }

    public function test_export_csv_has_bom_and_thai(): void
    {
        $res = $this->actingAs($this->admin())->get('/products/export');
        $res->assertOk();
        $this->assertStringContainsString('text/csv', $res->headers->get('Content-Type'));
        $body = $res->streamedContent();
        $this->assertStringStartsWith("\xEF\xBB\xBF", $body);
        $this->assertStringContainsString('ชื่อสินค้า', $body);
        $this->assertStringContainsString('สินค้าหมด', $body);
        $this->assertSame(9, count(array_filter(explode("\n", trim($body))))); // header + 8 rows
    }
}
