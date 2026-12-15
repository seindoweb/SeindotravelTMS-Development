<?php

namespace App\Http\Controllers\Pages\Flights;

use App\Constants\ModelConstant;
use App\Http\Controllers\Controller;
use App\Models\OrderProductAttribute;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;
use Throwable;

class FlightOrderController extends Controller
{
    /**
     * Display the flight orders listing page.
     */
    public function index(Request $request): Response
    {
        return Inertia::render('Flight/Orders/Index');
    }

    /**
     * Retrieve paginated list of flight orders.
     */
    public function dataList(Request $request): JsonResponse
    {
        try {
            $search = trim((string) $request->input('search', ''));
            $status = trim((string) $request->input('status', ''));
            $paymentStatus = trim((string) $request->input('payment_status', ''));

            $orders = OrderProductAttribute::query()
                ->whereHas('productAttribute', function ($query) {
                    $query->where('attribute', ModelConstant::PRODUCT_ATTRIBUTE_FLIGHT);
                })
                ->with([
                    'order.user:id,full_name,email',
                    'productAttribute',
                    'supplier:id,code,name,name_initials',
                    'creator:id,full_name',
                ])
                ->when($search !== '', function ($query) use ($search) {
                    $query->where(function ($q) use ($search) {
                        $q->where('code', 'like', "%{$search}%")
                            ->orWhere('supplier_source', 'like', "%{$search}%")
                            ->orWhereHas('order', function ($order) use ($search) {
                                $order->where('invoice_number', 'like', "%{$search}%")
                                    ->orWhereHas('user', function ($user) use ($search) {
                                        $user->where('full_name', 'like', "%{$search}%")
                                            ->orWhere('email', 'like', "%{$search}%");
                                    });
                            });
                    });
                })
                ->when($status !== '', function ($query) use ($status) {
                    $query->where('order_status', $status);
                })
                ->when($paymentStatus !== '', function ($query) use ($paymentStatus) {
                    $query->whereHas('order', function ($order) use ($paymentStatus) {
                        $order->where('payment_status', $paymentStatus);
                    });
                })
                ->latest('id')
                ->paginate(10)
                ->withQueryString();

            return response()->json([
                'status' => 'success',
                'results' => $orders,
            ], 200);
        } catch (Throwable $e) {
            return response()->json([
                'status' => 'error',
                'error' => config('app.debug') ? $e->getMessage() : 'Failed to retrieve flight orders.',
            ], 500);
        }
    }
}
