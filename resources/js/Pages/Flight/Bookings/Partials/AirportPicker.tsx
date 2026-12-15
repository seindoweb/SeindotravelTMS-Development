import { useDebounce } from '@/hooks/useDebounce';
import { flightMicroserviceApi } from '@/libs/http/mikroserviceApi';
import { Popover, Transition } from '@headlessui/react';
import {
    Loader2,
    MapPin,
    PlaneLanding,
    PlaneTakeoff,
    Search,
    X,
} from 'lucide-react';
import { Fragment, useEffect, useState } from 'react';

export interface SelectedAirport {
    code: string;
    name: string;
    municipality?: string;
    isoCountry?: string;
}

interface FindAirportApiItem {
    id: number;
    ident: string | null;
    type: string | null;
    name: string;
    municipality: string | null;
    iso_country: string | null;
    icao_code: string | null;
    iata_code: string | null;
    gps_code: string | null;
    local_code: string | null;
    scheduled_service: string | null;
    score?: number;
}

interface AirportPickerProps {
    label: string;
    placeholder?: string;
    variant: 'origin' | 'destination';
    value: SelectedAirport | null;
    onChange: (airport: SelectedAirport | null) => void;
    excludeCode?: string;
    position?: 'standalone' | 'left' | 'right';
    className?: string;
}

const POPULAR_AIRPORTS: SelectedAirport[] = [
    {
        code: 'CGK',
        name: 'Soekarno-Hatta International Airport',
        municipality: 'Jakarta',
        isoCountry: 'ID',
    },
    {
        code: 'KNO',
        name: 'Kualanamu International Airport',
        municipality: 'Medan',
        isoCountry: 'ID',
    },
    {
        code: 'DPS',
        name: 'I Gusti Ngurah Rai International Airport',
        municipality: 'Denpasar / Bali',
        isoCountry: 'ID',
    },
    {
        code: 'SUB',
        name: 'Juanda International Airport',
        municipality: 'Surabaya',
        isoCountry: 'ID',
    },
    {
        code: 'SIN',
        name: 'Singapore Changi Airport',
        municipality: 'Singapore',
        isoCountry: 'SG',
    },
    {
        code: 'KUL',
        name: 'Kuala Lumpur International Airport',
        municipality: 'Kuala Lumpur',
        isoCountry: 'MY',
    },
];

export default function AirportPicker({
    label,
    placeholder = 'City or airport code',
    variant,
    value,
    onChange,
    excludeCode,
    position = 'standalone',
    className = '',
}: AirportPickerProps) {
    const [searchTerm, setSearchTerm] = useState('');
    const debouncedSearch = useDebounce(searchTerm, 300);
    const [results, setResults] = useState<SelectedAirport[]>([]);
    const [isSearching, setIsSearching] = useState(false);

    useEffect(() => {
        const trimmed = debouncedSearch.trim();
        if (trimmed.length < 1) {
            setResults([]);
            setIsSearching(false);
            return;
        }

        let isMounted = true;
        setIsSearching(true);

        flightMicroserviceApi
            .get('/find-airport', {
                params: { search: trimmed },
            })
            .then((res) => {
                if (!isMounted) return;
                const rawItems: FindAirportApiItem[] = Array.isArray(
                    res.data?.data,
                )
                    ? res.data.data
                    : [];
                const mapped: SelectedAirport[] = rawItems
                    .filter((item) =>
                        Boolean(item.iata_code || item.icao_code || item.ident),
                    )
                    .map((item) => ({
                        code: (
                            item.iata_code ||
                            item.icao_code ||
                            item.ident ||
                            ''
                        ).toUpperCase(),
                        name: item.name,
                        municipality: item.municipality || undefined,
                        isoCountry: item.iso_country || undefined,
                    }));
                setResults(mapped);
            })
            .catch((err) => {
                console.error('Failed to search airports:', err);
                if (isMounted) setResults([]);
            })
            .finally(() => {
                if (isMounted) setIsSearching(false);
            });

        return () => {
            isMounted = false;
        };
    }, [debouncedSearch]);

    const Icon = variant === 'origin' ? PlaneTakeoff : PlaneLanding;
    const isSearchingMode = searchTerm.trim().length >= 1;
    const displayList = isSearchingMode ? results : POPULAR_AIRPORTS;

    const positionClasses =
        position === 'left'
            ? 'rounded-xl sm:rounded-r-none sm:pr-7'
            : position === 'right'
              ? 'rounded-xl sm:rounded-l-none sm:pl-7'
              : 'rounded-xl';

    return (
        <Popover className={`relative w-full ${className}`}>
            {({ open, close }) => (
                <>
                    <Popover.Button
                        as="div"
                        className="w-full cursor-pointer focus:outline-none"
                    >
                        <div
                            className={`${positionClasses} px-4 py-2.5 bg-white relative flex w-full flex-col border text-left transition-colors ${
                                open
                                    ? 'border-primary ring-primary ring-1 z-10'
                                    : 'hover:border-gray-400 border-[#E2E8F0]'
                            }`}
                        >
                            <span className="font-bold tracking-wider text-quaternary text-[10px] uppercase">
                                {label}
                            </span>
                            <div className="gap-2 mt-0.5 flex items-center justify-between overflow-hidden">
                                <div className="gap-2 flex min-w-0 items-center">
                                    <Icon
                                        size={16}
                                        className={`shrink-0 ${
                                            value
                                                ? 'text-primary'
                                                : 'text-quaternary-bright'
                                        }`}
                                    />
                                    {value ? (
                                        <div className="gap-1.5 flex min-w-0 items-baseline">
                                            <span className="text-sm font-bold text-primary shrink-0">
                                                {value.code}
                                            </span>
                                            <span className="text-xs font-medium text-quaternary truncate">
                                                {value.municipality
                                                    ? `${value.municipality} — ${value.name}`
                                                    : value.name}
                                            </span>
                                        </div>
                                    ) : (
                                        <span className="text-sm font-normal text-quaternary truncate">
                                            {placeholder}
                                        </span>
                                    )}
                                </div>
                                {value && (
                                    <button
                                        type="button"
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            onChange(null);
                                        }}
                                        className="p-0.5 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-full shrink-0 transition-colors"
                                        title="Clear airport"
                                    >
                                        <X size={13} />
                                    </button>
                                )}
                            </div>
                        </div>
                    </Popover.Button>

                    <Transition
                        as={Fragment}
                        enter="transition ease-out duration-100"
                        enterFrom="opacity-0 translate-y-1"
                        enterTo="opacity-100 translate-y-0"
                        leave="transition ease-in duration-75"
                        leaveFrom="opacity-100 translate-y-0"
                        leaveTo="opacity-0 translate-y-1"
                    >
                        <Popover.Panel className="mt-2 bg-white rounded-xl shadow-lg absolute left-0 z-50 w-full min-w-[290px] overflow-hidden border border-[#E2E8F0]">
                            <div className="p-3 border-b border-[#F1F5F9]">
                                <div className="relative">
                                    <Search
                                        size={14}
                                        className="left-3 top-1/2 -translate-y-1/2 text-quaternary absolute"
                                    />
                                    <input
                                        type="text"
                                        autoFocus
                                        className="focus:border-primary rounded-lg text-sm text-primary font-medium pl-8 pr-8 py-2 w-full border-transparent bg-[#F8FAFC] focus:ring-0"
                                        placeholder="Search IATA code, city, or airport..."
                                        value={searchTerm}
                                        onChange={(e) =>
                                            setSearchTerm(e.target.value)
                                        }
                                    />
                                    {searchTerm && (
                                        <button
                                            type="button"
                                            onClick={() => setSearchTerm('')}
                                            className="right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 absolute"
                                        >
                                            <X size={14} />
                                        </button>
                                    )}
                                </div>
                            </div>

                            <div className="max-h-64 overflow-y-auto">
                                <div className="px-3 py-2 bg-slate-50/80 border-b border-[#F1F5F9]">
                                    <span className="text-[10px] font-bold tracking-wider text-quaternary uppercase">
                                        {isSearchingMode
                                            ? 'Search Results'
                                            : 'Popular Airports'}
                                    </span>
                                </div>

                                {isSearching ? (
                                    <div className="py-8 gap-2 text-xs font-medium text-quaternary flex items-center justify-center">
                                        <Loader2
                                            size={16}
                                            className="animate-spin text-primary"
                                        />
                                        <span>Searching airports...</span>
                                    </div>
                                ) : displayList.length === 0 ? (
                                    <div className="py-8 px-4 text-center">
                                        <p className="text-xs font-semibold text-gray-500">
                                            No airports found for &ldquo;
                                            {searchTerm}&rdquo;
                                        </p>
                                        <p className="text-[11px] text-gray-400 mt-0.5">
                                            Try searching by IATA code (e.g.
                                            KNO, CGK, SIN) or city name.
                                        </p>
                                    </div>
                                ) : (
                                    <ul className="divide-y divide-[#F1F5F9]">
                                        {displayList.map((airport, idx) => {
                                            const isExcluded =
                                                Boolean(excludeCode) &&
                                                airport.code.toUpperCase() ===
                                                    excludeCode?.toUpperCase();
                                            const isSelected =
                                                value?.code.toUpperCase() ===
                                                airport.code.toUpperCase();

                                            return (
                                                <li
                                                    key={`${airport.code}-${idx}`}
                                                >
                                                    <button
                                                        type="button"
                                                        disabled={isExcluded}
                                                        onClick={() => {
                                                            onChange(airport);
                                                            setSearchTerm('');
                                                            close();
                                                        }}
                                                        className={`w-full px-3.5 py-2.5 flex items-center justify-between gap-3 text-left transition-colors ${
                                                            isExcluded
                                                                ? 'opacity-40 cursor-not-allowed bg-gray-50'
                                                                : isSelected
                                                                  ? 'bg-primary/5'
                                                                  : 'hover:bg-[#F8FAFC]'
                                                        }`}
                                                    >
                                                        <div className="gap-2.5 flex min-w-0 items-start">
                                                            <MapPin
                                                                size={15}
                                                                className="mt-0.5 text-quaternary shrink-0"
                                                            />
                                                            <div className="min-w-0">
                                                                <p className="text-xs font-bold text-primary truncate">
                                                                    {airport.municipality
                                                                        ? `${airport.municipality}${airport.isoCountry ? `, ${airport.isoCountry}` : ''}`
                                                                        : airport.name}
                                                                </p>
                                                                <p className="text-[11px] text-quaternary truncate">
                                                                    {
                                                                        airport.name
                                                                    }
                                                                </p>
                                                            </div>
                                                        </div>
                                                        <span className="px-2 py-0.5 text-[11px] font-mono font-bold rounded bg-slate-100 text-primary border border-slate-200 shrink-0">
                                                            {airport.code}
                                                        </span>
                                                    </button>
                                                </li>
                                            );
                                        })}
                                    </ul>
                                )}
                            </div>
                        </Popover.Panel>
                    </Transition>
                </>
            )}
        </Popover>
    );
}
