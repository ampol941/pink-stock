<?php

use App\Http\Controllers\Auth\AuthController;
use App\Http\Controllers\CategoryController;
use App\Http\Controllers\DashboardController;
use App\Http\Controllers\ProductController;
use App\Http\Controllers\SiteReviewController;
use App\Http\Controllers\StockLogController;
use Illuminate\Support\Facades\Route;

Route::middleware('guest')->group(function () {
    Route::get('/login', [AuthController::class, 'create'])->name('login');
    Route::post('/login', [AuthController::class, 'store'])->name('login.store');
});

Route::middleware('auth')->group(function () {
    Route::post('/logout', [AuthController::class, 'destroy'])->name('logout');

    // Admin + Staff
    Route::get('/', DashboardController::class)->name('dashboard');
    Route::post('/products/{product}/adjust', [ProductController::class, 'adjust'])->name('products.adjust');

    // Product page (QR target), QR labels
    Route::get('/products/{product}', [ProductController::class, 'show'])->whereNumber('product')->name('products.show');
    Route::get('/qr-labels', [ProductController::class, 'qrLabels'])->name('products.qr');

    // Website rating & comments
    Route::get('/feedback', [SiteReviewController::class, 'index'])->name('feedback.index');
    Route::post('/feedback', [SiteReviewController::class, 'store'])->name('feedback.store');
    Route::delete('/feedback/{review}', [SiteReviewController::class, 'destroy'])->name('feedback.destroy');

    // Admin only
    Route::middleware('role:admin')->group(function () {
        Route::get('/products/export', [ProductController::class, 'export'])->name('products.export');
        Route::post('/products', [ProductController::class, 'store'])->name('products.store');
        Route::put('/products/{product}', [ProductController::class, 'update'])->name('products.update');
        Route::delete('/products/{product}', [ProductController::class, 'destroy'])->name('products.destroy');

        Route::get('/categories', [CategoryController::class, 'index'])->name('categories.index');
        Route::post('/categories', [CategoryController::class, 'store'])->name('categories.store');
        Route::put('/categories/{category}', [CategoryController::class, 'update'])->name('categories.update');
        Route::delete('/categories/{category}', [CategoryController::class, 'destroy'])->name('categories.destroy');

        Route::get('/history', [StockLogController::class, 'index'])->name('history.index');
    });
});
