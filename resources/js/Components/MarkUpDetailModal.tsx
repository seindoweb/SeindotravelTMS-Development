import Skeleton from '@/Components/Skeleton/Skeleton';
import { formatDate, formatNumber } from '@/helpers';
import { hotelMicroserviceApi } from '@/libs/http/mikroserviceApi';
import { MarkupHotelProps } from '@/types';
import { router } from '@inertiajs/react';
import {
    AlertCircle,
    Calendar,
    Clock,
    Edit3,
    FileText,
    Percent,
    Tag,
    TrendingUp,
    User,
    X,
} from 'lucide-react';
import { useEffect, useState } from 'react';

type MarkUpDetailModalProps = {
    isOpen: boolean;
    onClose: () => void;
    markupKey: string | number | null;
    title?: string;
};

export default function MarkUpDetailModal({
    isOpen,
    onClose,
    markupKey,
    title = 'Markup Details',
}: MarkUpDetailModalProps) {
    const [loading, setLoading] = useState(false);
    const [data, setData] = useState<MarkupHotelProps | null>(null);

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
        if (!isOpen || markupKey === null) return;

        let isMounted = true;
        setLoading(true);
        setData(null);

        hotelMicroserviceApi
            .post('/markup-rule/detail', { key: markupKey })
            .then((res) => {
                if (isMounted && res.data?.data) {
                    setData(res.data.data);
                }
            })
            .catch((error) => {
                console.error('Failed to fetch markup detail:', error);
            })
            .finally(() => {
                if (isMounted) setLoading(false);
            });

        return () => {
            isMounted = false;
        };
    }, [isOpen, markupKey]);

    if (!isOpen) return null;

    const isActive = Boolean(data?.isActive || (data as any)?.['isActive ']);
    const scopeLabel =
        data?.scopeType === 'htl'
            ? 'Hotel'
            : data?.scopeType === 'dst'
              ? 'Destination'
              : data?.scopeType || 'Markup Rule';

    const formattedValue = data
        ? data.markupType === 'fixed'
            ? `Rp ${formatNumber(data.markupValue)}`
            : `${data.markupValue}%`
        : '—';

    const handleEdit = () => {
        if (!data || markupKey === null) return;
        const targetRoute =
            data.scopeType === 'htl'
                ? route('hotel.markups.hotel.edit', markupKey)
                : route('hotel.markups.destination.edit', markupKey);
        onClose();
        router.visit(targetRoute);
    };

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
                            <TrendingUp size={180} />
                        </div>

                        <div className="gap-4 relative z-10 flex items-center">
                            <div className="w-12 h-12 rounded-2xl bg-white/10 backdrop-blur-md border-white/20 text-white shadow-inner flex shrink-0 items-center justify-center border">
                                <Percent size={24} />
                            </div>
                            <div className="min-w-0 pr-8 flex-1">
                                <h2 className="text-base sm:text-lg font-black text-white leading-tight truncate">
                                    {data?.name || title}
                                </h2>
                                <div className="gap-2 mt-2 text-xs text-white/80 flex flex-wrap items-center">
                                    <span className="gap-1 bg-white/15 backdrop-blur-sm border-white/20 px-2.5 py-0.5 font-semibold text-white inline-flex items-center rounded-full border">
                                        <Tag size={11} />
                                        {scopeLabel}
                                    </span>
                                    {data && (
                                        <span
                                            className={`gap-1 backdrop-blur-sm px-2.5 py-0.5 font-semibold inline-flex items-center rounded-full border ${
                                                isActive
                                                    ? 'bg-emerald-500/20 border-emerald-300/30 text-emerald-100'
                                                    : 'bg-rose-500/20 border-rose-300/30 text-rose-100'
                                            }`}
                                        >
                                            {isActive ? 'Active' : 'Inactive'}
                                        </span>
                                    )}
                                    {markupKey !== null && (
                                        <span className="font-mono text-white/60 ml-auto text-[11px]">
                                            Key: #{markupKey}
                                        </span>
                                    )}
                                </div>
                            </div>
                        </div>
                    </div>

                    <div className="p-5 sm:p-6 space-y-5 flex-1 overflow-y-auto">
                        {loading ? (
                            <div className="space-y-4">
                                <div className="sm:grid-cols-3 gap-2.5 grid grid-cols-1">
                                    <Skeleton className="h-16 rounded-xl" />
                                    <Skeleton className="h-16 rounded-xl" />
                                    <Skeleton className="h-16 rounded-xl" />
                                </div>
                                <Skeleton className="h-28 rounded-2xl" />
                                <Skeleton className="h-32 rounded-2xl" />
                            </div>
                        ) : data ? (
                            <>
                                <div className="bg-slate-50/80 border-slate-200/80 rounded-2xl p-4 sm:p-5 space-y-3 border">
                                    <div className="gap-2 flex items-center justify-between">
                                        <div className="gap-2 flex items-center">
                                            <TrendingUp
                                                size={16}
                                                className="text-primary"
                                            />
                                            <h4 className="text-xs font-bold tracking-wider text-gray-700 uppercase">
                                                Markup Configuration
                                            </h4>
                                        </div>
                                        <span className="font-bold bg-primary/10 text-primary border-primary/20 px-2.5 py-0.5 rounded-full border text-[10px] uppercase">
                                            {data.markupType}
                                        </span>
                                    </div>

                                    <div className="sm:grid-cols-3 gap-2.5 grid grid-cols-1">
                                        <div className="bg-white rounded-xl border-slate-200/70 px-3.5 py-2.5 border">
                                            <span className="tracking-wider text-gray-400 font-bold block text-[10px] uppercase">
                                                Scope Type
                                            </span>
                                            <span className="text-sm font-bold text-gray-900 mt-0.5 block">
                                                {scopeLabel}
                                            </span>
                                        </div>

                                        <div className="bg-white rounded-xl border-slate-200/70 px-3.5 py-2.5 border">
                                            <span className="tracking-wider text-gray-400 font-bold block text-[10px] uppercase">
                                                Markup Type
                                            </span>
                                            <span className="text-sm font-bold text-gray-900 mt-0.5 block capitalize">
                                                {data.markupType || '—'}
                                            </span>
                                        </div>

                                        <div className="bg-white rounded-xl border-slate-200/70 px-3.5 py-2.5 border">
                                            <span className="tracking-wider text-gray-400 font-bold block text-[10px] uppercase">
                                                Markup Value
                                            </span>
                                            <span className="text-base font-mono font-black text-primary mt-0.5 block">
                                                {formattedValue}
                                            </span>
                                        </div>
                                    </div>
                                </div>

                                <div className="bg-slate-50/80 border-slate-200/80 rounded-2xl p-4 sm:p-5 space-y-3 border">
                                    <div className="gap-2 flex items-center">
                                        <Calendar
                                            size={16}
                                            className="text-primary"
                                        />
                                        <h4 className="text-xs font-bold tracking-wider text-gray-700 uppercase">
                                            Validity Period
                                        </h4>
                                    </div>

                                    <div className="sm:grid-cols-2 gap-3 grid grid-cols-1">
                                        <div className="bg-white/90 rounded-xl border-slate-200/60 p-3 border">
                                            <span className="tracking-wider text-gray-400 font-bold block text-[10px] uppercase">
                                                Valid From
                                            </span>
                                            <span className="text-xs font-bold text-gray-800 mt-1 block">
                                                {data.validFrom
                                                    ? formatDate(data.validFrom)
                                                    : '—'}
                                            </span>
                                        </div>

                                        <div className="bg-white/90 rounded-xl border-slate-200/60 p-3 border">
                                            <span className="tracking-wider text-gray-400 font-bold block text-[10px] uppercase">
                                                Valid Until
                                            </span>
                                            <span className="text-xs font-bold text-gray-800 mt-1 block">
                                                {data.validUntil
                                                    ? formatDate(
                                                          data.validUntil,
                                                      )
                                                    : '—'}
                                            </span>
                                        </div>
                                    </div>
                                </div>

                                {data.description && (
                                    <div className="bg-slate-50/80 border-slate-200/80 rounded-2xl p-4 sm:p-5 space-y-2.5 border">
                                        <div className="gap-2 flex items-center">
                                            <FileText
                                                size={16}
                                                className="text-primary"
                                            />
                                            <h4 className="text-xs font-bold tracking-wider text-gray-700 uppercase">
                                                Description
                                            </h4>
                                        </div>
                                        <div className="bg-white/90 rounded-xl border-slate-200/60 p-3.5 text-xs leading-relaxed text-gray-700 border">
                                            {data.description}
                                        </div>
                                    </div>
                                )}

                                <div className="bg-slate-50/80 border-slate-200/80 rounded-2xl p-4 sm:p-5 space-y-3 border">
                                    <div className="gap-2 flex items-center">
                                        <User
                                            size={16}
                                            className="text-primary"
                                        />
                                        <h4 className="text-xs font-bold tracking-wider text-gray-700 uppercase">
                                            Audit Trail & Metadata
                                        </h4>
                                    </div>

                                    <div className="sm:grid-cols-2 gap-3 grid grid-cols-1">
                                        <div className="bg-white/90 rounded-xl border-slate-200/60 p-3 border">
                                            <span className="tracking-wider text-gray-400 font-bold block text-[10px] uppercase">
                                                Created By
                                            </span>
                                            <span className="text-xs font-semibold text-gray-800 mt-1 block truncate">
                                                {data.createdByEmail || '—'}
                                            </span>
                                        </div>

                                        <div className="bg-white/90 rounded-xl border-slate-200/60 p-3 border">
                                            <span className="tracking-wider text-gray-400 font-bold block text-[10px] uppercase">
                                                Updated By
                                            </span>
                                            <span className="text-xs font-semibold text-gray-800 mt-1 block truncate">
                                                {data.updatedByEmail || '—'}
                                            </span>
                                        </div>
                                    </div>

                                    <div className="text-slate-400 gap-2 pt-1 flex flex-wrap justify-between text-[11px]">
                                        <span className="gap-1 inline-flex items-center">
                                            <Clock size={11} />
                                            Created:{' '}
                                            {data.createdAt
                                                ? formatDate(data.createdAt)
                                                : '—'}
                                        </span>
                                        <span className="gap-1 inline-flex items-center">
                                            <Clock size={11} />
                                            Updated:{' '}
                                            {data.updatedAt
                                                ? formatDate(data.updatedAt)
                                                : '—'}
                                        </span>
                                    </div>
                                </div>
                            </>
                        ) : (
                            <div className="py-16 flex flex-col items-center justify-center text-center">
                                <div className="w-12 h-12 rounded-2xl bg-rose-50 text-rose-500 mb-3 flex items-center justify-center">
                                    <AlertCircle size={24} />
                                </div>
                                <p className="text-sm font-bold text-gray-800">
                                    Failed to load markup details
                                </p>
                                <p className="text-xs text-gray-500 mt-1">
                                    The requested markup rule could not be
                                    found.
                                </p>
                            </div>
                        )}
                    </div>

                    <div className="from-primary/5 to-primary/10 border-slate-200 px-6 py-4 shrink-0 border-t bg-gradient-to-br">
                        <div className="gap-3 flex flex-wrap items-center justify-between">
                            <div>
                                <span className="tracking-wider text-gray-400 font-bold block text-[11px] uppercase">
                                    Markup Rule
                                </span>
                                <span className="text-sm font-bold text-gray-700 mt-0.5 block">
                                    Pricing & margin configuration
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

                                {data && (
                                    <button
                                        type="button"
                                        onClick={handleEdit}
                                        className="gap-1.5 rounded-xl bg-primary px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-primary-dark inline-flex cursor-pointer items-center transition-all active:scale-[0.98]"
                                    >
                                        <Edit3 size={13} />
                                        Edit Markup
                                    </button>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </>
    );
}
