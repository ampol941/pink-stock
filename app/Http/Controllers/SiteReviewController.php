<?php

namespace App\Http\Controllers;

use App\Models\SiteReview;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Inertia\Inertia;
use Inertia\Response;

class SiteReviewController extends Controller
{
    /** Website rating summary, the current user's review, and everyone's comments. */
    public function index(Request $request): Response
    {
        $counts = SiteReview::selectRaw('rating, COUNT(*) as total')->groupBy('rating')->pluck('total', 'rating');
        $total = (int) $counts->sum();

        return Inertia::render('Feedback/Index', [
            'summary' => [
                'average' => $total ? round((float) SiteReview::avg('rating'), 2) : 0,
                'total' => $total,
                // How many reviews for each star level, 5 → 1.
                'distribution' => collect(range(5, 1))->map(fn ($star) => ['star' => $star, 'count' => (int) ($counts[$star] ?? 0)]),
            ],
            'reviews' => SiteReview::with('user:id,name,username')->latest('updated_at')->paginate(10),
            'myReview' => SiteReview::where('user_id', $request->user()->id)->first(),
        ]);
    }

    /** Create or update the current user's review (one per user). */
    public function store(Request $request): RedirectResponse
    {
        $data = $request->validate([
            'rating' => ['required', 'integer', 'between:1,5'],
            'comment' => ['nullable', 'string', 'max:1000'],
        ], [
            'rating.required' => 'กรุณาเลือกจำนวนดาว',
            'rating.between' => 'คะแนนต้องอยู่ระหว่าง 1–5 ดาว',
        ], ['comment' => 'ความคิดเห็น']);

        $review = SiteReview::updateOrCreate(
            ['user_id' => $request->user()->id],
            ['rating' => $data['rating'], 'comment' => filled($data['comment'] ?? null) ? trim($data['comment']) : null],
        );

        return back()->with('success', $review->wasRecentlyCreated ? 'ขอบคุณสำหรับการให้คะแนนเว็บไซต์' : 'แก้ไขรีวิวของคุณแล้ว');
    }

    public function destroy(SiteReview $review): RedirectResponse
    {
        Gate::authorize('delete-site-review', $review);
        $review->delete();

        return back()->with('success', 'ลบรีวิวแล้ว');
    }
}
