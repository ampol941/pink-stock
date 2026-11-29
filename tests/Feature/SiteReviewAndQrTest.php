<?php

namespace Tests\Feature;

use App\Models\Product;
use App\Models\SiteReview;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\Storage;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class SiteReviewAndQrTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        Storage::fake('public');
        $this->seed();
    }

    private function user(string $username): User
    {
        return User::where('username', $username)->firstOrFail();
    }

    public function test_guest_cannot_see_or_post_feedback(): void
    {
        $this->get('/feedback')->assertRedirect('/login');
        $this->post('/feedback', ['rating' => 5])->assertRedirect('/login');
        $this->assertSame(2, SiteReview::count());
    }

    public function test_feedback_page_shows_average_distribution_and_my_review(): void
    {
        // Seeded: admin 5★, staff 4★
        $this->actingAs($this->user('staff'))->get('/feedback')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Feedback/Index')
                ->where('summary.total', 2)
                ->where('summary.average', fn ($v) => abs($v - 4.5) < 0.01)
                ->where('summary.distribution.0', ['star' => 5, 'count' => 1])
                ->where('summary.distribution.1', ['star' => 4, 'count' => 1])
                ->has('reviews.data', 2)
                ->where('myReview.rating', 4));
    }

    public function test_user_can_rate_website_and_update_but_only_once(): void
    {
        $new = User::create(['name' => 'ผู้ทดสอบ', 'username' => 'tester', 'password' => 'password123', 'role' => 'staff']);

        $this->actingAs($new)->post('/feedback', ['rating' => 3, 'comment' => 'โอเค'])->assertSessionHasNoErrors();
        $this->actingAs($new)->post('/feedback', ['rating' => 5, 'comment' => '  ดีขึ้นมาก  '])->assertSessionHasNoErrors();

        $this->assertSame(1, SiteReview::where('user_id', $new->id)->count());
        $this->assertDatabaseHas('site_reviews', ['user_id' => $new->id, 'rating' => 5, 'comment' => 'ดีขึ้นมาก']);
    }

    public function test_rating_must_be_between_1_and_5(): void
    {
        foreach ([0, 6, 'abc', null] as $bad) {
            $this->actingAs($this->user('staff'))->post('/feedback', ['rating' => $bad])->assertSessionHasErrors('rating');
        }
        $this->actingAs($this->user('staff'))
            ->post('/feedback', ['rating' => 4, 'comment' => str_repeat('ก', 1001)])
            ->assertSessionHasErrors('comment');
    }

    public function test_review_delete_permissions(): void
    {
        $staff = $this->user('staff');
        $admin = $this->user('admin');
        $adminReview = $admin->siteReview;
        $staffReview = $staff->siteReview;

        // Staff cannot delete someone else's review
        $this->actingAs($staff)->delete("/feedback/{$adminReview->id}")->assertForbidden();
        $this->assertModelExists($adminReview);

        // Staff can delete own
        $this->actingAs($staff)->delete("/feedback/{$staffReview->id}")->assertRedirect();
        $this->assertModelMissing($staffReview);

        // Admin can delete anyone's
        $other = SiteReview::create(['user_id' => $staff->id, 'rating' => 2]);
        $this->actingAs($admin)->delete("/feedback/{$other->id}")->assertRedirect();
        $this->assertModelMissing($other);
    }

    public function test_product_ratings_are_removed(): void
    {
        $this->assertFalse(Schema::hasTable('reviews'));
        $p = Product::where('sku', 'IT-001')->first();

        $this->actingAs($this->user('staff'))->get("/products/{$p->id}")
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Products/Show')
                ->where('product.sku', 'IT-001')
                ->missing('reviews')
                ->missing('product.reviews_count'));

        $this->actingAs($this->user('staff'))->post("/products/{$p->id}/reviews", ['rating' => 5])->assertNotFound();
    }

    public function test_scanning_qr_while_logged_out_returns_to_product_after_login(): void
    {
        $p = Product::where('sku', 'IT-001')->first();

        $this->get("/products/{$p->id}")->assertRedirect('/login');
        $this->post('/login', ['login' => 'staff', 'password' => 'password123'])
            ->assertRedirect("/products/{$p->id}");
    }

    public function test_qr_labels_page(): void
    {
        $this->actingAs($this->user('staff'))->get('/qr-labels')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page->component('Products/QrLabels')->has('products', 8));
    }

    public function test_export_route_is_not_captured_by_product_page_route(): void
    {
        $this->actingAs($this->user('admin'))->get('/products/export')->assertOk()->assertHeader('Content-Type', 'text/csv; charset=UTF-8');
        $this->actingAs($this->user('staff'))->get('/products/export')->assertForbidden();
    }
}
