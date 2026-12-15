import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head } from '@inertiajs/react';
import { ChevronRight } from 'lucide-react';
import FlightBookingForm from './Partials/FlightBookingForm';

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
                        Flight Bookings
                    </span>
                </>
            }
        >
            <Head title="Flight Bookings" />
            <FlightBookingForm />
        </AuthenticatedLayout>
    );
}
