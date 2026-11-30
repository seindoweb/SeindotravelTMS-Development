import React, { useEffect, useState } from 'react';
import { Head, router } from '@inertiajs/react';
import {
    ChevronRight,
    ArrowLeft,
    Mail,
    Phone,
    MapPin,
    CreditCard,
    Calendar,
    Globe,
    Coins,
    ShieldCheck,
    User,
    Briefcase,
    FileText,
    Activity,
    SearchX,
} from 'lucide-react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Badge } from '@/Components/Badge';
import { UserProps } from '@/types';
import { api } from '@/libs/http/api';
import CustomerDetailSkeleton from './Partials/CustomerDetailSkeleton';

interface Props {
    tracking_code: string;
    customer?: UserProps;
}

function InfoRow({ label, value }: { label: string; value?: React.ReactNode }) {
    return (
        <div className="gap-3 py-3 grid grid-cols-[110px_1fr] items-start border-b border-[#F1F5F9] last:border-0">
            <span className="font-bold tracking-wider text-quaternary pt-0.5 text-[10px] uppercase">
                {label}
            </span>
            <span className="text-xs font-medium text-primary">
                {value ?? (
                    <span className="font-normal text-quaternary-bright italic">
                        —
                    </span>
                )}
            </span>
        </div>
    );
}

function SectionCard({
    title,
    icon: Icon,
    children,
}: {
    title: string;
    icon: React.ElementType;
    children: React.ReactNode;
}) {
    return (
        <div className="rounded-2xl bg-white shadow-sm hover:shadow-md w-full overflow-hidden border border-[#E2E8F0] transition-shadow">
            <div className="gap-2.5 bg-secondary/50 px-5 py-4 flex items-center border-b border-[#F1F5F9]">
                <div className="w-8 h-8 bg-white rounded-lg shadow-sm text-primary flex items-center justify-center">
                    <Icon size={16} />
                </div>
                <h3 className="text-xs font-bold tracking-wider text-primary uppercase">
                    {title}
                </h3>
            </div>
            <div className="px-5">{children}</div>
        </div>
    );
}

export default function Show({
    tracking_code,
    customer: initialCustomer,
}: Props) {
    const [customer, setCustomer] = useState<UserProps | null>(
        initialCustomer || null,
    );
    const [loading, setLoading] = useState(!initialCustomer);
    const [activeTab, setActiveTab] = useState<
        'overview' | 'bookings' | 'documents' | 'activity'
    >('overview');

    useEffect(() => {
        if (!tracking_code) return;

        const fetchDetails = async () => {
            setLoading(true);
            try {
                const res = await api.get<UserProps>(
                    route('user.customers.dataDetails'),
                    {
                        tracking_code,
                    },
                );
                setCustomer(res);
            } catch (error) {
                console.error('Failed to load customer details:', error);
            } finally {
                setLoading(false);
            }
        };

        fetchDetails();
    }, [tracking_code]);

    const joinedDate = customer?.created_at
        ? new Date(customer.created_at).toLocaleDateString('en-GB', {
              day: '2-digit',
              month: 'long',
              year: 'numeric',
          })
        : null;

    const updatedDate = customer?.updated_at
        ? new Date(customer.updated_at).toLocaleDateString('en-GB', {
              day: '2-digit',
              month: 'long',
              year: 'numeric',
          })
        : null;

    const birthDate = customer?.date_of_birth
        ? new Date(customer.date_of_birth).toLocaleDateString('en-GB', {
              day: '2-digit',
              month: 'long',
              year: 'numeric',
          })
        : null;

    const fullPhone = customer?.phone_number
        ? [customer.dial_code, customer.phone_number].filter(Boolean).join(' ')
        : null;

    const fullAddress = customer
        ? [customer.address, customer.zip_code].filter(Boolean).join(', ') ||
          undefined
        : undefined;

    return (
        <AuthenticatedLayout
            header={
                <>
                    <span className="text-sm font-bold text-primary truncate">
                        Users
                    </span>
                    <ChevronRight
                        size={14}
                        className="sm:block hidden text-[#CBD5E1]"
                    />
                    <button
                        type="button"
                        onClick={() =>
                            router.visit(route('user.customers.index'))
                        }
                        className="text-sm font-bold text-primary truncate hover:underline"
                    >
                        Customers
                    </button>
                    <ChevronRight
                        size={14}
                        className="sm:block hidden text-[#CBD5E1]"
                    />
                    <span className="text-sm font-bold text-quaternary truncate">
                        {customer?.full_name || tracking_code}
                    </span>
                </>
            }
        >
            <Head
                title={`Customer — ${customer?.full_name || tracking_code}`}
            />

            <div className="space-y-6">
                <div className="flex items-center justify-between">
                    <button
                        type="button"
                        onClick={() =>
                            router.visit(route('user.customers.index'))
                        }
                        className="gap-1.5 text-xs font-semibold text-quaternary hover:text-primary inline-flex items-center transition-colors"
                    >
                        <ArrowLeft size={16} />
                        Back to Customers
                    </button>
                </div>

                {loading ? (
                    <CustomerDetailSkeleton />
                ) : !customer ? (
                    <div className="py-20 px-4 rounded-2xl flex flex-col items-center justify-center border border-dashed border-[#CBD5E1] bg-[#F8FAFC]">
                        <SearchX size={32} className="mb-3 text-[#94A3B8]" />
                        <h3 className="mb-1 text-sm font-bold text-primary">
                            Customer Not Found
                        </h3>
                        <p className="max-w-sm mb-6 text-xs text-quaternary text-center">
                            No customer record was found for tracking code{' '}
                            <span className="font-mono font-bold text-primary">
                                {tracking_code}
                            </span>
                            .
                        </p>
                        <button
                            type="button"
                            onClick={() =>
                                router.visit(route('user.customers.index'))
                            }
                            className="px-4 py-2 bg-white shadow-sm rounded-xl text-xs font-bold text-primary hover:bg-secondary border border-[#E2E8F0] transition-colors"
                        >
                            Back to Customers
                        </button>
                    </div>
                ) : (
                    <div className="gap-6 lg:grid-cols-12 grid grid-cols-1 items-start">
                        <div className="space-y-6 lg:col-span-4 xl:col-span-3">
                            <div className="rounded-2xl bg-white shadow-sm relative h-auto overflow-hidden border border-[#E2E8F0]">
                                <div className="p-6 px-5">
                                    <div className="mt-6 mb-4 relative z-10 flex justify-center">
                                        <div className="relative">
                                            <img
                                                src={
                                                    customer.profile_photo_path
                                                }
                                                alt={customer.full_name}
                                                className="w-24 h-24 rounded-2xl object-cover"
                                            />
                                        </div>
                                    </div>

                                    <div className="mb-5 text-center">
                                        <h1 className="text-lg font-bold tracking-tight text-primary">
                                            {customer.title
                                                ? `${customer.title} `
                                                : ''}
                                            {customer.full_name}
                                        </h1>
                                        <p className="text-xs text-quaternary font-mono mt-0.5 tracking-wider">
                                            {customer.tracking_code}
                                        </p>

                                        <div className="mt-3 gap-1.5 flex flex-wrap items-center justify-center">
                                            <Badge
                                                variant={
                                                    customer.active
                                                        ? 'green'
                                                        : 'gray'
                                                }
                                            >
                                                {customer.active
                                                    ? 'Active'
                                                    : 'Inactive'}
                                            </Badge>
                                        </div>
                                    </div>

                                    <div className="space-y-3 pt-5 border-t border-[#F1F5F9]">
                                        <div className="gap-3 mt-2 text-xs text-primary flex items-center">
                                            <div className="h-7 w-7 bg-secondary text-quaternary-dark flex shrink-0 items-center justify-center rounded-full">
                                                <Mail size={14} />
                                            </div>
                                            <div className="flex-1 truncate">
                                                <span className="font-medium block truncate">
                                                    {customer.email}
                                                </span>
                                                {customer.email_verified_at ? (
                                                    <span className="text-green-600 gap-1 mt-0.5 flex items-center text-[10px]">
                                                        <ShieldCheck
                                                            size={10}
                                                        />{' '}
                                                        Verified
                                                    </span>
                                                ) : (
                                                    <span className="text-yellow-600 text-[10px] italic">
                                                        Unverified
                                                    </span>
                                                )}
                                            </div>
                                        </div>

                                        <div className="gap-3 text-xs text-primary flex items-center">
                                            <div className="h-7 w-7 bg-secondary text-quaternary-dark flex shrink-0 items-center justify-center rounded-full">
                                                <Phone size={14} />
                                            </div>
                                            <div className="font-medium flex-1 truncate">
                                                {fullPhone ?? (
                                                    <span className="text-quaternary-bright italic">
                                                        No phone number
                                                    </span>
                                                )}
                                            </div>
                                        </div>

                                        <div className="gap-3 text-xs text-primary flex items-center">
                                            <div className="h-7 w-7 bg-secondary text-quaternary-dark flex shrink-0 items-center justify-center rounded-full">
                                                <Calendar size={14} />
                                            </div>
                                            <div className="flex-1 truncate">
                                                <span className="font-medium block">
                                                    {joinedDate}
                                                </span>
                                                <span className="text-quaternary mt-0.5 block text-[10px]">
                                                    Joined Date
                                                </span>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>

                        <div className="space-y-6 lg:col-span-8 xl:col-span-9">
                            <div className="gap-1 no-scrollbar flex items-center overflow-x-auto border-b border-[#E2E8F0]">
                                {[
                                    {
                                        id: 'overview',
                                        label: 'Overview',
                                        icon: User,
                                    },
                                    {
                                        id: 'bookings',
                                        label: 'Bookings History',
                                        icon: Briefcase,
                                    },
                                    {
                                        id: 'documents',
                                        label: 'Documents',
                                        icon: FileText,
                                    },
                                    {
                                        id: 'activity',
                                        label: 'Activity Logs',
                                        icon: Activity,
                                    },
                                ].map((tab) => {
                                    const Icon = tab.icon;
                                    const isActive = activeTab === tab.id;
                                    return (
                                        <button
                                            key={tab.id}
                                            onClick={() =>
                                                setActiveTab(tab.id as any)
                                            }
                                            className={`gap-2 px-4 py-3 text-xs font-semibold flex items-center border-b-2 whitespace-nowrap transition-colors ${
                                                isActive
                                                    ? 'border-primary text-primary'
                                                    : 'text-quaternary hover:text-primary border-transparent hover:border-[#E2E8F0]'
                                            }`}
                                        >
                                            <Icon
                                                size={16}
                                                className={
                                                    isActive
                                                        ? 'text-primary'
                                                        : 'text-quaternary'
                                                }
                                            />
                                            {tab.label}
                                        </button>
                                    );
                                })}
                            </div>

                            <div className="pt-2">
                                {activeTab === 'overview' && (
                                    <div>
                                        <div className="gap-6 lg:grid-cols-2 grid grid-cols-1 items-start">
                                            <SectionCard
                                                title="Personal Details"
                                                icon={User}
                                            >
                                                <InfoRow
                                                    label="Gender"
                                                    value={customer.gender}
                                                />
                                                <InfoRow
                                                    label="Date of Birth"
                                                    value={birthDate}
                                                />
                                                <InfoRow
                                                    label="Place of Birth"
                                                    value={
                                                        customer.place_of_birth
                                                    }
                                                />
                                                <InfoRow
                                                    label="Identity Type"
                                                    value={
                                                        customer.identity_type
                                                    }
                                                />
                                                <InfoRow
                                                    label="Identity Number"
                                                    value={
                                                        customer.identity_number
                                                    }
                                                />
                                            </SectionCard>

                                            <SectionCard
                                                title="Location"
                                                icon={MapPin}
                                            >
                                                <InfoRow
                                                    label="Address"
                                                    value={fullAddress}
                                                />
                                                <InfoRow
                                                    label="Country"
                                                    value={
                                                        customer.countries?.name
                                                    }
                                                />
                                                <InfoRow
                                                    label="State"
                                                    value={
                                                        customer.states?.name
                                                    }
                                                />
                                                <InfoRow
                                                    label="City"
                                                    value={
                                                        customer.cities?.name
                                                    }
                                                />
                                                <InfoRow
                                                    label="Zip Code"
                                                    value={customer.zip_code}
                                                />
                                            </SectionCard>
                                        </div>
                                        <div className="mt-6">
                                            <SectionCard
                                                title="Account Settings"
                                                icon={CreditCard}
                                            >
                                                <InfoRow
                                                    label="Locale / Lang"
                                                    value={
                                                        (customer.locale ??
                                                        customer.lang) ? (
                                                            <span className="gap-1.5 flex items-center uppercase">
                                                                <Globe
                                                                    size={12}
                                                                    className="text-quaternary shrink-0"
                                                                />
                                                                {customer.locale ??
                                                                    customer.lang}
                                                            </span>
                                                        ) : undefined
                                                    }
                                                />
                                                <InfoRow
                                                    label="Currency"
                                                    value={
                                                        (customer.currency ??
                                                        customer.default_currency) ? (
                                                            <span className="gap-1.5 flex items-center uppercase">
                                                                <Coins
                                                                    size={12}
                                                                    className="text-quaternary shrink-0"
                                                                />
                                                                {customer.currency ??
                                                                    customer.default_currency}
                                                            </span>
                                                        ) : undefined
                                                    }
                                                />
                                                <InfoRow
                                                    label="Has Credit"
                                                    value={
                                                        <Badge
                                                            variant={
                                                                customer.has_credit
                                                                    ? 'blue'
                                                                    : 'gray'
                                                            }
                                                        >
                                                            {customer.has_credit
                                                                ? 'Eligible'
                                                                : 'Not Eligible'}
                                                        </Badge>
                                                    }
                                                />
                                                <InfoRow
                                                    label="Last Updated"
                                                    value={updatedDate}
                                                />
                                            </SectionCard>
                                        </div>
                                    </div>
                                )}

                                {activeTab === 'bookings' && (
                                    <div className="py-20 px-4 rounded-2xl flex flex-col items-center justify-center border border-dashed border-[#CBD5E1] bg-[#F8FAFC]">
                                        <div className="h-16 w-16 rounded-2xl bg-white shadow-sm mb-4 flex items-center justify-center text-[#94A3B8]">
                                            <Briefcase size={28} />
                                        </div>
                                        <h3 className="mb-1 text-sm font-bold text-primary">
                                            No Bookings Yet
                                        </h3>
                                        <p className="max-w-sm mb-6 text-xs text-quaternary text-center">
                                            This customer hasn't made any travel
                                            bookings yet. Once they do, their
                                            transaction history will appear
                                            here.
                                        </p>
                                        <button className="px-4 py-2 bg-white shadow-sm rounded-xl text-xs font-bold text-primary hover:bg-secondary border border-[#E2E8F0] transition-colors">
                                            Create Manual Booking
                                        </button>
                                    </div>
                                )}

                                {activeTab === 'documents' && (
                                    <div className="py-20 px-4 rounded-2xl flex flex-col items-center justify-center border border-dashed border-[#CBD5E1] bg-[#F8FAFC]">
                                        <div className="h-16 w-16 rounded-2xl bg-white shadow-sm mb-4 flex items-center justify-center text-[#94A3B8]">
                                            <SearchX size={28} />
                                        </div>
                                        <h3 className="mb-1 text-sm font-bold text-primary">
                                            No Documents Uploaded
                                        </h3>
                                        <p className="max-w-sm mb-6 text-xs text-quaternary text-center">
                                            Passports, visas, and other identity
                                            documents can be securely stored
                                            here.
                                        </p>
                                        <button className="px-4 py-2 bg-white shadow-sm rounded-xl text-xs font-bold text-primary hover:bg-secondary border border-[#E2E8F0] transition-colors">
                                            Upload Document
                                        </button>
                                    </div>
                                )}

                                {activeTab === 'activity' && (
                                    <div className="py-20 px-4 rounded-2xl flex flex-col items-center justify-center border border-dashed border-[#CBD5E1] bg-[#F8FAFC]">
                                        <div className="h-16 w-16 rounded-2xl bg-white shadow-sm mb-4 flex items-center justify-center text-[#94A3B8]">
                                            <Activity size={28} />
                                        </div>
                                        <h3 className="mb-1 text-sm font-bold text-primary">
                                            No Recent Activity
                                        </h3>
                                        <p className="max-w-sm text-xs text-quaternary text-center">
                                            System logs and customer activities
                                            will be recorded here for auditing
                                            purposes.
                                        </p>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </AuthenticatedLayout>
    );
}
