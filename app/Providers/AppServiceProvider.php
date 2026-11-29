<?php

namespace App\Providers;

use App\Models\SiteReview;
use App\Models\User;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\ServiceProvider;

class AppServiceProvider extends ServiceProvider
{
    public function register(): void
    {
        //
    }

    public function boot(): void
    {
        // Second layer of protection (in addition to the role:admin route middleware).
        Gate::define('admin', fn (User $user) => $user->isAdmin());
        Gate::define('delete-site-review', fn (User $user, SiteReview $review) => $user->isAdmin() || $review->user_id === $user->id);
    }
}
