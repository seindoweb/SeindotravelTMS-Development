import ConfirmModal from '@/Components/ConfirmModal';
import TableOnlySkeleton from '@/Components/Skeleton/TableOnlySkeleton';
import TableActionMenu from '@/Components/TableActionMenu';
import { TableHeader } from '@/Components/TableHeading/TableHeader';
import TablePaginate from '@/Components/TablePaginate';
import { formatDate } from '@/helpers';
import { useDebounce } from '@/hooks/useDebounce';
import { api } from '@/libs/http/api';
import { Paginate, UserProps } from '@/types';
import { router } from '@inertiajs/react';
import { Edit, Eye, Plus, ShieldCheck, ShieldOff } from 'lucide-react';
import { useEffect, useState } from 'react';
import AdministratorDetailModal, {
    getRoleMeta,
} from './AdministratorDetailModal';

type AdminListResponse = {
    status: string;
    results: Paginate<UserProps>;
};

export default function ListAdministratorTable() {
    const [search, setSearch] = useState('');
    const debouncedSearch = useDebounce(search, 400);
    const [page, setPage] = useState<Paginate<UserProps> | null>(null);
    const [loading, setLoading] = useState(false);

    const [selectedAdmin, setSelectedAdmin] = useState<UserProps | null>(null);
    const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);

    const [itemToRevoke, setItemToRevoke] = useState<UserProps | null>(null);
    const [isRevokeModalOpen, setIsRevokeModalOpen] = useState(false);
    const [isRevoking, setIsRevoking] = useState(false);

    const fetchPage = async (
        urlOrPage: string | number = 1,
        s: string = debouncedSearch,
    ) => {
        setLoading(true);
        try {
            const isUrl =
                typeof urlOrPage === 'string' && urlOrPage.startsWith('http');
            const res = isUrl
                ? await api.get<AdminListResponse>(urlOrPage, { search: s })
                : await api.get<AdminListResponse>(
                      route('user.administrators.dataList'),
                      {
                          page: urlOrPage,
                          search: s,
                      },
                  );
            setPage(res.results);
        } catch (error) {
            console.error('Failed to fetch administrators:', error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchPage(1, debouncedSearch);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [debouncedSearch]);

    const handleViewDetail = (admin: UserProps) => {
        setSelectedAdmin(admin);
        setIsDetailModalOpen(true);
    };

    const handleRevokeClick = (admin: UserProps) => {
        setItemToRevoke(admin);
        setIsRevokeModalOpen(true);
    };

    const confirmRevokeRoles = async () => {
        if (!itemToRevoke) return;
        setIsRevoking(true);
        try {
            await api.del(
                route('user.administrators.deleteAllRoles', itemToRevoke.index),
            );
            setIsRevokeModalOpen(false);
            setItemToRevoke(null);
            fetchPage(page?.current_page || 1, debouncedSearch);
        } catch (error) {
            console.error('Failed to remove administrator roles:', error);
            alert('Failed to remove administrator roles.');
        } finally {
            setIsRevoking(false);
        }
    };

    const items = page?.data ?? [];

    return (
        <div className="bg-white rounded-2xl shadow-sm overflow-hidden border border-[#E2E8F0]">
            <TableHeader
                title="Administrators"
                subtitle="Manage administrator accounts and assigned system roles"
                searchValue={search}
                onSearchChange={setSearch}
                actions={[
                    {
                        label: 'Add Administrator',
                        icon: <Plus size={16} strokeWidth={2.5} />,
                        onClick: () =>
                            router.visit(route('user.administrators.create')),
                    },
                ]}
            />

            <div className="min-h-[300px] overflow-x-auto">
                {loading ? (
                    <TableOnlySkeleton />
                ) : (
                    <table className="w-full border-collapse text-left">
                        <thead>
                            <tr className="border-b border-[#E2E8F0] bg-[#F8FAFC]">
                                <th className="py-3.5 px-6 text-xs font-bold text-primary">
                                    Administrator
                                </th>
                                <th className="py-3.5 px-6 text-xs font-bold text-primary">
                                    Contact
                                </th>
                                <th className="py-3.5 px-6 text-xs font-bold text-primary">
                                    Roles
                                </th>
                                <th className="py-3.5 px-6 text-xs font-bold text-primary">
                                    Status
                                </th>
                                <th className="py-3.5 px-6 text-xs font-bold text-primary">
                                    Joined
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
                                        colSpan={6}
                                        className="py-12 px-6 text-sm text-quaternary text-center"
                                    >
                                        No administrators found.
                                    </td>
                                </tr>
                            ) : (
                                items.map((admin) => (
                                    <tr
                                        key={admin.id}
                                        className="hover:bg-gray-50/50 transition-colors"
                                    >
                                        <td className="py-4 px-6">
                                            <div className="gap-3 flex items-center">
                                                <img
                                                    src={
                                                        admin.profile_photo_path
                                                    }
                                                    alt={admin.full_name}
                                                    className="w-9 h-9 rounded-xl object-cover shrink-0 border border-[#E2E8F0]"
                                                />
                                                <div className="min-w-0">
                                                    <div className="text-xs font-bold text-primary truncate">
                                                        {admin.full_name}
                                                    </div>
                                                    {admin.tracking_code && (
                                                        <div className="font-mono text-quaternary text-[11px]">
                                                            {
                                                                admin.tracking_code
                                                            }
                                                        </div>
                                                    )}
                                                </div>
                                            </div>
                                        </td>

                                        <td className="py-4 px-6">
                                            <div className="text-xs font-medium text-primary flex items-center gap-1">
                                                <span>{admin.email}</span>
                                                {admin.is_verified && (
                                                    <ShieldCheck
                                                        size={13}
                                                        className="text-emerald-600 shrink-0"
                                                    />
                                                )}
                                            </div>
                                            <div className="text-quaternary text-[11px] mt-0.5">
                                                {admin.phone_number
                                                    ? [
                                                          admin.dial_code,
                                                          admin.phone_number,
                                                      ]
                                                          .filter(Boolean)
                                                          .join(' ')
                                                    : '—'}
                                            </div>
                                        </td>

                                        <td className="py-4 px-6">
                                            <div className="gap-1.5 flex flex-wrap">
                                                {admin.roles &&
                                                admin.roles.length > 0 ? (
                                                    admin.roles.map((role) => {
                                                        const meta =
                                                            getRoleMeta(
                                                                role.name,
                                                            );
                                                        return (
                                                            <span
                                                                key={role.id}
                                                                className={`px-2.5 py-0.5 text-[11px] font-bold rounded-full border ${meta.badge}`}
                                                            >
                                                                {meta.label}
                                                            </span>
                                                        );
                                                    })
                                                ) : (
                                                    <span className="text-xs text-gray-400 italic">
                                                        No Roles
                                                    </span>
                                                )}
                                            </div>
                                        </td>

                                        <td className="py-4 px-6">
                                            <span
                                                className={`px-2.5 py-0.5 text-[11px] font-semibold inline-flex items-center rounded-full border ${
                                                    admin.active
                                                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                                        : 'bg-slate-100 text-slate-600 border-slate-200'
                                                }`}
                                            >
                                                {admin.active
                                                    ? 'Active'
                                                    : 'Inactive'}
                                            </span>
                                        </td>

                                        <td className="py-4 px-6 whitespace-nowrap">
                                            <span className="text-xs text-quaternary">
                                                {admin.created_at
                                                    ? formatDate(
                                                          admin.created_at,
                                                      )
                                                    : '—'}
                                            </span>
                                        </td>

                                        <td className="py-4 px-6 text-right">
                                            <TableActionMenu
                                                menuWidth="w-48"
                                                groups={[
                                                    [
                                                        {
                                                            label: 'View Details',
                                                            icon: (
                                                                <Eye
                                                                    size={16}
                                                                />
                                                            ),
                                                            onClick: () =>
                                                                handleViewDetail(
                                                                    admin,
                                                                ),
                                                        },
                                                        {
                                                            label: 'Edit Roles',
                                                            icon: (
                                                                <Edit
                                                                    size={16}
                                                                />
                                                            ),
                                                            href: route(
                                                                'user.administrators.edit',
                                                                admin.index,
                                                            ),
                                                        },
                                                    ],
                                                    [
                                                        {
                                                            label: 'Remove Roles',
                                                            icon: (
                                                                <ShieldOff
                                                                    size={16}
                                                                />
                                                            ),
                                                            variant: 'danger',
                                                            onClick: () =>
                                                                handleRevokeClick(
                                                                    admin,
                                                                ),
                                                        },
                                                    ],
                                                ]}
                                            />
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                )}
            </div>

            {page && (
                <TablePaginate
                    page={page}
                    loading={loading}
                    onNavigate={(url) => fetchPage(url, debouncedSearch)}
                />
            )}

            <AdministratorDetailModal
                isOpen={isDetailModalOpen}
                onClose={() => setIsDetailModalOpen(false)}
                administrator={selectedAdmin}
            />

            <ConfirmModal
                isOpen={isRevokeModalOpen}
                onClose={() => {
                    if (!isRevoking) {
                        setIsRevokeModalOpen(false);
                        setItemToRevoke(null);
                    }
                }}
                onConfirm={confirmRevokeRoles}
                title="Remove Administrator Roles"
                message={
                    itemToRevoke
                        ? `Remove all assigned roles from "${itemToRevoke.full_name}" (${itemToRevoke.email})? Their account data will remain preserved in the system as a customer.`
                        : 'Are you sure you want to remove all roles from this administrator?'
                }
                confirmText="Yes, Remove Roles"
                cancelText="Cancel"
                isProcessing={isRevoking}
            />
        </div>
    );
}
