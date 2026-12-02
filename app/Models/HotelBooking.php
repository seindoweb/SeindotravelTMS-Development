<?php

namespace App\Models;

use App\Services\Systems\CreatorAndUpdater;
use App\Services\Systems\TriadIdMask;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Crypt;
use Spatie\Activitylog\Models\Concerns\LogsActivity;
use Spatie\Activitylog\Support\LogOptions;
use Throwable;

class HotelBooking extends Model
{
    use CreatorAndUpdater, HasFactory, LogsActivity;

    /**
     * The attributes that aren't mass assignable.
     *
     * @var array<string>|bool
     */
    protected $guarded = [];

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'ssr' => 'array',
        ];
    }

    /**
     * The accessors to append to the model's array form.
     *
     * @var array
     */
    protected $appends = ['index', 'key', 'total_nights'];

    public function getIndexAttribute()
    {
        return TriadIdMask::encode($this->id);
    }

    public function getKeyAttribute()
    {
        return Crypt::encryptString($this->id);
    }

    public function getTotalNightsAttribute()
    {
        if (empty($this->check_in) || empty($this->check_out)) {
            return 'n/a';
        }

        try {
            $start = Carbon::parse($this->check_in)->startOfDay();
            $end = Carbon::parse($this->check_out)->startOfDay();

            // If the checkout time is earlier than the check-in time (reversed), it is still considered invalid (0).
            if ($end->lt($start)) {
                return 'n/a';
            }

            // If the dates are the same, count it as 1 night
            if ($end->eq($start)) {
                return 1;
            }

            return (int) $start->diffInDays($end);
        } catch (Throwable $e) {
            return 'n/a';
        }
    }

    /**
     * getActivitylogOptions
     */
    public function getActivitylogOptions(): LogOptions
    {
        return LogOptions::defaults()
            ->logAll()              // log semua attribute
            ->logOnlyDirty();        // hanya yang berubah
    }

    /**
     * Retrieves all tables related to hotel_bookings.
     */
    public function orderProductAttribute(): BelongsTo
    {
        return $this->belongsTo(OrderProductAttribute::class, 'order_prod_attr_id', 'id');
    }

    public function hotelBookingDetails(): HasOne
    {
        return $this->hasOne(HotelBookingDetails::class, 'hotel_booking_id', 'id');
    }

    public function hotelBookingRoomDetails(): HasMany
    {
        return $this->hasMany(HotelBookingRoomDetails::class, 'hotel_booking_id', 'id');
    }

    public function hotelBookingRooms(): HasMany
    {
        return $this->hasMany(HotelBookingRoom::class, 'hotel_booking_id', 'id');
    }
}
