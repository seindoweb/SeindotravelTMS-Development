import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head } from '@inertiajs/react';
import { ChevronRight } from 'lucide-react';
import ListAirportTable from './Partials/ListAirportTable';

export default function Index() {
    return (
        <AuthenticatedLayout
            header={
                <>
                    <span className="text-sm font-bold text-primary truncate">
                        Flight
                    </span>
                    <ChevronRight
                        size={14}
                        className="sm:block hidden text-[#CBD5E1]"
                    />
                    <span className="text-sm font-bold text-primary truncate">
                        Airports
                    </span>
                </>
            }
        >
            <Head title="Airports" />
            <div className="mt-6">
                <ListAirportTable />
            </div>
        </AuthenticatedLayout>
    );
}
