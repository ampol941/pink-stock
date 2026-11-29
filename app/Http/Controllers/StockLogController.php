<?php

namespace App\Http\Controllers;

use App\Models\StockLog;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Inertia\Inertia;
use Inertia\Response;

class StockLogController extends Controller
{
    public function index(Request $request): Response
    {
        Gate::authorize('admin');

        $filters = $request->validate([
            'type' => ['nullable', 'in:IN,OUT,EDIT'],
            'search' => ['nullable', 'string', 'max:100'],
        ]);

        $logs = StockLog::query()
            ->with(['product:id,sku,name', 'user:id,name,username'])
            ->when($filters['type'] ?? null, fn ($q, $t) => $q->where('action_type', $t))
            ->when($filters['search'] ?? null, fn ($q, $s) => $q->whereHas('product', fn ($p) => $p->search($s)))
            ->latest()
            ->latest('id')
            ->paginate(20)
            ->withQueryString();

        return Inertia::render('History/Index', [
            'logs' => $logs,
            'filters' => [
                'type' => $filters['type'] ?? '',
                'search' => $filters['search'] ?? '',
            ],
        ]);
    }
}
