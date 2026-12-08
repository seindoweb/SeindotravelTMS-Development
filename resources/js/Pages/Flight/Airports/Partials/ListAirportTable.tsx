import ConfirmModal from '@/Components/ConfirmModal';
import { triggerFlashMessage } from '@/Components/FlashMessage';
import TableOnlySkeleton from '@/Components/Skeleton/TableOnlySkeleton';
import TableActionMenu from '@/Components/TableActionMenu';
import { TableHeader } from '@/Components/TableHeading/TableHeader';
import TablePaginate from '@/Components/TablePaginate';
import { useDebounce } from '@/hooks/useDebounce';
import { flightMicroserviceApi } from '@/libs/http/mikroserviceApi';
import { Paginate } from '@/types';
import { router } from '@inertiajs/react';
import {
    AlertCircle,
    Edit,
    Eye,
    MapPin,
    Plane,
    Plus,
    RefreshCw,
    Trash2,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import AirportDetailModal from './AirportDetailModal';

export interface AirportItem {
    key: number;
    version: string;
    ident: string;
    type: string;
    name: string;
    latitude: number;
    longitude: number;
    elevationFt: number;
    continent: string;
    isoCountry: string;
    isoRegion: string;
    municipality: string;
    scheduledService: string;
    icaoCode: string;
    iataCode: string;
    gpsCode: string;
    localCode: string;
    homeLink: string;
    wikipediaLink: string;
    keywords: string;
    createdAt: string;
    updatedAt: string;
}

interface AirportApiLabel {
    label: string;
    active: boolean;
}

interface AirportListApiResponse {
    meta: {
        message: string;
        code: number;
        status: string;
    };
    data: {
        results: AirportItem[];
        page: number;
        per_page: number;
        total: number;
        last_page: number;
        has_next: boolean;
        has_prev: boolean;
        labels: AirportApiLabel[];
    };
}

const formatAirportType = (type?: string) => {
    if (!type) return { label: 'Unknown', badge: 'bg-slate-100 text-slate-600 border-slate-200' };
    switch (type.toLowerCase()) {
        case 'large_airport':
            return {
                label: 'Large Airport',
                badge: 'bg-blue-50 text-blue-700 border-blue-200',
            };
        case 'medium_airport':
            return {
                label: 'Medium Airport',
                badge: 'bg-indigo-50 text-indigo-700 border-indigo-200',
            };
        case 'small_airport':
            return {
                label: 'Small Airport',
                badge: 'bg-amber-50 text-amber-700 border-amber-200',
            };
        case 'heliport':
            return {
                label: 'Heliport',
                badge: 'bg-purple-50 text-purple-700 border-purple-200',
            };
        case 'seaplane_base':
            return {
                label: 'Seaplane Base',
                badge: 'bg-cyan-50 text-cyan-700 border-cyan-200',
            };
        case 'closed':
            return {
                label: 'Closed',
                badge: 'bg-rose-50 text-rose-700 border-rose-200',
            };
        default:
            return {
                label: type
                    .replace(/_/g, ' ')
                    .replace(/\b\w/g, (c) => c.toUpperCase()),
                badge: 'bg-slate-100 text-slate-600 border-slate-200',
            };
    }
};

export default function ListAirportTable() {
    const [search, setSearch] = useState('');
    const debouncedSearch = useDebounce(search, 400);
    const [pageData, setPageData] = useState<Paginate<AirportItem> | null>(
        null,
    );
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [selectedAirport, setSelectedAirport] = useState<AirportItem | null>(
        null,
    );
    const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);

    const [itemToDelete, setItemToDelete] = useState<AirportItem | null>(null);
    const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
    const [isDeleting, setIsDeleting] = useState(false);

    const fetchAirports = useCallback(
        async (targetPage: number = 1, searchQuery: string = '') => {
            setLoading(true);
            setError(null);

            try {
                const res =
                    await flightMicroserviceApi.get<AirportListApiResponse>(
                        '/airport-data/list',
                        {
                            params: {
                                search: searchQuery,
                                page: targetPage,
                            },
                        },
                    );

                const payload = res.data?.data;
                if (!payload) {
                    setPageData(null);
                    return;
                }

                const currentPage = payload.page ?? 1;
                const perPage = payload.per_page ?? 10;
                const total = payload.total ?? 0;
                const results = payload.results ?? [];

                const mappedLinks = (payload.labels ?? [])
                    .filter((l) => {
                        const lower = l.label.toLowerCase();
                        return (
                            !lower.includes('previous') &&
                            !lower.includes('next')
                        );
                    })
                    .map((l) => {
                        const isEllipsis =
                            l.label === '…' || l.label === '...';
                        return {
                            label: isEllipsis ? '...' : l.label,
                            url: isEllipsis ? null : l.label,
                            active: l.active,
                        };
                    });

                setPageData({
                    data: results,
                    current_page: currentPage,
                    per_page: perPage,
                    total,
                    last_page: payload.last_page ?? 1,
                    from:
                        results.length > 0
                            ? (currentPage - 1) * perPage + 1
                            : 0,
                    to: (currentPage - 1) * perPage + results.length,
                    prev_page_url: payload.has_prev
                        ? String(currentPage - 1)
                        : undefined,
                    next_page_url: payload.has_next
                        ? String(currentPage + 1)
                        : undefined,
                    links: mappedLinks,
                });
            } catch (err: any) {
                console.error('Failed to fetch airports:', err);
                setError(
                    err?.response?.data?.meta?.message ||
                        err?.message ||
                        'Failed to load airport data from flight service.',
                );
            } finally {
                setLoading(false);
            }
        },
        [],
    );

    useEffect(() => {
        fetchAirports(1, debouncedSearch);
    }, [debouncedSearch, fetchAirports]);

    const handleDeleteClick = (airport: AirportItem) => {
        setItemToDelete(airport);
        setIsDeleteModalOpen(true);
    };

    const confirmDelete = async () => {
        if (!itemToDelete) return;
        setIsDeleting(true);
        try {
            await flightMicroserviceApi.post('/airport-data/destroy', {
                key: itemToDelete.key,
            });
            setIsDeleteModalOpen(false);
            setItemToDelete(null);
            triggerFlashMessage('success', 'Airport deleted successfully!');
            fetchAirports(pageData?.current_page || 1, debouncedSearch);
        } catch (err: any) {
            console.error('Failed to delete airport:', err);
            const msg =
                err?.response?.data?.meta?.message ||
                err?.response?.data?.message ||
                err?.message ||
                'Failed to delete airport.';
            triggerFlashMessage('error', msg);
        } finally {
            setIsDeleting(false);
        }
    };

    const items = pageData?.data ?? [];

    return (
        <div className="bg-white rounded-2xl shadow-sm overflow-hidden border border-[#E2E8F0]">
            <TableHeader
                title="Airports"
                subtitle={
                    pageData
                        ? `Total ${pageData.total.toLocaleString('en-US')} airports registered in flight service`
                        : 'Manage airport master data for flight operations'
                }
                searchValue={search}
                onSearchChange={setSearch}
                actions={[
                    {
                        label: 'Add Airport',
                        icon: <Plus size={16} strokeWidth={2.5} />,
                        onClick: () =>
                            router.visit(route('flight.airports.create')),
                    },
                ]}
            />

            {error && (
                <div className="mx-6 mt-4 p-4 rounded-xl bg-rose-50 border-rose-200 text-rose-800 text-xs gap-3 flex items-center justify-between border">
                    <div className="gap-2.5 flex items-center">
                        <AlertCircle
                            size={16}
                            className="text-rose-600 shrink-0"
                        />
                        <span className="font-medium">{error}</span>
                    </div>
                    <button
                        type="button"
                        onClick={() =>
                            fetchAirports(
                                pageData?.current_page || 1,
                                debouncedSearch,
                            )
                        }
                        className="gap-1.5 px-3 py-1.5 bg-white border-rose-200 text-rose-700 hover:bg-rose-100 font-bold rounded-lg inline-flex shrink-0 cursor-pointer items-center border transition-colors"
                    >
                        <RefreshCw size={12} />
                        Retry
                    </button>
                </div>
            )}

            <div className="min-h-[300px] overflow-x-auto">
                {loading ? (
                    <TableOnlySkeleton />
                ) : (
                    <table className="w-full border-collapse text-left">
                        <thead>
                            <tr className="border-b border-[#E2E8F0] bg-[#F8FAFC]">
                                <th className="py-3.5 px-6 text-xs font-bold text-primary">
                                    Airport
                                </th>
                                <th className="py-3.5 px-6 text-xs font-bold text-primary">
                                    IATA / ICAO
                                </th>
                                <th className="py-3.5 px-6 text-xs font-bold text-primary">
                                    Type
                                </th>
                                <th className="py-3.5 px-6 text-xs font-bold text-primary">
                                    Location
                                </th>
                                <th className="py-3.5 px-6 text-xs font-bold text-primary">
                                    Scheduled
                                </th>
                                <th className="py-3.5 px-6 text-xs font-bold text-primary">
                                    Coordinates
                                </th>
                                <th className="py-3.5 px-6 text-xs font-bold text-primary text-right">
                                    Actions
                                </th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-[#E2E8F0]">
                            {items.length === 0 ? (
                                <tr>
                                    <td
                                        colSpan={7}
                                        className="py-12 px-6 text-sm text-quaternary text-center"
                                    >
                                        No airports found.
                                    </td>
                                </tr>
                            ) : (
                                items.map((airport) => {
                                    const typeMeta = formatAirportType(
                                        airport.type,
                                    );
                                    const isScheduled =
                                        airport.scheduledService?.toLowerCase() ===
                                        'yes';

                                    return (
                                        <tr
                                            key={airport.key}
                                            className="hover:bg-gray-50/50 transition-colors"
                                        >
                                            <td className="py-4 px-6">
                                                <div className="gap-3 flex items-center">
                                                    <div className="w-9 h-9 rounded-xl bg-slate-100 text-primary flex shrink-0 items-center justify-center border border-[#E2E8F0]">
                                                        <Plane size={16} />
                                                    </div>
                                                    <div className="min-w-0">
                                                        <div className="text-xs font-bold text-primary truncate max-w-[260px]">
                                                            {airport.name}
                                                        </div>
                                                        <div className="text-quaternary text-[11px] mt-0.5 truncate max-w-[260px]">
                                                            {airport.municipality ||
                                                                '—'}
                                                            {airport.isoRegion
                                                                ? ` • ${airport.isoRegion}`
                                                                : ''}
                                                        </div>
                                                    </div>
                                                </div>
                                            </td>

                                            <td className="py-4 px-6 whitespace-nowrap">
                                                <div className="gap-1.5 flex items-center">
                                                    {airport.iataCode ? (
                                                        <span className="font-mono text-xs font-extrabold px-2 py-0.5 rounded-md bg-primary text-white tracking-wider">
                                                            {airport.iataCode}
                                                        </span>
                                                    ) : (
                                                        <span className="font-mono text-xs text-slate-400">
                                                            —
                                                        </span>
                                                    )}
                                                    <span className="font-mono text-quaternary text-[11px]">
                                                        /{' '}
                                                        {airport.icaoCode ||
                                                            airport.ident ||
                                                            '—'}
                                                    </span>
                                                </div>
                                            </td>

                                            <td className="py-4 px-6 whitespace-nowrap">
                                                <span
                                                    className={`px-2.5 py-0.5 text-[11px] font-semibold inline-flex items-center rounded-full border ${typeMeta.badge}`}
                                                >
                                                    {typeMeta.label}
                                                </span>
                                            </td>

                                            <td className="py-4 px-6 whitespace-nowrap">
                                                <div className="gap-1.5 text-xs font-bold text-primary flex items-center">
                                                    <MapPin
                                                        size={13}
                                                        className="text-quaternary shrink-0"
                                                    />
                                                    <span>
                                                        {airport.isoCountry ||
                                                            '—'}
                                                    </span>
                                                    {airport.continent && (
                                                        <span className="text-quaternary font-medium text-[11px]">
                                                            ({airport.continent}
                                                            )
                                                        </span>
                                                    )}
                                                </div>
                                            </td>

                                            <td className="py-4 px-6 whitespace-nowrap">
                                                <span
                                                    className={`px-2.5 py-0.5 text-[11px] font-semibold inline-flex items-center rounded-full border ${
                                                        isScheduled
                                                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                                            : 'bg-slate-100 text-slate-600 border-slate-200'
                                                    }`}
                                                >
                                                    {isScheduled ? 'Yes' : 'No'}
                                                </span>
                                            </td>

                                            <td className="py-4 px-6 whitespace-nowrap">
                                                <div className="font-mono text-slate-700 text-[11px]">
                                                    {typeof airport.latitude ===
                                                    'number'
                                                        ? airport.latitude.toFixed(
                                                              4,
                                                          )
                                                        : '—'}
                                                    ,{' '}
                                                    {typeof airport.longitude ===
                                                    'number'
                                                        ? airport.longitude.toFixed(
                                                              4,
                                                          )
                                                        : '—'}
                                                </div>
                                                <div className="text-quaternary text-[10px] mt-0.5">
                                                    Elev:{' '}
                                                    {airport.elevationFt ?? 0}{' '}
                                                    ft
                                                </div>
                                            </td>

                                            <td className="py-4 px-6 text-right">
                                                <TableActionMenu
                                                    menuWidth="w-44"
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
                                                                onClick: () => {
                                                                    setSelectedAirport(
                                                                        airport,
                                                                    );
                                                                    setIsDetailModalOpen(
                                                                        true,
                                                                    );
                                                                },
                                                            },
                                                            {
                                                                label: 'Edit Airport',
                                                                icon: (
                                                                    <Edit
                                                                        size={
                                                                            16
                                                                        }
                                                                    />
                                                                ),
                                                                onClick: () => {
                                                                    try {
                                                                        sessionStorage.setItem(
                                                                            'selected_airport_edit',
                                                                            JSON.stringify(
                                                                                airport,
                                                                            ),
                                                                        );
                                                                    } catch {
                                                                        // Ignore storage errors
                                                                    }
                                                                    router.visit(
                                                                        route(
                                                                            'flight.airports.edit',
                                                                            airport.key,
                                                                        ),
                                                                    );
                                                                },
                                                            },
                                                        ],
                                                        [
                                                            {
                                                                label: 'Delete Airport',
                                                                icon: (
                                                                    <Trash2
                                                                        size={
                                                                            16
                                                                        }
                                                                    />
                                                                ),
                                                                variant:
                                                                    'danger',
                                                                onClick: () =>
                                                                    handleDeleteClick(
                                                                        airport,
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

            {pageData && (
                <TablePaginate
                    page={pageData}
                    loading={loading}
                    onNavigate={(targetPage) =>
                        fetchAirports(Number(targetPage), debouncedSearch)
                    }
                />
            )}

            <AirportDetailModal
                isOpen={isDetailModalOpen}
                onClose={() => setIsDetailModalOpen(false)}
                airport={selectedAirport}
            />

            <ConfirmModal
                isOpen={isDeleteModalOpen}
                onClose={() => {
                    if (!isDeleting) {
                        setIsDeleteModalOpen(false);
                        setItemToDelete(null);
                    }
                }}
                onConfirm={confirmDelete}
                title="Delete Airport"
                message={
                    itemToDelete
                        ? `Are you sure you want to permanently delete "${itemToDelete.name}" (${itemToDelete.iataCode || itemToDelete.ident})? This action cannot be undone.`
                        : 'Are you sure you want to delete this airport?'
                }
                confirmText="Yes, Delete"
                cancelText="Cancel"
                isProcessing={isDeleting}
            />
        </div>
    );
}
