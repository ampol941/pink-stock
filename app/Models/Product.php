<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Product extends Model
{
    public const STATUS_OUT = 'out';

    public const STATUS_LOW = 'low';

    public const STATUS_NORMAL = 'normal';

    public const STATUS_LABELS = [
        self::STATUS_OUT => 'สินค้าหมด',
        self::STATUS_LOW => 'ใกล้หมด',
        self::STATUS_NORMAL => 'ปกติ',
    ];

    protected $fillable = ['sku', 'name', 'category_id', 'price', 'quantity', 'min_stock', 'image_path'];

    protected $appends = ['stock_status', 'image_url'];

    protected function casts(): array
    {
        return [
            'price' => 'decimal:2',
            'quantity' => 'integer',
            'min_stock' => 'integer',
        ];
    }

    public function category(): BelongsTo
    {
        return $this->belongsTo(Category::class);
    }

    public function stockLogs(): HasMany
    {
        return $this->hasMany(StockLog::class);
    }

    /** quantity == 0 → out, quantity <= min_stock → low, otherwise normal */
    public function getStockStatusAttribute(): string
    {
        if ($this->quantity <= 0) {
            return self::STATUS_OUT;
        }

        return $this->quantity <= $this->min_stock ? self::STATUS_LOW : self::STATUS_NORMAL;
    }

    public function getImageUrlAttribute(): ?string
    {
        return $this->image_path ? asset('storage/'.$this->image_path) : null;
    }

    /** Products at or below their minimum stock (includes out of stock). */
    public function scopeLowStock(Builder $query): Builder
    {
        return $query->whereColumn('quantity', '<=', 'min_stock');
    }

    public function scopeOutOfStock(Builder $query): Builder
    {
        return $query->where('quantity', '<=', 0);
    }

    public function scopeSearch(Builder $query, ?string $term): Builder
    {
        if (! filled($term)) {
            return $query;
        }

        return $query->where(fn (Builder $q) => $q
            ->where('name', 'like', "%{$term}%")
            ->orWhere('sku', 'like', "%{$term}%"));
    }
}
