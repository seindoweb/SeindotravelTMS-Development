import Skeleton from '@/Components/Skeleton/Skeleton';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { flightMicroserviceApi } from '@/libs/http/mikroserviceApi';
import { Head, router } from '@inertiajs/react';
import { AlertCircle, ArrowLeft, ChevronRight } from 'lucide-react';
import { useEffect, useState } from 'react';
import AirportForm from './Partials/AirportForm';
import { AirportItem } from './Partials/ListAirportTable';

type EditProps = {
    airportKey: number;
};

export default function Edit({ airportKey }: EditProps) {
    const [airport, setAirport] = useState<AirportItem | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        let isMounted = true;

        // Immediately hydrate from sessionStorage if available for instant render
        try {
            const raw = sessionStorage.getItem('selected_airport_edit');
            if (raw) {
                const parsed = JSON.parse(raw) as AirportItem;
                if (parsed && Number(parsed.key) === Number(airportKey)) {
                    setAirport(parsed);
                    setLoading(false);
                }
            }
        } catch {
            // Ignore storage errors
        }

        // Always fetch fresh detail from API so direct URL / page refresh works seamlessly
        flightMicroserviceApi
            .post<{ data: AirportItem }>('/airport-data/detail', {
                key: Number(airportKey),
            })
            .then((res) => {
                if (isMounted && res.data?.data) {
                    setAirport(res.data.data);
                }
            })
            .catch((err) => {
                console.error('Failed to fetch airport detail for edit:', err);
            })
            .finally(() => {
                if (isMounted) setLoading(false);
            });

        return () => {
            isMounted = false;
        };
    }, [airportKey]);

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
            <Head
                title={
                    airport
                        ? `Edit Airport — ${airport.name}`
                        : `Edit Airport #${airportKey}`
                }
            />

            {loading ? (
                <div className="max-w-4xl mt-6 p-6 sm:p-8 bg-white border-[#E2E8F0] shadow-sm rounded-2xl mx-auto space-y-6 border">
                    <Skeleton className="h-7 w-48 rounded-lg" />
                    <div className="sm:grid-cols-2 gap-4 grid grid-cols-1">
                        <Skeleton className="h-10 rounded-lg sm:col-span-2" />
                        <Skeleton className="h-10 rounded-lg" />
                        <Skeleton className="h-10 rounded-lg" />
                    </div>
                    <div className="sm:grid-cols-3 gap-4 grid grid-cols-1">
                        <Skeleton className="h-10 rounded-lg" />
                        <Skeleton className="h-10 rounded-lg" />
                        <Skeleton className="h-10 rounded-lg" />
                    </div>
                </div>
            ) : airport ? (
                <AirportForm
                    key={airport.key}
                    mode="edit"
                    airport={airport}
                />
            ) : (
                <div className="max-w-xl mt-10 p-8 bg-white border-[#E2E8F0] rounded-2xl shadow-sm mx-auto flex flex-col items-center border text-center">
                    <div className="w-12 h-12 rounded-2xl bg-amber-50 text-amber-600 mb-3 flex items-center justify-center">
                        <AlertCircle size={24} />
                    </div>
                    <h3 className="text-base font-bold text-primary">
                        Airport Not Found
                    </h3>
                    <p className="text-xs text-quaternary mt-1.5 max-w-sm">
                        Unable to load airport #{airportKey} from the flight
                        service.
                    </p>
                    <button
                        type="button"
                        onClick={() =>
                            router.visit(route('flight.airports.index'))
                        }
                        className="mt-5 gap-1.5 px-4 py-2 bg-primary text-white text-xs font-bold rounded-xl hover:bg-primary-dark inline-flex cursor-pointer items-center transition-colors"
                    >
                        <ArrowLeft size={14} />
                        Back to Airports
                    </button>
                </div>
            )}
        </AuthenticatedLayout>
    );
}
