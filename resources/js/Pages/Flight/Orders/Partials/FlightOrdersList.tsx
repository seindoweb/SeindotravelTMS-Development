import OrderStatusBadge from '@/Components/OrderStatusBadge';
import TableOnlySkeleton from '@/Components/Skeleton/TableOnlySkeleton';
import TableActionMenu from '@/Components/TableActionMenu';
import { TableHeader } from '@/Components/TableHeading/TableHeader';
import TablePaginate from '@/Components/TablePaginate';
import { formatDate, formatTime } from '@/helpers';
import { useDebounce } from '@/hooks/useDebounce';
import { api } from '@/libs/http/api';
import { OrderProductAttributeProps, Paginate, SupplierProps } from '@/types';
import {
    AlertCircle,
    Eye,
    Filter,
    Plane,
    RefreshCw,
    RotateCcw,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';

export interface FlightOrderItem extends OrderProductAttributeProps {
    supplier_source?: string | null;
    supplier?: SupplierProps | null;
}

interface FlightOrdersApiResponse {
    status: string;
    results: Paginate<FlightOrderItem>;
}

const ORDER_STATUS_OPTIONS = [
    { value: '', label: 'All Order Statuses' },
    { value: 'B', label: 'Booking' },
    { value: 'P', label: 'On Progress' },
    { value: 'C', label: 'Confirmed' },
    { value: 'D', label: 'Done' },
    { value: 'A', label: 'Aborted' },
    { value: 'F', label: 'Failed' },
    { value: 'E', label: 'Expired' },
    { value: 'X', label: 'Canceled' },
];

const PAYMENT_STATUS_OPTIONS = [
    { value: '', label: 'All Payment Statuses' },
    { value: 'paid', label: 'Paid' },
    { value: 'unpaid', label: 'Unpaid' },
    { value: 'pending', label: 'Pending' },
    { value: 'partially', label: 'Partially' },
    { value: 'expired', label: 'Expired' },
    { value: 'failed', label: 'Failed' },
];

const PaymentStatusText = ({ status }: { status?: string }) => {
    const s = (status || '').toLowerCase();
    let label = status || 'Unpaid';
    let colorClass = 'text-amber-500';

    if (s === 'paid') {
        label = 'Paid';
        colorClass = 'text-emerald-600';
    } else if (s === 'expired') {
        label = 'Expired';
        colorClass = 'text-red-500';
    } else if (s === 'failed') {
        label = 'Failed';
        colorClass = 'text-red-500';
    } else if (s === 'pending') {
        label = 'Pending';
        colorClass = 'text-amber-600';
    } else if (s === 'unpaid') {
        label = 'Unpaid';
        colorClass = 'text-amber-500';
    } else if (s === 'partially') {
        label = 'Partially';
        colorClass = 'text-purple-600';
    }

    return (
        <span className={`font-bold text-xs capitalize ${colorClass}`}>
            {label}
        </span>
    );
};

const formatCurrencyAmount = (
    amount?: string | number | null,
    currency?: string | null,
) => {
    if (amount === null || amount === undefined || amount === '') {
        return '-';
    }

    const numeric = Number(amount);
    if (Number.isNaN(numeric)) {
        return `${currency ? `${currency} ` : ''}${amount}`;
    }

    const formatted = new Intl.NumberFormat('en-US', {
        minimumFractionDigits: 0,
        maximumFractionDigits: 2,
    }).format(numeric);

    return `${currency || 'IDR'} ${formatted}`;
};

export default function FlightOrdersList() {
    const [searchQuery, setSearchQuery] = useState('');
    const debouncedSearch = useDebounce(searchQuery, 400);

    const [showFilters, setShowFilters] = useState(false);
    const [statusFilter, setStatusFilter] = useState('');
    const [paymentStatusFilter, setPaymentStatusFilter] = useState('');

    const [orders, setOrders] = useState<Paginate<FlightOrderItem> | null>(
        null,
    );
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    const fetchOrders = useCallback(
        async (
            urlOrPage: string | number = 1,
            search: string = debouncedSearch,
            status: string = statusFilter,
            paymentStatus: string = paymentStatusFilter,
        ) => {
            setLoading(true);
            setError(null);
            try {
                const params: Record<string, string | number> = {};
                if (search) params.search = search;
                if (status) params.status = status;
                if (paymentStatus) params.payment_status = paymentStatus;

                const isUrl =
                    typeof urlOrPage === 'string' &&
                    urlOrPage.startsWith('http');

                const res = isUrl
                    ? await api.get<FlightOrdersApiResponse>(urlOrPage)
                    : await api.get<FlightOrdersApiResponse>(
                          route('flight.orders.dataList'),
                          {
                              page: urlOrPage,
                              ...params,
                          },
                      );

                setOrders(res.results);
            } catch (err) {
                console.error('Failed to fetch flight orders:', err);
                setError('Failed to load flight orders. Please try again.');
            } finally {
                setLoading(false);
            }
        },
        [debouncedSearch, statusFilter, paymentStatusFilter],
    );

    useEffect(() => {
        fetchOrders(1, debouncedSearch, statusFilter, paymentStatusFilter);
    }, [debouncedSearch, statusFilter, paymentStatusFilter, fetchOrders]);

    const handleResetFilters = () => {
        setSearchQuery('');
        setStatusFilter('');
        setPaymentStatusFilter('');
    };

    const hasActiveFilters = Boolean(
        searchQuery || statusFilter || paymentStatusFilter,
    );

    const orderAttList = orders?.data || [];
    const totalOrders = orders?.total ?? orderAttList.length;

    return (
        <div className="mt-6">
            <div className="bg-white rounded-2xl shadow-sm overflow-hidden border border-[#E2E8F0]">
                <TableHeader
                    title="Flight Orders List"
                    subtitle={
                        <>
                            Total:{' '}
                            <span className="font-bold text-primary">
                                {totalOrders}
                            </span>{' '}
                            orders found
                        </>
                    }
                    searchValue={searchQuery}
                    onSearchChange={setSearchQuery}
                    actions={[
                        {
                            label: showFilters ? 'Hide Filter' : 'Filter',
                            icon: <Filter size={14} />,
                            variant:
                                showFilters || statusFilter || paymentStatusFilter
                                    ? 'primary'
                                    : 'secondary',
                            onClick: () => setShowFilters((prev) => !prev),
                        },
                    ]}
                />

                {showFilters && (
                    <div className="px-6 py-4 bg-slate-50/70 gap-3 flex flex-wrap items-end border-b border-[#E2E8F0]">
                        <div className="min-w-[180px] flex-1 sm:flex-none">
                            <label className="text-[11px] font-bold text-quaternary mb-1.5 block tracking-wider uppercase">
                                Order Status
                            </label>
                            <select
                                value={statusFilter}
                                onChange={(e) =>
                                    setStatusFilter(e.target.value)
                                }
                                className="w-full rounded-lg border-slate-200 bg-white px-3 py-2 text-xs font-medium text-primary focus:border-primary focus:ring-primary/20 border transition-colors"
                            >
                                {ORDER_STATUS_OPTIONS.map((opt) => (
                                    <option key={opt.value} value={opt.value}>
                                        {opt.label}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div className="min-w-[180px] flex-1 sm:flex-none">
                            <label className="text-[11px] font-bold text-quaternary mb-1.5 block tracking-wider uppercase">
                                Payment Status
                            </label>
                            <select
                                value={paymentStatusFilter}
                                onChange={(e) =>
                                    setPaymentStatusFilter(e.target.value)
                                }
                                className="w-full rounded-lg border-slate-200 bg-white px-3 py-2 text-xs font-medium text-primary focus:border-primary focus:ring-primary/20 border transition-colors"
                            >
                                {PAYMENT_STATUS_OPTIONS.map((opt) => (
                                    <option key={opt.value} value={opt.value}>
                                        {opt.label}
                                    </option>
                                ))}
                            </select>
                        </div>

                        {hasActiveFilters && (
                            <button
                                type="button"
                                onClick={handleResetFilters}
                                className="gap-1.5 px-3 py-2 text-xs font-semibold text-slate-600 bg-white border-slate-200 rounded-lg hover:bg-slate-100 inline-flex items-center border transition-colors"
                            >
                                <RotateCcw size={13} />
                                Reset
                            </button>
                        )}
                    </div>
                )}

                <div className="min-h-[300px] overflow-x-auto">
                    {loading ? (
                        <TableOnlySkeleton />
                    ) : error ? (
                        <div className="px-6 py-14 gap-3 flex flex-col items-center justify-center text-center">
                            <div className="w-11 h-11 rounded-full bg-rose-50 text-rose-500 flex items-center justify-center">
                                <AlertCircle size={22} />
                            </div>
                            <p className="text-sm font-semibold text-primary">
                                {error}
                            </p>
                            <button
                                type="button"
                                onClick={() =>
                                    fetchOrders(
                                        orders?.current_page || 1,
                                        debouncedSearch,
                                        statusFilter,
                                        paymentStatusFilter,
                                    )
                                }
                                className="gap-1.5 px-4 py-2 text-xs font-bold text-white bg-primary rounded-lg hover:opacity-90 inline-flex items-center transition-opacity"
                            >
                                <RefreshCw size={14} />
                                Try Again
                            </button>
                        </div>
                    ) : (
                        <table className="w-full border-collapse text-left">
                            <thead>
                                <tr className="bg-white border-b border-[#E2E8F0]">
                                    <th className="py-4 px-6 font-bold text-quaternary tracking-wider text-[10px] whitespace-nowrap uppercase">
                                        Customer
                                    </th>
                                    <th className="py-4 px-6 font-bold text-quaternary tracking-wider text-[10px] whitespace-nowrap uppercase">
                                        Order Code
                                    </th>
                                    <th className="py-4 px-6 font-bold text-quaternary tracking-wider text-[10px] whitespace-nowrap uppercase">
                                        Status
                                    </th>
                                    <th className="py-4 px-6 font-bold text-quaternary tracking-wider text-[10px] whitespace-nowrap uppercase">
                                        Payment
                                    </th>
                                    <th className="py-4 px-6 font-bold text-quaternary tracking-wider text-[10px] whitespace-nowrap uppercase">
                                        Admin
                                    </th>
                                    <th className="py-4 px-6 font-bold text-quaternary tracking-wider text-[10px] whitespace-nowrap uppercase">
                                        Order Date
                                    </th>
                                    <th className="py-4 px-6 font-bold text-quaternary tracking-wider text-right text-[10px] whitespace-nowrap uppercase">
                                        Actions
                                    </th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-[#E2E8F0]">
                                {orderAttList.length === 0 ? (
                                    <tr>
                                        <td
                                            colSpan={8}
                                            className="px-6 py-14 text-quaternary text-center"
                                        >
                                            <div className="gap-2 flex flex-col items-center justify-center">
                                                <Plane
                                                    size={36}
                                                    className="text-gray-300"
                                                />
                                                <p className="text-sm font-semibold text-gray-500">
                                                    No flight orders found.
                                                </p>
                                                {hasActiveFilters && (
                                                    <p className="text-xs text-gray-400">
                                                        Try adjusting your
                                                        search or filter
                                                        criteria.
                                                    </p>
                                                )}
                                            </div>
                                        </td>
                                    </tr>
                                ) : (
                                    orderAttList.map((orderAtt) => {
                                        const supplierCode =
                                            orderAtt.supplier?.code ||
                                            orderAtt.supplier_source;

                                        return (
                                            <tr
                                                key={orderAtt.index}
                                                className="hover:bg-gray-50/50 group transition-colors"
                                            >
                                                <td className="px-6 py-4">
                                                    <div className="flex flex-col">
                                                        <span className="text-xs font-bold text-primary">
                                                            {orderAtt?.order
                                                                ?.user
                                                                ?.full_name ??
                                                                'N/A'}
                                                        </span>
                                                        <span className="text-xs text-quaternary">
                                                            {orderAtt?.order
                                                                ?.user?.email ??
                                                                'N/A'}
                                                        </span>
                                                    </div>
                                                </td>

                                                <td className="px-6 py-4">
                                                    <div className="gap-1 flex flex-col items-start">
                                                        <div className="gap-1.5 flex items-center">
                                                            <div
                                                                className="px-2 py-1 bg-gray-100 rounded-md inline-flex items-center"
                                                                title={
                                                                    orderAtt.code
                                                                }
                                                            >
                                                                <span className="font-mono text-xs font-medium text-gray-700">
                                                                    {
                                                                        orderAtt.code
                                                                    }
                                                                </span>
                                                            </div>
                                                            {supplierCode && (
                                                                <span className="px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide rounded bg-blue-50 text-blue-700 border border-blue-200">
                                                                    {
                                                                        supplierCode
                                                                    }
                                                                </span>
                                                            )}
                                                        </div>
                                                        {orderAtt?.order
                                                            ?.invoice_number && (
                                                            <span className="text-[11px] font-mono text-quaternary">
                                                                {
                                                                    orderAtt
                                                                        .order
                                                                        .invoice_number
                                                                }
                                                            </span>
                                                        )}
                                                    </div>
                                                </td>

                                                <td className="px-6 py-4">
                                                    <OrderStatusBadge
                                                        status={
                                                            orderAtt?.order_status
                                                        }
                                                        withDot={true}
                                                        size="md"
                                                    />
                                                </td>

                                                <td className="px-6 py-4">
                                                    <div className="gap-0.5 flex flex-col">
                                                        <PaymentStatusText
                                                            status={
                                                                orderAtt?.order
                                                                    ?.payment_status ??
                                                                'unpaid'
                                                            }
                                                        />
                                                        <span className="text-xs font-medium text-quaternary">
                                                            {orderAtt?.order
                                                                ?.type_of_payment_desc ??
                                                                'N/A'}
                                                        </span>
                                                    </div>
                                                </td>

                                                <td className="px-6 py-4">
                                                    <span className="text-xs font-medium text-primary">
                                                        {orderAtt?.creator
                                                            ?.full_name ??
                                                            'N/A'}
                                                    </span>
                                                </td>

                                                <td className="px-6 py-4 whitespace-nowrap">
                                                    <div className="sm:text-left flex flex-col text-right">
                                                        <span className="text-xs font-bold text-primary">
                                                            {formatDate(
                                                                orderAtt.created_at,
                                                            )}
                                                        </span>
                                                        <span className="text-xs text-quaternary">
                                                            {formatTime(
                                                                orderAtt.created_at,
                                                            )}
                                                        </span>
                                                    </div>
                                                </td>

                                                <td className="px-6 py-4 text-right">
                                                    <TableActionMenu
                                                        menuWidth="w-48"
                                                        groups={[
                                                            [
                                                                {
                                                                    label: 'View Details',
                                                                    icon: (
                                                                        <Eye
                                                                            size={
                                                                                16
                                                                            }
                                                                        />
                                                                    ),
                                                                    href: route(
                                                                        'flight.orders.show',
                                                                        orderAtt.code_for_url,
                                                                    ),
                                                                },
                                                            ],
                                                        ]}
                                                    />
                                                </td>
                                            </tr>
                                        );
                                    })
                                )}
                            </tbody>
                        </table>
                    )}
                </div>

                {orders && orders.last_page > 1 && (
                    <TablePaginate
                        page={orders}
                        loading={loading}
                        onNavigate={(url) =>
                            fetchOrders(
                                url,
                                debouncedSearch,
                                statusFilter,
                                paymentStatusFilter,
                            )
                        }
                    />
                )}
            </div>
        </div>
    );
}
