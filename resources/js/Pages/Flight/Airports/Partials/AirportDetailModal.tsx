import Skeleton from '@/Components/Skeleton/Skeleton';
import { formatDatetime } from '@/helpers';
import { flightMicroserviceApi } from '@/libs/http/mikroserviceApi';
import { router } from '@inertiajs/react';
import {
    Check,
    Copy,
    Edit3,
    ExternalLink,
    Globe,
    Hash,
    MapPin,
    Navigation,
    Plane,
    Tag,
    X,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { AirportItem } from './ListAirportTable';

type AirportDetailModalProps = {
    isOpen: boolean;
    onClose: () => void;
    airport: AirportItem | null;
};

interface AirportDetailApiResponse {
    meta: {
        message: string;
        code: number;
        status: string;
    };
    data: AirportItem;
}

const formatTypeLabel = (type?: string) => {
    if (!type) return 'Unknown';
    return type
        .replace(/_/g, ' ')
        .replace(/\b\w/g, (c) => c.toUpperCase());
};

export default function AirportDetailModal({
    isOpen,
    onClose,
    airport,
}: AirportDetailModalProps) {
    const [detail, setDetail] = useState<AirportItem | null>(airport);
    const [loading, setLoading] = useState(false);
    const [copiedCode, setCopiedCode] = useState<string | null>(null);

    useEffect(() => {
        if (!isOpen) return;
        document.body.style.overflow = 'hidden';
        const handler = (e: KeyboardEvent) => {
            if (e.key === 'Escape') onClose();
        };
        window.addEventListener('keydown', handler);
        return () => {
            document.body.style.overflow = '';
            window.removeEventListener('keydown', handler);
        };
    }, [isOpen, onClose]);

    useEffect(() => {
        if (!isOpen || !airport?.key) return;

        setDetail(airport);
        let isMounted = true;
        setLoading(true);

        flightMicroserviceApi
            .post<AirportDetailApiResponse>('/airport-data/detail', {
                key: airport.key,
            })
            .then((res) => {
                if (isMounted && res.data?.data) {
                    setDetail(res.data.data);
                }
            })
            .catch((err) => {
                console.error('Failed to fetch airport details:', err);
            })
            .finally(() => {
                if (isMounted) setLoading(false);
            });

        return () => {
            isMounted = false;
        };
    }, [isOpen, airport]);

    if (!isOpen || !airport) return null;

    const current = detail || airport;
    const isScheduled = current.scheduledService?.toLowerCase() === 'yes';

    const handleCopy = (val: string, label: string) => {
        if (!val) return;
        if (navigator.clipboard && window.isSecureContext) {
            navigator.clipboard.writeText(val);
        } else {
            const ta = document.createElement('textarea');
            ta.value = val;
            ta.style.position = 'fixed';
            ta.style.left = '-999999px';
            document.body.appendChild(ta);
            ta.select();
            document.execCommand('copy');
            ta.remove();
        }
        setCopiedCode(label);
        setTimeout(() => setCopiedCode(null), 1300);
    };

    const handleEdit = () => {
        try {
            sessionStorage.setItem(
                'selected_airport_edit',
                JSON.stringify(current),
            );
        } catch {
            // Ignore storage errors
        }
        onClose();
        router.visit(route('flight.airports.edit', current.key));
    };

    const codeItems = [
        { label: 'IATA Code', value: current.iataCode },
        { label: 'ICAO Code', value: current.icaoCode },
        { label: 'Ident', value: current.ident },
        { label: 'GPS Code', value: current.gpsCode },
        { label: 'Local Code', value: current.localCode },
    ];

    return (
        <>
            <div
                className="inset-0 bg-black/60 backdrop-blur-sm fixed z-[100] transition-opacity"
                onClick={onClose}
            />

            <div className="inset-0 p-3 sm:p-6 fixed z-[110] flex items-center justify-center">
                <div
                    className="bg-white rounded-2xl shadow-2xl max-w-2xl relative flex max-h-[92vh] w-full flex-col overflow-hidden"
                    onClick={(e) => e.stopPropagation()}
                >
                    <div className="from-slate-900 via-slate-800 to-primary text-white p-5 relative shrink-0 overflow-hidden bg-gradient-to-br">
                        <button
                            type="button"
                            onClick={onClose}
                            title="Close (Esc)"
                            className="top-4 right-4 p-2 bg-black/20 hover:bg-black/40 text-white backdrop-blur-sm absolute z-20 cursor-pointer rounded-full transition-all"
                        >
                            <X size={10} />
                        </button>

                        <div className="-right-8 -bottom-10 pointer-events-none absolute opacity-10 select-none">
                            <Plane size={180} />
                        </div>

                        <div className="gap-4 relative z-10 flex items-center">
                            <div className="w-12 h-12 p-1 rounded-2xl bg-white/10 backdrop-blur-md border-white/20 text-base font-black text-white shadow-inner font-mono flex shrink-0 items-center justify-center border">
                                {current.iataCode || <Plane size={20} />}
                            </div>
                            <div className="min-w-0 pr-8 flex-1">
                                <h2 className="text-base sm:text-lg font-black text-white leading-tight truncate">
                                    {current.name}
                                </h2>
                                <div className="gap-2 mt-2 text-xs text-white/80 flex flex-wrap items-center">
                                    <span className="gap-1 bg-white/15 backdrop-blur-sm border-white/20 px-2.5 py-0.5 font-semibold text-white inline-flex items-center rounded-full border">
                                        <Tag size={11} />
                                        {formatTypeLabel(current.type)}
                                    </span>
                                    <span
                                        className={`gap-1 backdrop-blur-sm px-2.5 py-0.5 font-semibold inline-flex items-center rounded-full border ${
                                            isScheduled
                                                ? 'bg-emerald-500/20 border-emerald-300/30 text-emerald-100'
                                                : 'bg-white/10 border-white/20 text-white/75'
                                        }`}
                                    >
                                        Scheduled: {isScheduled ? 'Yes' : 'No'}
                                    </span>
                                    <span className="font-mono text-white/60 ml-auto text-[11px]">
                                        Key: #{current.key}
                                    </span>
                                </div>
                            </div>
                        </div>
                    </div>

                    <div className="p-5 sm:p-6 space-y-5 flex-1 overflow-y-auto">
                        {loading ? (
                            <div className="space-y-4">
                                <div className="sm:grid-cols-3 gap-2.5 grid grid-cols-2">
                                    <Skeleton className="h-16 rounded-xl" />
                                    <Skeleton className="h-16 rounded-xl" />
                                    <Skeleton className="h-16 rounded-xl" />
                                </div>
                                <Skeleton className="h-32 rounded-2xl" />
                                <Skeleton className="h-24 rounded-2xl" />
                            </div>
                        ) : (
                            <>
                                <div className="bg-slate-50/80 border-slate-200/80 rounded-2xl p-4 sm:p-5 space-y-3 border">
                                    <div className="gap-2 flex items-center justify-between">
                                        <div className="gap-2 flex items-center">
                                            <Hash
                                                size={16}
                                                className="text-primary"
                                            />
                                            <h4 className="text-xs font-bold tracking-wider text-gray-700 uppercase">
                                                Identifiers & Codes
                                            </h4>
                                        </div>
                                        {current.version && (
                                            <span className="font-mono font-bold bg-primary/10 text-primary border-primary/20 px-2.5 py-0.5 rounded-full border text-[10px]">
                                                {current.version}
                                            </span>
                                        )}
                                    </div>

                                    <div className="sm:grid-cols-3 gap-2.5 grid grid-cols-2">
                                        {codeItems.map((item) => {
                                            const isCopied =
                                                copiedCode === item.label;
                                            return (
                                                <div
                                                    key={item.label}
                                                    className="bg-white rounded-xl border-slate-200/70 px-3 py-2.5 flex items-center justify-between border"
                                                >
                                                    <div className="min-w-0">
                                                        <span className="tracking-wider text-gray-400 font-bold block text-[10px] uppercase">
                                                            {item.label}
                                                        </span>
                                                        <span className="text-sm font-mono font-black text-gray-900 mt-0.5 block truncate">
                                                            {item.value || '—'}
                                                        </span>
                                                    </div>
                                                    {item.value && (
                                                        <button
                                                            type="button"
                                                            onClick={() =>
                                                                handleCopy(
                                                                    item.value,
                                                                    item.label,
                                                                )
                                                            }
                                                            title={`Copy ${item.label}`}
                                                            className="p-1.5 text-slate-400 hover:text-primary hover:bg-slate-100 rounded-lg cursor-pointer transition-colors"
                                                        >
                                                            {isCopied ? (
                                                                <Check
                                                                    size={13}
                                                                    className="text-emerald-600 stroke-[2.5]"
                                                                />
                                                            ) : (
                                                                <Copy
                                                                    size={13}
                                                                />
                                                            )}
                                                        </button>
                                                    )}
                                                </div>
                                            );
                                        })}
                                    </div>
                                </div>

                                <div className="bg-slate-50/80 border-slate-200/80 rounded-2xl p-4 sm:p-5 space-y-3 border">
                                    <div className="gap-2 flex items-center">
                                        <MapPin
                                            size={16}
                                            className="text-primary"
                                        />
                                        <h4 className="text-xs font-bold tracking-wider text-gray-700 uppercase">
                                            Location & Coordinates
                                        </h4>
                                    </div>

                                    <div className="sm:grid-cols-2 gap-3 grid grid-cols-1">
                                        <div className="bg-white/90 rounded-xl border-slate-200/60 p-3 border">
                                            <span className="tracking-wider text-gray-400 font-bold block text-[10px] uppercase">
                                                Municipality / City
                                            </span>
                                            <span className="text-xs font-bold text-gray-800 mt-1 block">
                                                {current.municipality || '—'}
                                            </span>
                                        </div>

                                        <div className="bg-white/90 rounded-xl border-slate-200/60 p-3 border">
                                            <span className="tracking-wider text-gray-400 font-bold block text-[10px] uppercase">
                                                Country / Region / Continent
                                            </span>
                                            <span className="text-xs font-bold text-gray-800 mt-1 font-mono block">
                                                {[
                                                    current.isoCountry,
                                                    current.isoRegion,
                                                    current.continent,
                                                ]
                                                    .filter(Boolean)
                                                    .join(' • ') || '—'}
                                            </span>
                                        </div>
                                    </div>

                                    <div className="sm:grid-cols-3 gap-3 grid grid-cols-1">
                                        <div className="bg-white/90 rounded-xl border-slate-200/60 p-3 border">
                                            <span className="tracking-wider text-gray-400 font-bold gap-1 flex items-center text-[10px] uppercase">
                                                <Navigation size={10} />
                                                Latitude
                                            </span>
                                            <span className="text-xs font-mono font-bold text-gray-800 mt-1 block">
                                                {current.latitude ?? '—'}
                                            </span>
                                        </div>

                                        <div className="bg-white/90 rounded-xl border-slate-200/60 p-3 border">
                                            <span className="tracking-wider text-gray-400 font-bold gap-1 flex items-center text-[10px] uppercase">
                                                <Navigation size={10} />
                                                Longitude
                                            </span>
                                            <span className="text-xs font-mono font-bold text-gray-800 mt-1 block">
                                                {current.longitude ?? '—'}
                                            </span>
                                        </div>

                                        <div className="bg-white/90 rounded-xl border-slate-200/60 p-3 border">
                                            <span className="tracking-wider text-gray-400 font-bold block text-[10px] uppercase">
                                                Elevation
                                            </span>
                                            <span className="text-xs font-mono font-bold text-gray-800 mt-1 block">
                                                {current.elevationFt ?? 0} ft
                                            </span>
                                        </div>
                                    </div>
                                </div>

                                <div className="bg-slate-50/80 border-slate-200/80 rounded-2xl p-4 sm:p-5 space-y-3 border">
                                    <div className="gap-2 flex items-center">
                                        <Globe
                                            size={16}
                                            className="text-primary"
                                        />
                                        <h4 className="text-xs font-bold tracking-wider text-gray-700 uppercase">
                                            Links & Metadata
                                        </h4>
                                    </div>

                                    <div className="sm:grid-cols-2 gap-3 grid grid-cols-1">
                                        <div className="bg-white/90 rounded-xl border-slate-200/60 p-3 border">
                                            <span className="tracking-wider text-gray-400 font-bold block text-[10px] uppercase">
                                                Official Website
                                            </span>
                                            {current.homeLink ? (
                                                <a
                                                    href={current.homeLink}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    className="text-xs font-semibold text-blue-600 hover:underline mt-1 gap-1 inline-flex items-center break-all"
                                                >
                                                    <span className="truncate max-w-[210px]">
                                                        {current.homeLink}
                                                    </span>
                                                    <ExternalLink
                                                        size={11}
                                                        className="shrink-0"
                                                    />
                                                </a>
                                            ) : (
                                                <span className="text-xs text-gray-400 mt-1 block">
                                                    —
                                                </span>
                                            )}
                                        </div>

                                        <div className="bg-white/90 rounded-xl border-slate-200/60 p-3 border">
                                            <span className="tracking-wider text-gray-400 font-bold block text-[10px] uppercase">
                                                Wikipedia
                                            </span>
                                            {current.wikipediaLink ? (
                                                <a
                                                    href={current.wikipediaLink}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    className="text-xs font-semibold text-blue-600 hover:underline mt-1 gap-1 inline-flex items-center break-all"
                                                >
                                                    <span className="truncate max-w-[210px]">
                                                        {current.wikipediaLink}
                                                    </span>
                                                    <ExternalLink
                                                        size={11}
                                                        className="shrink-0"
                                                    />
                                                </a>
                                            ) : (
                                                <span className="text-xs text-gray-400 mt-1 block">
                                                    —
                                                </span>
                                            )}
                                        </div>
                                    </div>

                                    {current.keywords && (
                                        <div className="bg-white/90 rounded-xl border-slate-200/60 p-3 border">
                                            <span className="tracking-wider text-gray-400 font-bold block text-[10px] uppercase">
                                                Keywords
                                            </span>
                                            <span className="text-xs font-medium text-gray-700 mt-1 block">
                                                {current.keywords}
                                            </span>
                                        </div>
                                    )}

                                    <div className="text-slate-400 gap-2 pt-1 flex flex-wrap justify-between text-[11px]">
                                        <span>
                                            Created:{' '}
                                            {current.createdAt
                                                ? formatDatetime(
                                                      current.createdAt,
                                                  )
                                                : '—'}
                                        </span>
                                        <span>
                                            Updated:{' '}
                                            {current.updatedAt
                                                ? formatDatetime(
                                                      current.updatedAt,
                                                  )
                                                : '—'}
                                        </span>
                                    </div>
                                </div>
                            </>
                        )}
                    </div>

                    <div className="from-primary/5 to-primary/10 border-slate-200 px-6 py-4 shrink-0 border-t bg-gradient-to-br">
                        <div className="gap-3 flex flex-wrap items-center justify-between">
                            <div>
                                <span className="tracking-wider text-gray-400 font-bold block text-[11px] uppercase">
                                    Airport Master Data
                                </span>
                                <span className="text-sm font-bold text-gray-700 mt-0.5 block">
                                    Flight microservice record
                                </span>
                            </div>

                            <div className="gap-2 flex items-center">
                                <button
                                    type="button"
                                    onClick={onClose}
                                    className="rounded-xl border-gray-300 bg-white px-4 py-2 text-xs font-bold text-gray-700 shadow-sm hover:bg-gray-50 cursor-pointer border transition-all active:scale-[0.98]"
                                >
                                    Close
                                </button>

                                <button
                                    type="button"
                                    onClick={handleEdit}
                                    className="gap-1.5 rounded-xl bg-primary px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-primary-dark inline-flex cursor-pointer items-center transition-all active:scale-[0.98]"
                                >
                                    <Edit3 size={13} />
                                    Edit Airport
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </>
    );
}
