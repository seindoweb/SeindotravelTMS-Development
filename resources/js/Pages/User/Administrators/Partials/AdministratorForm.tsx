import InputError from '@/Components/InputError';
import InputLabel from '@/Components/InputLabel';
import PrimaryButton from '@/Components/PrimaryButton';
import Skeleton from '@/Components/Skeleton/Skeleton';
import { useDebounce } from '@/hooks/useDebounce';
import { api } from '@/libs/http/api';
import { RoleProps, UserProps } from '@/types';
import { router, useForm } from '@inertiajs/react';
import {
    ArrowLeft,
    Briefcase,
    CalendarCheck,
    Check,
    CheckCircle2,
    Crown,
    Loader2,
    Mail,
    MapPin,
    Phone,
    Search,
    Shield,
    ShieldCheck,
    X,
} from 'lucide-react';
import React, { useEffect, useRef, useState } from 'react';
import { getRoleMeta } from './AdministratorDetailModal';

type AdministratorFormProps = {
    mode: 'create' | 'edit';
    administrator?: UserProps;
};

type FormDataShape = {
    email: string;
    roles: number[];
};

const ROLE_ICONS: Record<string, React.ElementType> = {
    'super-admin': Crown,
    executive: Briefcase,
    admin: ShieldCheck,
    reservation: CalendarCheck,
};

export default function AdministratorForm({
    mode,
    administrator,
}: AdministratorFormProps) {
    const isEdit = mode === 'edit';

    const { data, setData, post, put, processing, errors } =
        useForm<FormDataShape>({
            email: administrator?.email ?? '',
            roles: administrator?.roles?.map((r) => r.id) ?? [],
        });

    const [availableRoles, setAvailableRoles] = useState<RoleProps[]>([]);
    const [loadingRoles, setLoadingRoles] = useState(true);

    // Customer email search state (for create mode)
    const [searchQuery, setSearchQuery] = useState(administrator?.email ?? '');
    const debouncedSearch = useDebounce(searchQuery, 350);
    const [customerOptions, setCustomerOptions] = useState<UserProps[]>([]);
    const [loadingCustomers, setLoadingCustomers] = useState(false);
    const [dropdownOpen, setDropdownOpen] = useState(false);
    const [selectedCustomer, setSelectedCustomer] = useState<UserProps | null>(
        administrator ?? null,
    );
    const dropdownRef = useRef<HTMLDivElement>(null);

    // Fetch static roles from API
    useEffect(() => {
        let isMounted = true;
        setLoadingRoles(true);
        api.get<RoleProps[]>(route('user.administrators.dataRole'))
            .then((res) => {
                if (isMounted) {
                    setAvailableRoles(Array.isArray(res) ? res : []);
                }
            })
            .catch((err) => console.error('Failed to fetch roles:', err))
            .finally(() => {
                if (isMounted) setLoadingRoles(false);
            });

        return () => {
            isMounted = false;
        };
    }, []);

    // Search customers by email/name in create mode
    useEffect(() => {
        if (isEdit || !dropdownOpen) return;

        let isMounted = true;
        setLoadingCustomers(true);
        api.get<UserProps[]>(route('user.administrators.searchCustomers'), {
            search: debouncedSearch,
        })
            .then((res) => {
                if (isMounted) {
                    setCustomerOptions(Array.isArray(res) ? res : []);
                }
            })
            .catch((err) => console.error('Failed to search customers:', err))
            .finally(() => {
                if (isMounted) setLoadingCustomers(false);
            });

        return () => {
            isMounted = false;
        };
    }, [debouncedSearch, dropdownOpen, isEdit]);

    // Close dropdown when clicking outside
    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (
                dropdownRef.current &&
                !dropdownRef.current.contains(event.target as Node)
            ) {
                setDropdownOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () =>
            document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const handleSelectCustomer = (customer: UserProps) => {
        setSelectedCustomer(customer);
        setSearchQuery(customer.email);
        setData('email', customer.email);
        if (customer.roles && customer.roles.length > 0) {
            setData(
                'roles',
                customer.roles.map((r) => r.id),
            );
        }
        setDropdownOpen(false);
    };

    const handleClearCustomer = () => {
        setSelectedCustomer(null);
        setSearchQuery('');
        setData('email', '');
        setData('roles', []);
    };

    const toggleRole = (roleId: number) => {
        const exists = data.roles.includes(roleId);
        const nextRoles = exists
            ? data.roles.filter((id) => id !== roleId)
            : [...data.roles, roleId];
        setData('roles', nextRoles);
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (isEdit) {
            put(route('user.administrators.dataUpdate'), {
                preserveScroll: true,
            });
        } else {
            post(route('user.administrators.dataStore'), {
                preserveScroll: true,
            });
        }
    };

    const selectedPhone = selectedCustomer?.phone_number
        ? [selectedCustomer.dial_code, selectedCustomer.phone_number]
              .filter(Boolean)
              .join(' ')
        : '—';

    const selectedLocation = [
        selectedCustomer?.cities?.name,
        selectedCustomer?.states?.name,
        selectedCustomer?.countries?.name,
    ]
        .filter(Boolean)
        .join(', ');

    return (
        <div className="max-w-3xl mt-6 mx-auto space-y-4">
            <div className="p-6 sm:p-8 bg-white border-[#E2E8F0] shadow-sm rounded-2xl border">
                <div className="pb-5 mb-6 border-[#F1F5F9] border-b">
                    <h2 className="text-xl font-bold text-primary">
                        {isEdit
                            ? 'Edit Administrator Roles'
                            : 'Assign New Administrator'}
                    </h2>
                    <p className="text-xs text-quaternary mt-1">
                        {isEdit
                            ? 'Update the system roles assigned to this administrator account.'
                            : 'Select an existing customer by email and choose the roles to assign.'}
                    </p>
                </div>

                <form onSubmit={handleSubmit} className="space-y-7">
                    {/* Customer Email Selection */}
                    <div>
                        <InputLabel
                            htmlFor="customer-email"
                            value="Customer Email"
                            className="mb-1.5"
                        />

                        {isEdit ? (
                            <div className="px-3.5 py-2.5 bg-slate-50 border-slate-200 rounded-xl text-sm font-medium text-slate-600 gap-2 flex items-center border">
                                <Mail size={16} className="text-slate-400" />
                                <span>{data.email}</span>
                                <span className="ml-auto text-slate-400 font-semibold text-[11px] uppercase">
                                    Locked
                                </span>
                            </div>
                        ) : (
                            <div ref={dropdownRef} className="relative">
                                <div className="relative">
                                    <Search
                                        size={16}
                                        className="left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none absolute"
                                    />
                                    <input
                                        id="customer-email"
                                        type="text"
                                        value={searchQuery}
                                        onFocus={() => setDropdownOpen(true)}
                                        onChange={(e) => {
                                            setSearchQuery(e.target.value);
                                            setDropdownOpen(true);
                                            if (
                                                selectedCustomer &&
                                                e.target.value !==
                                                    selectedCustomer.email
                                            ) {
                                                setSelectedCustomer(null);
                                                setData('email', '');
                                            }
                                        }}
                                        placeholder="Search customer by email or name..."
                                        autoComplete="off"
                                        className="pl-10 pr-10 py-2.5 text-sm border-slate-300 rounded-xl focus:border-primary focus:ring-primary/20 w-full border transition-all"
                                    />
                                    {searchQuery && (
                                        <button
                                            type="button"
                                            onClick={handleClearCustomer}
                                            className="right-3 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-600 absolute rounded-full transition-colors"
                                        >
                                            <X size={15} />
                                        </button>
                                    )}
                                </div>

                                {dropdownOpen && (
                                    <div className="mt-1.5 bg-white border-slate-200 rounded-xl shadow-lg max-h-64 absolute z-30 w-full overflow-y-auto border">
                                        {loadingCustomers ? (
                                            <div className="p-4 text-xs text-slate-500 gap-2 flex items-center justify-center">
                                                <Loader2
                                                    size={15}
                                                    className="animate-spin text-primary"
                                                />
                                                <span>
                                                    Searching customers...
                                                </span>
                                            </div>
                                        ) : customerOptions.length === 0 ? (
                                            <div className="p-4 text-xs text-slate-500 text-center">
                                                No matching customers found.
                                            </div>
                                        ) : (
                                            <ul className="divide-slate-100 divide-y">
                                                {customerOptions.map((cust) => {
                                                    const isSelected =
                                                        selectedCustomer?.id ===
                                                        cust.id;
                                                    return (
                                                        <li key={cust.id}>
                                                            <button
                                                                type="button"
                                                                onClick={() =>
                                                                    handleSelectCustomer(
                                                                        cust,
                                                                    )
                                                                }
                                                                className={`px-4 py-2.5 gap-3 flex w-full items-center text-left transition-colors ${
                                                                    isSelected
                                                                        ? 'bg-primary/5'
                                                                        : 'hover:bg-slate-50'
                                                                }`}
                                                            >
                                                                <img
                                                                    src={
                                                                        cust.profile_photo_path
                                                                    }
                                                                    alt={
                                                                        cust.full_name
                                                                    }
                                                                    className="w-8 h-8 rounded-lg object-cover border-slate-200 shrink-0 border"
                                                                />
                                                                <div className="min-w-0 flex-1">
                                                                    <div className="text-xs font-bold text-primary truncate">
                                                                        {
                                                                            cust.email
                                                                        }
                                                                    </div>
                                                                    <div className="text-slate-500 truncate text-[11px]">
                                                                        {
                                                                            cust.full_name
                                                                        }
                                                                        {cust.tracking_code
                                                                            ? ` • ${cust.tracking_code}`
                                                                            : ''}
                                                                    </div>
                                                                </div>
                                                                {cust.roles &&
                                                                    cust.roles
                                                                        .length >
                                                                        0 && (
                                                                        <span className="px-2 py-0.5 font-semibold bg-amber-50 text-amber-700 border-amber-200 shrink-0 rounded-full border text-[10px]">
                                                                            Has{' '}
                                                                            {
                                                                                cust
                                                                                    .roles
                                                                                    .length
                                                                            }{' '}
                                                                            role
                                                                        </span>
                                                                    )}
                                                            </button>
                                                        </li>
                                                    );
                                                })}
                                            </ul>
                                        )}
                                    </div>
                                )}
                            </div>
                        )}

                        <InputError message={errors.email} className="mt-1.5" />

                        {/* Selected Customer Details Preview Card */}
                        {selectedCustomer && (
                            <div className="mt-4 p-4 rounded-2xl bg-slate-50/90 border-slate-200/80 border">
                                <div className="gap-3.5 flex items-start">
                                    <img
                                        src={
                                            selectedCustomer.profile_photo_path
                                        }
                                        alt={selectedCustomer.full_name}
                                        className="w-12 h-12 rounded-xl object-cover border-slate-200 shadow-xs shrink-0 border"
                                    />
                                    <div className="min-w-0 flex-1">
                                        <div className="gap-2 flex flex-wrap items-center">
                                            <h4 className="text-sm font-bold text-primary truncate">
                                                {selectedCustomer.full_name}
                                            </h4>
                                            <span
                                                className={`px-2 py-0.5 font-semibold rounded-full border text-[10px] ${
                                                    selectedCustomer.active
                                                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                                        : 'bg-slate-100 text-slate-600 border-slate-200'
                                                }`}
                                            >
                                                {selectedCustomer.active
                                                    ? 'Active'
                                                    : 'Inactive'}
                                            </span>
                                            {selectedCustomer.tracking_code && (
                                                <span className="font-mono text-slate-400 ml-auto text-[11px]">
                                                    {
                                                        selectedCustomer.tracking_code
                                                    }
                                                </span>
                                            )}
                                        </div>

                                        <div className="mt-2.5 sm:grid-cols-3 gap-2 text-xs text-slate-600 grid grid-cols-1">
                                            <div className="gap-1.5 min-w-0 flex items-center">
                                                <Mail
                                                    size={13}
                                                    className="text-slate-400 shrink-0"
                                                />
                                                <span className="truncate">
                                                    {selectedCustomer.email}
                                                </span>
                                            </div>
                                            <div className="gap-1.5 min-w-0 flex items-center">
                                                <Phone
                                                    size={13}
                                                    className="text-slate-400 shrink-0"
                                                />
                                                <span className="truncate">
                                                    {selectedPhone}
                                                </span>
                                            </div>
                                            <div className="gap-1.5 min-w-0 flex items-center">
                                                <MapPin
                                                    size={13}
                                                    className="text-slate-400 shrink-0"
                                                />
                                                <span className="truncate">
                                                    {selectedLocation || '—'}
                                                </span>
                                            </div>
                                        </div>

                                        {selectedCustomer.roles &&
                                            selectedCustomer.roles.length >
                                                0 && (
                                                <div className="mt-2.5 pt-2.5 border-slate-200/70 gap-1.5 flex flex-wrap items-center border-t">
                                                    <span className="font-semibold text-slate-400 mr-1 text-[10px] uppercase">
                                                        Current Roles:
                                                    </span>
                                                    {selectedCustomer.roles.map(
                                                        (r) => {
                                                            const meta =
                                                                getRoleMeta(
                                                                    r.name,
                                                                );
                                                            return (
                                                                <span
                                                                    key={r.id}
                                                                    className={`px-2 py-0.5 font-bold rounded-full border text-[10px] ${meta.badge}`}
                                                                >
                                                                    {meta.label}
                                                                </span>
                                                            );
                                                        },
                                                    )}
                                                </div>
                                            )}
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>

                    {/* Roles Checklist Cards */}
                    <div>
                        <div className="mb-3 flex items-center justify-between">
                            <div>
                                <InputLabel value="Assign Roles" />
                                <p className="text-quaternary mt-0.5 text-[11px]">
                                    Select one or more roles to grant system
                                    permissions.
                                </p>
                            </div>
                            <span className="px-2.5 py-1 font-bold bg-slate-100 text-primary rounded-full text-[11px]">
                                {data.roles.length} / {availableRoles.length}{' '}
                                Selected
                            </span>
                        </div>

                        {loadingRoles ? (
                            <div className="sm:grid-cols-2 gap-3 grid grid-cols-1">
                                <Skeleton className="h-28 rounded-2xl" />
                                <Skeleton className="h-28 rounded-2xl" />
                                <Skeleton className="h-28 rounded-2xl" />
                                <Skeleton className="h-28 rounded-2xl" />
                            </div>
                        ) : (
                            <div className="sm:grid-cols-2 gap-3.5 grid grid-cols-1">
                                {availableRoles.map((role) => {
                                    const checked = data.roles.includes(
                                        role.id,
                                    );
                                    const meta = getRoleMeta(role.name);
                                    const RoleIcon =
                                        ROLE_ICONS[role.name.toLowerCase()] ||
                                        Shield;

                                    return (
                                        <label
                                            key={role.id}
                                            className={`group p-4 rounded-2xl relative flex cursor-pointer flex-col border-2 transition-all select-none ${
                                                checked
                                                    ? 'border-primary bg-primary/[0.03] shadow-sm ring-2 ring-primary/10'
                                                    : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/50'
                                            }`}
                                        >
                                            <input
                                                type="checkbox"
                                                className="sr-only"
                                                checked={checked}
                                                onChange={() =>
                                                    toggleRole(role.id)
                                                }
                                            />

                                            <div className="gap-3 flex items-start justify-between">
                                                <div className="gap-3 flex items-center">
                                                    <div
                                                        className={`w-10 h-10 rounded-xl flex shrink-0 items-center justify-center transition-colors ${
                                                            checked
                                                                ? 'bg-primary text-white shadow-xs'
                                                                : 'bg-slate-100 text-slate-500 group-hover:bg-slate-200/70'
                                                        }`}
                                                    >
                                                        <RoleIcon size={18} />
                                                    </div>
                                                    <div>
                                                        <div className="text-sm font-bold text-primary leading-tight">
                                                            {meta.label}
                                                        </div>
                                                        <div className="font-mono text-slate-400 mt-0.5 text-[11px]">
                                                            {role.name}
                                                        </div>
                                                    </div>
                                                </div>

                                                <div
                                                    className={`w-5 h-5 rounded-md flex shrink-0 items-center justify-center border transition-all ${
                                                        checked
                                                            ? 'bg-primary border-primary text-white scale-105'
                                                            : 'border-slate-300 bg-white group-hover:border-slate-400'
                                                    }`}
                                                >
                                                    {checked && (
                                                        <Check
                                                            size={13}
                                                            strokeWidth={3}
                                                        />
                                                    )}
                                                </div>
                                            </div>

                                            <p className="text-slate-500 mt-2.5 leading-relaxed text-[11px]">
                                                {meta.description}
                                            </p>

                                            {role.permissions &&
                                                role.permissions.length > 0 && (
                                                    <div className="gap-1 mt-3 pt-2.5 border-slate-100 flex flex-wrap border-t">
                                                        {role.permissions.map(
                                                            (perm) => (
                                                                <span
                                                                    key={
                                                                        perm.id
                                                                    }
                                                                    className={`gap-1 px-2 py-0.5 rounded-md font-semibold inline-flex items-center text-[10px] capitalize ${
                                                                        checked
                                                                            ? 'bg-primary/10 text-primary'
                                                                            : 'bg-slate-100 text-slate-600'
                                                                    }`}
                                                                >
                                                                    <CheckCircle2
                                                                        size={
                                                                            10
                                                                        }
                                                                    />
                                                                    {perm.name}
                                                                </span>
                                                            ),
                                                        )}
                                                    </div>
                                                )}
                                        </label>
                                    );
                                })}
                            </div>
                        )}

                        <InputError message={errors.roles} className="mt-2" />
                    </div>

                    {/* Submit Actions */}
                    <div className="pt-5 border-[#F1F5F9] gap-3 flex items-center justify-end border-t">
                        <button
                            type="button"
                            onClick={() =>
                                router.visit(route('user.administrators.index'))
                            }
                            className="px-4 py-2 text-xs font-bold text-slate-600 bg-white border-slate-300 rounded-xl hover:bg-slate-50 border transition-colors"
                        >
                            Cancel
                        </button>
                        <PrimaryButton
                            disabled={
                                processing ||
                                !data.email ||
                                (!isEdit && data.roles.length === 0)
                            }
                        >
                            {processing
                                ? 'Saving...'
                                : isEdit
                                  ? 'Update Roles'
                                  : 'Save Administrator'}
                        </PrimaryButton>
                    </div>
                </form>
            </div>
        </div>
    );
}
