import { Popover, Transition } from '@headlessui/react';
import { Calendar, ChevronLeft, ChevronRight } from 'lucide-react';
import { Fragment, useState } from 'react';

const MONTH_NAMES = [
    'January',
    'February',
    'March',
    'April',
    'May',
    'June',
    'July',
    'August',
    'September',
    'October',
    'November',
    'December',
];
const DAY_NAMES = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];

function generateCalendarDays(year: number, month: number) {
    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const days: { date: Date; isCurrentMonth: boolean }[] = [];

    const daysInPrevMonth = new Date(year, month, 0).getDate();
    for (let i = firstDay - 1; i >= 0; i--) {
        days.push({
            date: new Date(year, month - 1, daysInPrevMonth - i),
            isCurrentMonth: false,
        });
    }

    for (let i = 1; i <= daysInMonth; i++) {
        days.push({
            date: new Date(year, month, i),
            isCurrentMonth: true,
        });
    }

    const remainingDays = 42 - days.length;
    for (let i = 1; i <= remainingDays; i++) {
        days.push({
            date: new Date(year, month + 1, i),
            isCurrentMonth: false,
        });
    }

    return days;
}

function isSameDay(d1: Date | null, d2: Date | null): boolean {
    if (!d1 || !d2) return false;
    return (
        d1.getFullYear() === d2.getFullYear() &&
        d1.getMonth() === d2.getMonth() &&
        d1.getDate() === d2.getDate()
    );
}

function startOfDay(date: Date): Date {
    return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

function formatDisplayDate(date: Date | null): string {
    if (!date) return 'Select Date';
    return date.toLocaleDateString('en-GB', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
    });
}

interface SingleDateProps {
    mode: 'single';
    label?: string;
    date: Date | null;
    onChange: (date: Date | null) => void;
    minDate?: Date | null;
}

interface RangeDateProps {
    mode: 'range';
    departureDate: Date | null;
    returnDate: Date | null;
    onDepartureChange: (date: Date | null) => void;
    onReturnChange: (date: Date | null) => void;
    minDate?: Date | null;
}

type FlightDatePickerProps = SingleDateProps | RangeDateProps;

export default function FlightDatePicker(props: FlightDatePickerProps) {
    const today = startOfDay(new Date());
    const effectiveMinDate = props.minDate ? startOfDay(props.minDate) : today;

    const initialFocusDate =
        props.mode === 'single'
            ? props.date || effectiveMinDate
            : props.departureDate || effectiveMinDate;

    const [currentMonth, setCurrentMonth] = useState(
        new Date(
            initialFocusDate.getFullYear(),
            initialFocusDate.getMonth(),
            1,
        ),
    );
    const [activeTab, setActiveTab] = useState<'departure' | 'return'>(
        'departure',
    );
    const [hoverDate, setHoverDate] = useState<Date | null>(null);

    const nextMonth = () =>
        setCurrentMonth(
            new Date(
                currentMonth.getFullYear(),
                currentMonth.getMonth() + 1,
                1,
            ),
        );
    const prevMonth = () =>
        setCurrentMonth(
            new Date(
                currentMonth.getFullYear(),
                currentMonth.getMonth() - 1,
                1,
            ),
        );

    const calendarDays = generateCalendarDays(
        currentMonth.getFullYear(),
        currentMonth.getMonth(),
    );

    const handleDayClick = (date: Date, close: () => void) => {
        if (props.mode === 'single') {
            props.onChange(date);
            close();
            return;
        }

        if (activeTab === 'departure') {
            props.onDepartureChange(date);
            if (props.returnDate && date > props.returnDate) {
                props.onReturnChange(null);
            }
            setActiveTab('return');
        } else {
            if (!props.departureDate) {
                props.onDepartureChange(date);
                setActiveTab('return');
            } else if (date < props.departureDate) {
                props.onDepartureChange(date);
                props.onReturnChange(null);
            } else {
                props.onReturnChange(date);
                close();
            }
        }
    };

    const isDateInRange = (date: Date): boolean => {
        if (props.mode !== 'range') return false;
        const { departureDate, returnDate } = props;

        if (departureDate && returnDate) {
            return date > departureDate && date < returnDate;
        }
        if (departureDate && !returnDate && hoverDate && hoverDate > departureDate) {
            return date > departureDate && date <= hoverDate;
        }
        return false;
    };

    return (
        <Popover className="relative w-full">
            {({ open, close }) => (
                <>
                    <Popover.Button
                        as="div"
                        className="w-full cursor-pointer focus:outline-none"
                    >
                        {props.mode === 'single' ? (
                            <div
                                className={`rounded-xl px-4 py-2.5 bg-white relative flex w-full flex-col border text-left transition-colors ${
                                    open
                                        ? 'border-primary ring-primary ring-1'
                                        : 'hover:border-gray-400 border-[#E2E8F0]'
                                }`}
                            >
                                <span className="font-bold tracking-wider text-quaternary text-[10px] uppercase">
                                    {props.label || 'Departure Date'}
                                </span>
                                <div className="gap-2 mt-0.5 flex items-center">
                                    <Calendar
                                        size={16}
                                        className={
                                            props.date
                                                ? 'text-primary'
                                                : 'text-quaternary-bright'
                                        }
                                    />
                                    <span
                                        className={`text-sm truncate ${
                                            props.date
                                                ? 'font-bold text-primary'
                                                : 'font-normal text-quaternary'
                                        }`}
                                    >
                                        {formatDisplayDate(props.date)}
                                    </span>
                                </div>
                            </div>
                        ) : (
                            <div
                                className={`flex relative w-full border rounded-xl transition-colors bg-white ${
                                    open
                                        ? 'border-primary ring-1 ring-primary'
                                        : 'border-[#E2E8F0] hover:border-gray-400'
                                }`}
                            >
                                <div
                                    onClick={() => setActiveTab('departure')}
                                    className={`flex-1 px-4 py-2.5 flex flex-col border-r border-[#E2E8F0] transition-colors rounded-l-xl ${
                                        activeTab === 'departure' && open
                                            ? 'bg-blue-50/50'
                                            : ''
                                    }`}
                                >
                                    <span className="font-bold tracking-wider text-quaternary text-[10px] uppercase">
                                        Departure
                                    </span>
                                    <div className="gap-2 mt-0.5 flex items-center">
                                        <Calendar
                                            size={15}
                                            className={
                                                props.departureDate
                                                    ? 'text-primary'
                                                    : 'text-quaternary-bright'
                                            }
                                        />
                                        <span
                                            className={`text-sm truncate ${
                                                props.departureDate
                                                    ? 'font-bold text-primary'
                                                    : 'font-normal text-quaternary'
                                            }`}
                                        >
                                            {formatDisplayDate(
                                                props.departureDate,
                                            )}
                                        </span>
                                    </div>
                                </div>

                                <div
                                    onClick={() => setActiveTab('return')}
                                    className={`flex-1 px-4 py-2.5 flex flex-col transition-colors rounded-r-xl ${
                                        activeTab === 'return' && open
                                            ? 'bg-blue-50/50'
                                            : ''
                                    }`}
                                >
                                    <span className="font-bold tracking-wider text-quaternary text-[10px] uppercase">
                                        Return
                                    </span>
                                    <div className="gap-2 mt-0.5 flex items-center">
                                        <Calendar
                                            size={15}
                                            className={
                                                props.returnDate
                                                    ? 'text-primary'
                                                    : 'text-quaternary-bright'
                                            }
                                        />
                                        <span
                                            className={`text-sm truncate ${
                                                props.returnDate
                                                    ? 'font-bold text-primary'
                                                    : 'font-normal text-quaternary'
                                            }`}
                                        >
                                            {formatDisplayDate(
                                                props.returnDate,
                                            )}
                                        </span>
                                    </div>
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
                        <Popover.Panel className="mt-2 p-4 bg-white rounded-xl shadow-lg absolute right-0 sm:left-0 z-50 w-72 sm:w-80 border border-[#E2E8F0]">
                            <div className="mb-3 flex items-center justify-between">
                                <button
                                    type="button"
                                    onClick={prevMonth}
                                    className="p-1.5 rounded-lg hover:bg-slate-100 text-primary transition-colors"
                                >
                                    <ChevronLeft size={16} />
                                </button>
                                <span className="text-sm font-bold text-primary">
                                    {MONTH_NAMES[currentMonth.getMonth()]}{' '}
                                    {currentMonth.getFullYear()}
                                </span>
                                <button
                                    type="button"
                                    onClick={nextMonth}
                                    className="p-1.5 rounded-lg hover:bg-slate-100 text-primary transition-colors"
                                >
                                    <ChevronRight size={16} />
                                </button>
                            </div>

                            <div className="mb-1 grid grid-cols-7 text-center">
                                {DAY_NAMES.map((day) => (
                                    <span
                                        key={day}
                                        className="py-1 text-[11px] font-bold text-quaternary"
                                    >
                                        {day}
                                    </span>
                                ))}
                            </div>

                            <div className="grid grid-cols-7 gap-y-0.5 text-center">
                                {calendarDays.map((item, idx) => {
                                    const isPast = item.date < effectiveMinDate;
                                    const isSelected =
                                        props.mode === 'single'
                                            ? isSameDay(item.date, props.date)
                                            : isSameDay(
                                                  item.date,
                                                  props.departureDate,
                                              ) ||
                                              isSameDay(
                                                  item.date,
                                                  props.returnDate,
                                              );
                                    const inRange = isDateInRange(item.date);
                                    const isToday = isSameDay(item.date, today);

                                    return (
                                        <button
                                            key={idx}
                                            type="button"
                                            disabled={isPast}
                                            onMouseEnter={() =>
                                                setHoverDate(item.date)
                                            }
                                            onMouseLeave={() =>
                                                setHoverDate(null)
                                            }
                                            onClick={() =>
                                                handleDayClick(item.date, close)
                                            }
                                            className={`h-8 w-full text-xs font-medium rounded-lg transition-colors relative ${
                                                isPast
                                                    ? 'text-gray-300 cursor-not-allowed'
                                                    : isSelected
                                                      ? 'bg-primary text-white font-bold shadow-sm'
                                                      : inRange
                                                        ? 'bg-primary/10 text-primary font-semibold rounded-none'
                                                        : item.isCurrentMonth
                                                          ? 'text-primary hover:bg-slate-100'
                                                          : 'text-gray-400 hover:bg-slate-50'
                                            } ${
                                                isToday && !isSelected
                                                    ? 'ring-1 ring-primary/40 font-bold'
                                                    : ''
                                            }`}
                                        >
                                            {item.date.getDate()}
                                        </button>
                                    );
                                })}
                            </div>
                        </Popover.Panel>
                    </Transition>
                </>
            )}
        </Popover>
    );
}
