import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head } from '@inertiajs/react';
import { ChevronRight } from 'lucide-react';
import FlightOrdersList from './Partials/FlightOrdersList';

export default function OrderList() {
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
                        Flight Orders
                    </span>
                </>
            }
        >
            <Head title="Flight Orders" />
            <FlightOrdersList />
        </AuthenticatedLayout>
    );
}
