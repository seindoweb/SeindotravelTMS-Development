import { Popover, Transition } from '@headlessui/react';
import {
    Armchair,
    ArrowLeftRight,
    ArrowRight,
    Check,
    ChevronDown,
    Copy,
    Plus,
    Route,
    Search,
    X,
} from 'lucide-react';
import { Fragment, useState } from 'react';
import AirportPicker, { SelectedAirport } from './AirportPicker';
import FlightDatePicker from './FlightDatePicker';
import FlightPaxPicker, { FlightPaxCount } from './FlightPaxPicker';

export type FlightTripType = 'ONEWAY' | 'ROUNDTRIP' | 'MULTICITY';
export type FlightCabinClass =
    'ECONOMY' | 'PREMIUM_ECONOMY' | 'BUSINESS' | 'FIRST';

export interface FlightSearchPayload {
    sectorInfos: {
        src: { code: string };
        dest: { code: string };
        date: string;
    }[];
    paxCount: {
        adt: string;
        chd: string;
        inf: string;
    };
    class: FlightCabinClass;
    directOnly: boolean;
    type: FlightTripType;
}

interface MultiCityLeg {
    id: string;
    origin: SelectedAirport | null;
    destination: SelectedAirport | null;
    date: Date | null;
}

const TRIP_TABS: {
    value: FlightTripType;
    label: string;
    icon: typeof ArrowRight;
}[] = [
    { value: 'ONEWAY', label: 'One-way', icon: ArrowRight },
    { value: 'ROUNDTRIP', label: 'Round-trip', icon: ArrowLeftRight },
    { value: 'MULTICITY', label: 'Multi-city', icon: Route },
];

const CABIN_CLASS_OPTIONS: {
    value: FlightCabinClass;
    label: string;
    description: string;
}[] = [
    {
        value: 'ECONOMY',
        label: 'Economy',
        description: 'Standard cabin seating',
    },
    {
        value: 'PREMIUM_ECONOMY',
        label: 'Premium Economy',
        description: 'Extra legroom & priority',
    },
    {
        value: 'BUSINESS',
        label: 'Business',
        description: 'Lounge access & lie-flat seats',
    },
    {
        value: 'FIRST',
        label: 'First Class',
        description: 'Private suites & premium dining',
    },
];

const MAX_MULTICITY_LEGS = 5;

function formatApiDate(date: Date | null): string {
    if (!date) return '';
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
}

export default function FlightBookingForm() {
    const [tripType, setTripType] = useState<FlightTripType>('ROUNDTRIP');

    // One-way & Round-trip state
    const [origin, setOrigin] = useState<SelectedAirport | null>(null);
    const [destination, setDestination] = useState<SelectedAirport | null>(
        null,
    );
    const [departureDate, setDepartureDate] = useState<Date | null>(null);
    const [returnDate, setReturnDate] = useState<Date | null>(null);
    const [swapRotated, setSwapRotated] = useState(false);

    // Multi-city state (min 2, max 5)
    const [legs, setLegs] = useState<MultiCityLeg[]>([
        { id: 'leg-1', origin: null, destination: null, date: null },
        { id: 'leg-2', origin: null, destination: null, date: null },
    ]);

    // Shared flight options
    const [pax, setPax] = useState<FlightPaxCount>({
        adt: 1,
        chd: 0,
        inf: 0,
    });
    const [cabinClass, setCabinClass] = useState<FlightCabinClass>('ECONOMY');
    const [directOnly, setDirectOnly] = useState<boolean>(false);

    // UI state
    const [error, setError] = useState<string | null>(null);
    const [submittedPayload, setSubmittedPayload] =
        useState<FlightSearchPayload | null>(null);
    const [copiedPayload, setCopiedPayload] = useState(false);

    const handleSwapMain = () => {
        setOrigin(destination);
        setDestination(origin);
        setSwapRotated((prev) => !prev);
    };

    const handleSwapLeg = (index: number) => {
        setLegs((prev) =>
            prev.map((leg, i) =>
                i === index
                    ? {
                          ...leg,
                          origin: leg.destination,
                          destination: leg.origin,
                      }
                    : leg,
            ),
        );
    };

    const updateLeg = (index: number, patch: Partial<MultiCityLeg>) => {
        setLegs((prev) =>
            prev.map((leg, i) => (i === index ? { ...leg, ...patch } : leg)),
        );
    };

    const addLeg = () => {
        if (legs.length >= MAX_MULTICITY_LEGS) return;
        const lastLeg = legs[legs.length - 1];
        setLegs((prev) => [
            ...prev,
            {
                id: `leg-${Date.now()}`,
                origin: lastLeg?.destination ?? null,
                destination: null,
                date: null,
            },
        ]);
    };

    const removeLeg = (index: number) => {
        if (legs.length <= 2) return;
        setLegs((prev) => prev.filter((_, i) => i !== index));
    };

    const handleTabChange = (nextType: FlightTripType) => {
        setTripType(nextType);
        setError(null);
        setSubmittedPayload(null);

        // Pre-populate first multi-city leg from current single/round-trip selection
        if (nextType === 'MULTICITY' && !legs[0].origin && origin) {
            setLegs((prev) =>
                prev.map((leg, idx) =>
                    idx === 0
                        ? {
                              ...leg,
                              origin,
                              destination,
                              date: departureDate,
                          }
                        : idx === 1 && !leg.origin && destination
                          ? { ...leg, origin: destination }
                          : leg,
                ),
            );
        }
    };

    const handleSearch = () => {
        setError(null);

        const sectorInfos: FlightSearchPayload['sectorInfos'] = [];

        if (tripType === 'ONEWAY') {
            if (!origin || !destination) {
                setError('Please select both origin and destination airports.');
                return;
            }
            if (origin.code === destination.code) {
                setError('Origin and destination airports must be different.');
                return;
            }
            if (!departureDate) {
                setError('Please select a departure date.');
                return;
            }
            sectorInfos.push({
                src: { code: origin.code },
                dest: { code: destination.code },
                date: formatApiDate(departureDate),
            });
        } else if (tripType === 'ROUNDTRIP') {
            if (!origin || !destination) {
                setError('Please select both origin and destination airports.');
                return;
            }
            if (origin.code === destination.code) {
                setError('Origin and destination airports must be different.');
                return;
            }
            if (!departureDate || !returnDate) {
                setError('Please select both departure and return dates.');
                return;
            }
            if (returnDate < departureDate) {
                setError('Return date cannot be earlier than departure date.');
                return;
            }
            sectorInfos.push(
                {
                    src: { code: origin.code },
                    dest: { code: destination.code },
                    date: formatApiDate(departureDate),
                },
                {
                    src: { code: destination.code },
                    dest: { code: origin.code },
                    date: formatApiDate(returnDate),
                },
            );
        } else {
            for (let i = 0; i < legs.length; i++) {
                const leg = legs[i];
                if (!leg.origin || !leg.destination) {
                    setError(
                        `Please select origin and destination for Flight ${i + 1}.`,
                    );
                    return;
                }
                if (leg.origin.code === leg.destination.code) {
                    setError(
                        `Origin and destination must be different for Flight ${i + 1}.`,
                    );
                    return;
                }
                if (!leg.date) {
                    setError(
                        `Please select a departure date for Flight ${i + 1}.`,
                    );
                    return;
                }
                if (i > 0 && legs[i - 1].date && leg.date < legs[i - 1].date!) {
                    setError(
                        `Flight ${i + 1} date cannot be earlier than Flight ${i} date.`,
                    );
                    return;
                }
                sectorInfos.push({
                    src: { code: leg.origin.code },
                    dest: { code: leg.destination.code },
                    date: formatApiDate(leg.date),
                });
            }
        }

        const payload: FlightSearchPayload = {
            sectorInfos,
            paxCount: {
                adt: String(pax.adt),
                chd: String(pax.chd),
                inf: String(pax.inf),
            },
            class: cabinClass,
            directOnly,
            type: tripType,
        };

        console.log('Flight Search Payload:', payload);
        setSubmittedPayload(payload);
    };

    const handleCopyPayload = () => {
        if (!submittedPayload) return;
        navigator.clipboard?.writeText(
            JSON.stringify(submittedPayload, null, 2),
        );
        setCopiedPayload(true);
        setTimeout(() => setCopiedPayload(false), 1800);
    };

    const selectedCabinOption =
        CABIN_CLASS_OPTIONS.find((opt) => opt.value === cabinClass) ??
        CABIN_CLASS_OPTIONS[0];

    const renderCompactCabinPicker = () => (
        <Popover className="relative">
            {({ open, close }) => (
                <>
                    <Popover.Button
                        as="div"
                        className="cursor-pointer focus:outline-none"
                    >
                        <div
                            className={`gap-2 px-3 py-2 rounded-xl bg-white inline-flex items-center border transition-colors ${
                                open
                                    ? 'border-primary ring-primary ring-1'
                                    : 'hover:border-gray-400 border-[#E2E8F0]'
                            }`}
                        >
                            <Armchair
                                size={14}
                                className="text-primary shrink-0"
                            />
                            <span className="text-xs font-bold text-primary whitespace-nowrap">
                                {selectedCabinOption.label}
                            </span>
                            <ChevronDown
                                size={14}
                                className={`text-quaternary shrink-0 transition-transform ${
                                    open ? 'rotate-180' : ''
                                }`}
                            />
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
                        <Popover.Panel className="mt-2 py-1.5 bg-white rounded-xl shadow-lg left-0 lg:left-auto lg:right-0 w-56 absolute z-50 border border-[#E2E8F0]">
                            {CABIN_CLASS_OPTIONS.map((option) => {
                                const isSelected = option.value === cabinClass;
                                return (
                                    <button
                                        key={option.value}
                                        type="button"
                                        onClick={() => {
                                            setCabinClass(option.value);
                                            close();
                                        }}
                                        className={`px-3.5 py-2.5 flex w-full items-center justify-between text-left transition-colors ${
                                            isSelected
                                                ? 'bg-primary/5'
                                                : 'hover:bg-[#F8FAFC]'
                                        }`}
                                    >
                                        <div>
                                            <p className="text-xs font-bold text-primary">
                                                {option.label}
                                            </p>
                                            <p className="text-quaternary text-[11px]">
                                                {option.description}
                                            </p>
                                        </div>
                                        {isSelected && (
                                            <Check
                                                size={15}
                                                className="text-primary shrink-0"
                                            />
                                        )}
                                    </button>
                                );
                            })}
                        </Popover.Panel>
                    </Transition>
                </>
            )}
        </Popover>
    );

    const renderPairedAirports = (
        fromValue: SelectedAirport | null,
        toValue: SelectedAirport | null,
        onFromChange: (val: SelectedAirport | null) => void,
        onToChange: (val: SelectedAirport | null) => void,
        onSwap: () => void,
        rotated = false,
        swapAriaLabel = 'Swap origin and destination',
    ) => (
        <div className="sm:flex-row relative flex w-full flex-col items-center">
            <div className="min-w-0 sm:flex-1 w-full">
                <AirportPicker
                    label="From"
                    placeholder="Origin airport"
                    variant="origin"
                    position="left"
                    value={fromValue}
                    onChange={onFromChange}
                    excludeCode={toValue?.code}
                />
            </div>

            <button
                type="button"
                onClick={onSwap}
                title="Swap origin and destination"
                aria-label={swapAriaLabel}
                className="-my-3 sm:my-0 sm:-mx-4 w-8 h-8 sm:w-9 sm:h-9 bg-white hover:border-primary hover:bg-primary/5 text-primary shadow-sm z-20 flex shrink-0 items-center justify-center rounded-full border border-[#E2E8F0] transition-all active:scale-95"
            >
                <ArrowLeftRight
                    size={14}
                    className={`sm:rotate-0 rotate-90 transition-transform duration-200 ${
                        rotated ? 'sm:rotate-180' : ''
                    }`}
                />
            </button>

            <div className="min-w-0 sm:flex-1 w-full">
                <AirportPicker
                    label="To"
                    placeholder="Destination airport"
                    variant="destination"
                    position="right"
                    value={toValue}
                    onChange={onToChange}
                    excludeCode={fromValue?.code}
                />
            </div>
        </div>
    );

    return (
        <div className="space-y-4">
            <div className="bg-white px-4 py-3 rounded-2xl shadow-sm border border-[#E2E8F0]">
                {/* Title */}
                <div className="mb-2">
                    <h1 className="text-2xl font-bold text-primary">
                        Flight Booking for Clients
                    </h1>
                    <p className="mt-0 text-sm text-quaternary">
                        Search domestic and international routes to issue
                        tickets effortlessly.
                    </p>
                </div>

                {/* Top Options Toolbar: Trip Tabs (left) | Pax, Cabin, Direct (right) */}
                <div className="gap-3 mb-2 pb-2 lg:flex-row lg:items-center lg:justify-between flex flex-col border-b border-[#F1F5F9]">
                    <div
                        role="tablist"
                        aria-label="Flight trip type"
                        className="p-1 rounded-xl sm:w-auto inline-flex w-full self-start bg-[#F1F5F9]"
                    >
                        {TRIP_TABS.map((tab) => {
                            const Icon = tab.icon;
                            const isActive = tripType === tab.value;
                            return (
                                <button
                                    key={tab.value}
                                    type="button"
                                    role="tab"
                                    aria-selected={isActive}
                                    onClick={() => handleTabChange(tab.value)}
                                    className={`sm:flex-none gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-bold inline-flex flex-1 items-center justify-center transition-all ${
                                        isActive
                                            ? 'bg-white text-primary shadow-sm'
                                            : 'text-quaternary hover:text-primary'
                                    }`}
                                >
                                    <Icon size={13} />
                                    <span>{tab.label}</span>
                                </button>
                            );
                        })}
                    </div>

                    <div className="gap-2 flex flex-wrap items-center">
                        <FlightPaxPicker pax={pax} onChange={setPax} compact />
                        {renderCompactCabinPicker()}
                        <label
                            className={`gap-2 px-3 py-2 rounded-xl inline-flex cursor-pointer items-center border transition-colors select-none ${
                                directOnly
                                    ? 'border-primary bg-primary/5 text-primary'
                                    : 'bg-white text-quaternary hover:border-gray-400 hover:text-primary border-[#E2E8F0]'
                            }`}
                        >
                            <input
                                type="checkbox"
                                checked={directOnly}
                                onChange={(e) =>
                                    setDirectOnly(e.target.checked)
                                }
                                className="h-3.5 w-3.5 rounded border-gray-300 text-primary focus:ring-primary"
                            />
                            <span className="text-xs font-bold whitespace-nowrap">
                                Direct only
                            </span>
                        </label>
                    </div>
                </div>

                {/* Validation Error */}
                {error && (
                    <div className="gap-2 p-3 mb-4 text-sm font-medium text-red-600 border-red-100 rounded-xl bg-red-50 flex items-center justify-between border">
                        <span>{error}</span>
                        <button
                            type="button"
                            onClick={() => setError(null)}
                            className="text-red-400 hover:text-red-600"
                        >
                            <X size={15} />
                        </button>
                    </div>
                )}

                {/* Main Search Area */}
                {tripType !== 'MULTICITY' ? (
                    /* Single-row OTA Search Bar for One-way & Round-trip */
                    <div className="gap-3 xl:flex-row flex w-full flex-col items-stretch">
                        <div className="xl:flex-[5] min-w-0">
                            {renderPairedAirports(
                                origin,
                                destination,
                                setOrigin,
                                setDestination,
                                handleSwapMain,
                                swapRotated,
                            )}
                        </div>

                        <div className="xl:flex-[3] min-w-0">
                            {tripType === 'ONEWAY' ? (
                                <FlightDatePicker
                                    mode="single"
                                    label="Departure Date"
                                    date={departureDate}
                                    onChange={setDepartureDate}
                                />
                            ) : (
                                <FlightDatePicker
                                    mode="range"
                                    departureDate={departureDate}
                                    returnDate={returnDate}
                                    onDepartureChange={setDepartureDate}
                                    onReturnChange={setReturnDate}
                                />
                            )}
                        </div>

                        <div className="xl:w-auto flex shrink-0 items-stretch">
                            <button
                                type="button"
                                onClick={handleSearch}
                                className="gap-2 bg-primary hover:bg-primary-bright text-white px-7 py-3 xl:py-0 rounded-xl font-bold text-sm shadow-sm hover:shadow-md flex w-full items-center justify-center whitespace-nowrap transition-all active:scale-[0.98]"
                            >
                                <Search size={17} strokeWidth={2.5} />
                                <span>Search Flights</span>
                            </button>
                        </div>
                    </div>
                ) : (
                    /* Slim Multi-city Rows (2 to 5 flights) */
                    <div className="space-y-2.5">
                        {legs.map((leg, index) => (
                            <div
                                key={leg.id}
                                className="gap-2.5 xl:flex-row xl:items-center flex flex-col items-stretch"
                            >
                                {/* Row Number + Mobile Remove */}
                                <div className="xl:justify-center flex shrink-0 items-center justify-between">
                                    <div className="gap-2 flex items-center">
                                        <span className="w-7 h-7 bg-slate-100 text-primary text-xs font-bold flex shrink-0 items-center justify-center rounded-full border border-[#E2E8F0]">
                                            {index + 1}
                                        </span>
                                        <span className="text-xs font-bold tracking-wider text-quaternary xl:hidden uppercase">
                                            Flight {index + 1}
                                        </span>
                                    </div>
                                    {legs.length > 2 && (
                                        <button
                                            type="button"
                                            onClick={() => removeLeg(index)}
                                            className="gap-1 text-xs font-semibold xl:hidden text-rose-500 hover:text-rose-600 inline-flex items-center"
                                        >
                                            <X size={14} />
                                            <span>Remove</span>
                                        </button>
                                    )}
                                </div>

                                {/* Paired Origin <-> Destination */}
                                <div className="min-w-0 xl:flex-1">
                                    {renderPairedAirports(
                                        leg.origin,
                                        leg.destination,
                                        (val) =>
                                            updateLeg(index, { origin: val }),
                                        (val) =>
                                            updateLeg(index, {
                                                destination: val,
                                            }),
                                        () => handleSwapLeg(index),
                                        false,
                                        `Swap Flight ${index + 1} origin and destination`,
                                    )}
                                </div>

                                {/* Leg Date */}
                                <div className="xl:w-56 shrink-0">
                                    <FlightDatePicker
                                        mode="single"
                                        label="Departure Date"
                                        date={leg.date}
                                        onChange={(val) =>
                                            updateLeg(index, { date: val })
                                        }
                                        minDate={
                                            index > 0
                                                ? legs[index - 1].date
                                                : null
                                        }
                                    />
                                </div>

                                {/* Desktop Remove Button (or spacer for alignment) */}
                                <div className="xl:flex w-9 hidden shrink-0 items-center justify-center">
                                    {legs.length > 2 ? (
                                        <button
                                            type="button"
                                            onClick={() => removeLeg(index)}
                                            title={`Remove Flight ${index + 1}`}
                                            aria-label={`Remove Flight ${index + 1}`}
                                            className="text-gray-400 w-9 h-9 rounded-xl hover:text-rose-600 hover:bg-rose-50 hover:border-rose-100 flex items-center justify-center border border-transparent transition-colors"
                                        >
                                            <X size={16} />
                                        </button>
                                    ) : (
                                        <span className="w-9 h-9" />
                                    )}
                                </div>
                            </div>
                        ))}

                        {/* Multi-city Footer Bar */}
                        <div className="pt-3 mt-1 gap-3 sm:flex-row sm:items-center sm:justify-between flex flex-col border-t border-[#F1F5F9]">
                            {legs.length < MAX_MULTICITY_LEGS ? (
                                <button
                                    type="button"
                                    onClick={addLeg}
                                    className="gap-1.5 px-4 py-2.5 text-xs font-bold text-primary bg-white border-slate-300 hover:border-primary hover:bg-primary/5 rounded-xl inline-flex items-center justify-center border border-dashed transition-colors"
                                >
                                    <Plus size={14} strokeWidth={2.5} />
                                    <span>
                                        Add Flight ({legs.length}/
                                        {MAX_MULTICITY_LEGS})
                                    </span>
                                </button>
                            ) : (
                                <span className="text-xs font-medium text-quaternary">
                                    Maximum {MAX_MULTICITY_LEGS} flights reached
                                </span>
                            )}

                            <button
                                type="button"
                                onClick={handleSearch}
                                className="gap-2 bg-primary hover:bg-primary-bright text-white px-7 py-3 rounded-xl font-bold text-sm shadow-sm hover:shadow-md inline-flex items-center justify-center transition-all active:scale-[0.98]"
                            >
                                <Search size={17} strokeWidth={2.5} />
                                <span>Search Flights</span>
                            </button>
                        </div>
                    </div>
                )}
            </div>

            {/* Request Payload Preview (ready to connect to search API) */}
            {submittedPayload && (
                <div className="bg-white p-5 rounded-2xl shadow-sm border border-[#E2E8F0]">
                    <div className="mb-3 flex items-center justify-between">
                        <div>
                            <h2 className="text-sm font-bold text-primary">
                                Search Request Payload Preview
                            </h2>
                            <p className="text-xs text-quaternary">
                                Ready to be sent once the flight search endpoint
                                is connected.
                            </p>
                        </div>
                        <div className="gap-2 flex items-center">
                            <button
                                type="button"
                                onClick={handleCopyPayload}
                                className="gap-1.5 px-3 py-1.5 text-xs font-semibold text-primary bg-slate-100 hover:bg-slate-200 rounded-lg inline-flex items-center transition-colors"
                            >
                                {copiedPayload ? (
                                    <>
                                        <Check size={13} />
                                        <span>Copied</span>
                                    </>
                                ) : (
                                    <>
                                        <Copy size={13} />
                                        <span>Copy JSON</span>
                                    </>
                                )}
                            </button>
                            <button
                                type="button"
                                onClick={() => setSubmittedPayload(null)}
                                className="p-1.5 text-quaternary hover:text-primary rounded-lg hover:bg-slate-100 transition-colors"
                                title="Dismiss preview"
                            >
                                <X size={15} />
                            </button>
                        </div>
                    </div>
                    <pre className="p-4 font-mono text-xs rounded-xl bg-slate-900 text-slate-100 overflow-x-auto">
                        {JSON.stringify(submittedPayload, null, 2)}
                    </pre>
                </div>
            )}
        </div>
    );
}
