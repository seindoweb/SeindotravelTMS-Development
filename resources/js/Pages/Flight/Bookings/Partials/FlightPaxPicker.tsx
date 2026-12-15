import { Popover, Transition } from '@headlessui/react';
import { ChevronDown, Minus, Plus, Users } from 'lucide-react';
import { Fragment } from 'react';

export interface FlightPaxCount {
    adt: number;
    chd: number;
    inf: number;
}

interface FlightPaxPickerProps {
    pax: FlightPaxCount;
    onChange: (pax: FlightPaxCount) => void;
    compact?: boolean;
}

const MAX_SEATED_PAX = 9;

export default function FlightPaxPicker({
    pax,
    onChange,
    compact = false,
}: FlightPaxPickerProps) {
    const totalSeated = pax.adt + pax.chd;
    const totalPax = pax.adt + pax.chd + pax.inf;

    const updatePax = (key: keyof FlightPaxCount, delta: number) => {
        const next = { ...pax };

        if (key === 'adt') {
            const candidate = pax.adt + delta;
            if (candidate < 1 || candidate + pax.chd > MAX_SEATED_PAX) return;
            next.adt = candidate;
            // Airline rule: infants cannot exceed adults
            if (next.inf > next.adt) {
                next.inf = next.adt;
            }
        } else if (key === 'chd') {
            const candidate = pax.chd + delta;
            if (candidate < 0 || pax.adt + candidate > MAX_SEATED_PAX) return;
            next.chd = candidate;
        } else if (key === 'inf') {
            const candidate = pax.inf + delta;
            if (candidate < 0 || candidate > pax.adt) return;
            next.inf = candidate;
        }

        onChange(next);
    };

    const summaryParts = [
        `${pax.adt} Adult${pax.adt > 1 ? 's' : ''}`,
        pax.chd > 0 ? `${pax.chd} Child${pax.chd > 1 ? 'ren' : ''}` : null,
        pax.inf > 0 ? `${pax.inf} Infant${pax.inf > 1 ? 's' : ''}` : null,
    ].filter(Boolean);

    return (
        <Popover className={`relative ${compact ? 'w-auto' : 'w-full'}`}>
            {({ open, close }) => (
                <>
                    <Popover.Button
                        as="div"
                        className="w-full cursor-pointer focus:outline-none"
                    >
                        {compact ? (
                            <div
                                className={`gap-2 px-3 py-2 rounded-xl bg-white border inline-flex items-center transition-colors ${
                                    open
                                        ? 'border-primary ring-1 ring-primary'
                                        : 'border-[#E2E8F0] hover:border-gray-400'
                                }`}
                            >
                                <Users
                                    size={14}
                                    className="text-primary shrink-0"
                                />
                                <span className="text-xs font-bold text-primary whitespace-nowrap">
                                    {summaryParts.join(', ')}
                                </span>
                                <ChevronDown
                                    size={14}
                                    className={`text-quaternary shrink-0 transition-transform ${
                                        open ? 'rotate-180' : ''
                                    }`}
                                />
                            </div>
                        ) : (
                            <div
                                className={`rounded-xl px-4 py-2.5 bg-white relative flex w-full flex-col border text-left transition-colors ${
                                    open
                                        ? 'border-primary ring-primary ring-1'
                                        : 'hover:border-gray-400 border-[#E2E8F0]'
                                }`}
                            >
                                <span className="font-bold tracking-wider text-quaternary text-[10px] uppercase">
                                    Passengers
                                </span>
                                <div className="gap-2 mt-0.5 flex items-center overflow-hidden">
                                    <Users
                                        size={16}
                                        className="text-primary shrink-0"
                                    />
                                    <span className="text-sm font-bold text-primary truncate">
                                        {summaryParts.join(', ')}
                                    </span>
                                </div>
                            </div>
                        )}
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
                        <Popover.Panel
                            className={`mt-2 p-4 bg-white rounded-xl shadow-lg absolute z-50 w-72 sm:w-80 border border-[#E2E8F0] ${
                                compact ? 'left-0 lg:left-auto lg:right-0' : 'right-0 sm:left-0'
                            }`}
                        >
                            <div className="pb-3 mb-3 flex items-center justify-between border-b border-[#F1F5F9]">
                                <div>
                                    <p className="text-xs font-bold text-primary">
                                        Passenger Count
                                    </p>
                                    <p className="text-[11px] text-quaternary">
                                        Total {totalPax} passenger
                                        {totalPax > 1 ? 's' : ''} (max 9 seats)
                                    </p>
                                </div>
                            </div>

                            <div className="space-y-3.5">
                                {/* Adult */}
                                <div className="flex items-center justify-between">
                                    <div>
                                        <p className="text-sm font-bold text-primary">
                                            Adult
                                        </p>
                                        <p className="text-[11px] text-quaternary">
                                            Age 12 years and older
                                        </p>
                                    </div>
                                    <div className="gap-2.5 flex items-center">
                                        <button
                                            type="button"
                                            disabled={pax.adt <= 1}
                                            onClick={() => updatePax('adt', -1)}
                                            className="w-8 h-8 rounded-lg border border-[#E2E8F0] flex items-center justify-center text-primary hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                                        >
                                            <Minus size={14} />
                                        </button>
                                        <span className="w-5 text-sm font-bold text-primary text-center">
                                            {pax.adt}
                                        </span>
                                        <button
                                            type="button"
                                            disabled={
                                                totalSeated >= MAX_SEATED_PAX
                                            }
                                            onClick={() => updatePax('adt', 1)}
                                            className="w-8 h-8 rounded-lg border border-[#E2E8F0] flex items-center justify-center text-primary hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                                        >
                                            <Plus size={14} />
                                        </button>
                                    </div>
                                </div>

                                {/* Child */}
                                <div className="flex items-center justify-between">
                                    <div>
                                        <p className="text-sm font-bold text-primary">
                                            Child
                                        </p>
                                        <p className="text-[11px] text-quaternary">
                                            Age 2 – 11 years
                                        </p>
                                    </div>
                                    <div className="gap-2.5 flex items-center">
                                        <button
                                            type="button"
                                            disabled={pax.chd <= 0}
                                            onClick={() => updatePax('chd', -1)}
                                            className="w-8 h-8 rounded-lg border border-[#E2E8F0] flex items-center justify-center text-primary hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                                        >
                                            <Minus size={14} />
                                        </button>
                                        <span className="w-5 text-sm font-bold text-primary text-center">
                                            {pax.chd}
                                        </span>
                                        <button
                                            type="button"
                                            disabled={
                                                totalSeated >= MAX_SEATED_PAX
                                            }
                                            onClick={() => updatePax('chd', 1)}
                                            className="w-8 h-8 rounded-lg border border-[#E2E8F0] flex items-center justify-center text-primary hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                                        >
                                            <Plus size={14} />
                                        </button>
                                    </div>
                                </div>

                                {/* Infant */}
                                <div className="flex items-center justify-between">
                                    <div>
                                        <p className="text-sm font-bold text-primary">
                                            Infant
                                        </p>
                                        <p className="text-[11px] text-quaternary">
                                            Under 2 years (max 1 per adult)
                                        </p>
                                    </div>
                                    <div className="gap-2.5 flex items-center">
                                        <button
                                            type="button"
                                            disabled={pax.inf <= 0}
                                            onClick={() => updatePax('inf', -1)}
                                            className="w-8 h-8 rounded-lg border border-[#E2E8F0] flex items-center justify-center text-primary hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                                        >
                                            <Minus size={14} />
                                        </button>
                                        <span className="w-5 text-sm font-bold text-primary text-center">
                                            {pax.inf}
                                        </span>
                                        <button
                                            type="button"
                                            disabled={pax.inf >= pax.adt}
                                            onClick={() => updatePax('inf', 1)}
                                            className="w-8 h-8 rounded-lg border border-[#E2E8F0] flex items-center justify-center text-primary hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                                        >
                                            <Plus size={14} />
                                        </button>
                                    </div>
                                </div>
                            </div>

                            <div className="mt-4 pt-3 border-t border-[#F1F5F9] flex justify-end">
                                <button
                                    type="button"
                                    onClick={() => close()}
                                    className="px-4 py-1.5 text-xs font-bold text-white bg-primary hover:bg-primary-bright rounded-lg transition-colors"
                                >
                                    Done
                                </button>
                            </div>
                        </Popover.Panel>
                    </Transition>
                </>
            )}
        </Popover>
    );
}
