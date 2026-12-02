import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { UserProps } from '@/types';
import { Head } from '@inertiajs/react';
import { ChevronRight } from 'lucide-react';
import AdministratorForm from './Partials/AdministratorForm';

type EditProps = {
    administrator: UserProps;
};

export default function Edit({ administrator }: EditProps) {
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
                    <ChevronRight
                        size={14}
                        className="sm:block hidden text-[#CBD5E1]"
                    />
                    <span className="text-sm font-bold text-primary truncate">
                        Edit
                    </span>
                </>
            }
        >
            <Head title={`Edit Administrator — ${administrator.full_name}`} />
            <AdministratorForm mode="edit" administrator={administrator} />
        </AuthenticatedLayout>
    );
}
