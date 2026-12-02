import Skeleton from '@/Components/Skeleton/Skeleton';
import { formatDate } from '@/helpers';
import { api } from '@/libs/http/api';
import { UserProps } from '@/types';
import { router } from '@inertiajs/react';
import {
    Calendar,
    CheckCircle2,
    Edit3,
    KeyRound,
    Mail,
    MapPin,
    Phone,
    Shield,
    ShieldCheck,
    User,
    X,
} from 'lucide-react';
import { useEffect, useState } from 'react';

type AdministratorDetailModalProps = {
    isOpen: boolean;
    onClose: () => void;
    administrator: UserProps | null;
};

const ROLE_STYLES: Record<
    string,
    { badge: string; label: string; description: string }
> = {
    'super-admin': {
        badge: 'bg-rose-50 text-rose-700 border-rose-200',
        label: 'Super Admin',
        description: 'Full unrestricted access across all system modules.',
    },
    executive: {
        badge: 'bg-purple-50 text-purple-700 border-purple-200',
        label: 'Executive',
        description: 'High-level management access and operational oversight.',
    },
    admin: {
        badge: 'bg-blue-50 text-blue-700 border-blue-200',
        label: 'Admin',
        description: 'Standard administrative access to view, create, and edit.',
    },
    reservation: {
        badge: 'bg-emerald-50 text-emerald-700 border-emerald-200',
        label: 'Reservation',
        description: 'Booking and reservation operations access.',
    },
};

export function getRoleMeta(roleName: string) {
    const key = roleName.toLowerCase();
    return (
        ROLE_STYLES[key] || {
            badge: 'bg-slate-100 text-slate-700 border-slate-200',
            label: roleName
                .replace(/[-_]/g, ' ')
                .replace(/\b\w/g, (l) => l.toUpperCase()),
            description: 'Custom assigned role access.',
        }
    );
}

export default function AdministratorDetailModal({
    isOpen,
    onClose,
    administrator,
}: AdministratorDetailModalProps) {
    const [detail, setDetail] = useState<UserProps | null>(administrator);
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        if (!isOpen) return;
        document.body.style.overflow = 'hidden';
        return () => {
            document.body.style.overflow = '';
        };
    }, [isOpen]);

    useEffect(() => {
        if (!isOpen) return;
        const handler = (e: KeyboardEvent) => {
            if (e.key === 'Escape') {
                onClose();
            }
        };
        window.addEventListener('keydown', handler);
        return () => window.removeEventListener('keydown', handler);
    }, [isOpen, onClose]);

    useEffect(() => {
        if (!isOpen || !administrator?.index) return;

        setDetail(administrator);
        let isMounted = true;
        setLoading(true);

        api.get<{ status: string; results: UserProps }>(
            route('user.administrators.dataDetails'),
            { key: administrator.index },
        )
            .then((res) => {
                if (isMounted && res?.results) {
                    setDetail(res.results);
                }
            })
            .catch((err) => {
                console.error('Failed to fetch administrator details:', err);
            })
            .finally(() => {
                if (isMounted) setLoading(false);
            });

        return () => {
            isMounted = false;
        };
    }, [isOpen, administrator]);

    if (!isOpen || !administrator) return null;

    const current = detail || administrator;
    const fullPhone = current.phone_number
        ? [current.dial_code, current.phone_number].filter(Boolean).join(' ')
        : '—';

    const locationParts = [
        current.cities?.name,
        current.states?.name,
        current.countries?.name,
    ].filter(Boolean);

    const handleEdit = () => {
        onClose();
        router.visit(route('user.administrators.edit', current.index));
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
                            className="top-4 right-4 p-2 bg-black/20 hover:bg-black/40 text-white backdrop-blur-sm absolute z-20 rounded-full transition-all"
                        >
                            <X size={10} />
                        </button>

                        <div className="-right-6 -bottom-12 pointer-events-none absolute opacity-10 select-none">
                            <Shield size={160} />
                        </div>

                        <div className="gap-4 relative z-10 flex items-center">
                            <img
                                src={current.profile_photo_path}
                                alt={current.full_name}
                                className="w-10 h-10 rounded-xl object-cover border-white/20 shadow-inner shrink-0 border"
                            />
                            <div className="min-w-0 pr-8 flex-1">
                                <div className="gap-2 flex flex-wrap items-center">
                                    <h2 className="text-sm sm:text-base font-black text-white leading-tight truncate">
                                        {current.full_name}
                                    </h2>
                                </div>
                                <div className="gap-2 mt-2 text-xs text-white/80 flex flex-wrap items-center">
                                    <span className="gap-1 bg-white/15 backdrop-blur-sm border-white/20 px-2.5 py-0.5 font-semibold text-white inline-flex items-center rounded-full border">
                                        <Mail size={11} />
                                        {current.email}
                                    </span>
                                    <span
                                        className={`gap-1 backdrop-blur-sm px-2.5 py-0.5 font-semibold inline-flex items-center rounded-full border ${
                                            current.active
                                                ? 'bg-emerald-500/20 border-emerald-300/30 text-emerald-100'
                                                : 'bg-white/10 border-white/20 text-white/70'
                                        }`}
                                    >
                                        {current.active ? 'Active' : 'Inactive'}
                                    </span>
                                    {current.tracking_code && (
                                        <span className="font-mono text-white/60 ml-auto text-[11px]">
                                            Code: {current.tracking_code}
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
                                <Skeleton className="h-36 rounded-2xl" />
                                <Skeleton className="h-28 rounded-2xl" />
                            </div>
                        ) : (
                            <>
                                <div className="sm:grid-cols-3 gap-2.5 grid grid-cols-1">
                                    <div className="bg-slate-50 border-slate-200/70 rounded-xl px-3.5 py-2.5 border">
                                        <div className="gap-1.5 text-gray-400 mb-1 flex items-center">
                                            <Phone
                                                size={13}
                                                className="text-primary"
                                            />
                                            <span className="tracking-wider font-semibold text-[10px] uppercase">
                                                Phone
                                            </span>
                                        </div>
                                        <span className="text-xs font-bold text-gray-800 block truncate">
                                            {fullPhone}
                                        </span>
                                    </div>

                                    <div className="bg-slate-50 border-slate-200/70 rounded-xl px-3.5 py-2.5 border">
                                        <div className="gap-1.5 text-gray-400 mb-1 flex items-center">
                                            <ShieldCheck
                                                size={13}
                                                className="text-primary"
                                            />
                                            <span className="tracking-wider font-semibold text-[10px] uppercase">
                                                Email Status
                                            </span>
                                        </div>
                                        <span
                                            className={`text-xs font-bold ${
                                                current.is_verified
                                                    ? 'text-emerald-600'
                                                    : 'text-amber-600'
                                            }`}
                                        >
                                            {current.is_verified
                                                ? 'Verified'
                                                : 'Unverified'}
                                        </span>
                                    </div>

                                    <div className="bg-slate-50 border-slate-200/70 rounded-xl px-3.5 py-2.5 border">
                                        <div className="gap-1.5 text-gray-400 mb-1 flex items-center">
                                            <Calendar
                                                size={13}
                                                className="text-primary"
                                            />
                                            <span className="tracking-wider font-semibold text-[10px] uppercase">
                                                Joined Date
                                            </span>
                                        </div>
                                        <span className="text-xs font-bold text-gray-800">
                                            {current.created_at
                                                ? formatDate(current.created_at)
                                                : '—'}
                                        </span>
                                    </div>
                                </div>

                                <div className="bg-slate-50/80 border-slate-200/80 rounded-2xl p-4 sm:p-5 space-y-3 border">
                                    <div className="gap-2 flex items-center justify-between">
                                        <div className="gap-2 flex items-center">
                                            <KeyRound
                                                size={16}
                                                className="text-primary"
                                            />
                                            <h4 className="text-xs font-bold tracking-wider text-gray-700 uppercase">
                                                Assigned Roles & Access
                                            </h4>
                                        </div>
                                        <span className="font-bold bg-primary/10 text-primary border-primary/20 px-2.5 py-0.5 inline-flex items-center rounded-full border text-[11px]">
                                            {current.roles?.length ?? 0} Role
                                            {(current.roles?.length ?? 0) === 1
                                                ? ''
                                                : 's'}
                                        </span>
                                    </div>

                                    {current.roles &&
                                    current.roles.length > 0 ? (
                                        <div className="gap-3 grid grid-cols-1">
                                            {current.roles.map((role) => {
                                                const meta = getRoleMeta(
                                                    role.name,
                                                );
                                                return (
                                                    <div
                                                        key={role.id}
                                                        className="bg-white rounded-xl border-slate-200/70 p-3.5 border"
                                                    >
                                                        <div className="gap-2 flex flex-wrap items-center justify-between">
                                                            <div className="gap-2 flex items-center">
                                                                <span
                                                                    className={`px-2.5 py-0.5 text-xs font-bold rounded-full border ${meta.badge}`}
                                                                >
                                                                    {meta.label}
                                                                </span>
                                                            </div>
                                                            <span className="text-gray-400 font-medium text-[10px] uppercase">
                                                                Guard:{' '}
                                                                {role.guard_name}
                                                            </span>
                                                        </div>
                                                        <p className="text-xs text-gray-500 mt-3">
                                                            {meta.description}
                                                        </p>
                                                        {role.permissions &&
                                                            role.permissions
                                                                .length > 0 && (
                                                                <div className="gap-1.5 mt-2.5 pt-2.5 border-slate-100 flex flex-wrap items-center border-t">
                                                                    <span className="text-gray-400 font-semibold mr-1 text-[10px] uppercase">
                                                                        Permissions:
                                                                    </span>
                                                                    {role.permissions.map(
                                                                        (
                                                                            perm,
                                                                        ) => (
                                                                            <span
                                                                                key={
                                                                                    perm.id
                                                                                }
                                                                                className="gap-1 bg-slate-100 text-slate-700 px-2 py-0.5 rounded-md font-semibold inline-flex items-center text-[10px] capitalize"
                                                                            >
                                                                                <CheckCircle2
                                                                                    size={
                                                                                        10
                                                                                    }
                                                                                    className="text-emerald-600"
                                                                                />
                                                                                {
                                                                                    perm.name
                                                                                }
                                                                            </span>
                                                                        ),
                                                                    )}
                                                                </div>
                                                            )}
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    ) : (
                                        <div className="bg-white rounded-xl border-slate-200 p-4 text-xs text-gray-500 border border-dashed text-center">
                                            No roles currently assigned to this
                                            user.
                                        </div>
                                    )}
                                </div>

                                <div className="bg-slate-50/80 border-slate-200/80 rounded-2xl p-4 sm:p-5 space-y-3 border">
                                    <div className="gap-2 flex items-center">
                                        <User
                                            size={16}
                                            className="text-primary"
                                        />
                                        <h4 className="text-xs font-bold tracking-wider text-gray-700 uppercase">
                                            Account & Location Info
                                        </h4>
                                    </div>

                                    <div className="sm:grid-cols-2 gap-3 grid grid-cols-1">
                                        <div className="bg-white/80 rounded-xl border-slate-200/60 p-3 border">
                                            <span className="tracking-wider text-gray-400 font-bold block text-[10px] uppercase">
                                                Identity
                                            </span>
                                            <span className="text-xs font-semibold text-gray-800 mt-1 block">
                                                {current.identity_type &&
                                                current.identity_number
                                                    ? `${current.identity_type} — ${current.identity_number}`
                                                    : '—'}
                                            </span>
                                        </div>

                                        <div className="bg-white/80 rounded-xl border-slate-200/60 p-3 border">
                                            <span className="tracking-wider text-gray-400 font-bold block text-[10px] uppercase">
                                                Location
                                            </span>
                                            <span className="text-xs font-semibold text-gray-800 mt-1 gap-1 flex items-center">
                                                <MapPin
                                                    size={12}
                                                    className="text-gray-400 shrink-0"
                                                />
                                                <span className="truncate">
                                                    {locationParts.length > 0
                                                        ? locationParts.join(
                                                              ', ',
                                                          )
                                                        : '—'}
                                                </span>
                                            </span>
                                        </div>
                                    </div>

                                    {current.address && (
                                        <div className="bg-white/80 rounded-xl border-slate-200/60 p-3 border">
                                            <span className="tracking-wider text-gray-400 font-bold block text-[10px] uppercase">
                                                Address
                                            </span>
                                            <span className="text-xs font-semibold text-gray-800 mt-1 block">
                                                {current.address}
                                                {current.zip_code
                                                    ? `, ${current.zip_code}`
                                                    : ''}
                                            </span>
                                        </div>
                                    )}
                                </div>
                            </>
                        )}
                    </div>

                    <div className="from-primary/5 to-primary/10 border-slate-200 px-6 py-4 shrink-0 border-t bg-gradient-to-br">
                        <div className="gap-3 flex flex-wrap items-center justify-between">
                            <div>
                                <span className="tracking-wider text-gray-400 font-bold block text-[11px] uppercase">
                                    Administrator Access
                                </span>
                                <span className="text-sm font-bold text-gray-700 mt-0.5 block">
                                    Manage assigned system roles
                                </span>
                            </div>

                            <div className="gap-2 flex items-center">
                                <button
                                    type="button"
                                    onClick={onClose}
                                    className="rounded-xl border-gray-300 bg-white px-4 py-2 text-xs font-bold text-gray-700 shadow-sm hover:bg-gray-50 border transition-all active:scale-[0.98]"
                                >
                                    Close
                                </button>

                                <button
                                    type="button"
                                    onClick={handleEdit}
                                    className="gap-1.5 rounded-xl bg-primary px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-primary-dark inline-flex items-center transition-all active:scale-[0.98]"
                                >
                                    <Edit3 size={13} />
                                    Edit Roles
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </>
    );
}
