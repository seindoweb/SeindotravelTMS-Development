import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head } from '@inertiajs/react';
import { ChevronRight } from 'lucide-react';
import ListAdministratorTable from './Partials/ListAdministratorTable';

export default function Index() {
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
                    <span className="text-sm font-bold text-primary truncate">
                        Administrators
                    </span>
                </>
            }
        >
            <Head title="Administrators" />
            <div className="mt-6">
                <ListAdministratorTable />
            </div>
        </AuthenticatedLayout>
    );
}
