import { Popover, Transition } from '@headlessui/react';
import { Calendar, ChevronLeft, ChevronRight } from 'lucide-react';
import { Fragment, useState } from 'react';

function generateCalendarDays(year: number, month: number) {
    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const days = [];
    
    const daysInPrevMonth = new Date(year, month, 0).getDate();
    for (let i = firstDay - 1; i >= 0; i--) {
        days.push({
            date: new Date(year, month - 1, daysInPrevMonth - i),
            isCurrentMonth: false
        });
    }
    
    for (let i = 1; i <= daysInMonth; i++) {
        days.push({
            date: new Date(year, month, i),
            isCurrentMonth: true
        });
    }
    
    const remainingDays = 42 - days.length;
    for (let i = 1; i <= remainingDays; i++) {
        days.push({
            date: new Date(year, month + 1, i),
            isCurrentMonth: false
        });
    }
    
    return days;
}

const MONTH_NAMES = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const DAY_NAMES = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];

function isSameDay(d1: Date | null, d2: Date | null) {
    if (!d1 || !d2) return false;
    return d1.getFullYear() === d2.getFullYear() && 
           d1.getMonth() === d2.getMonth() && 
           d1.getDate() === d2.getDate();
}

interface Props {
    checkIn: Date | null;
    checkOut: Date | null;
    setCheckIn: (val: Date | null) => void;
    setCheckOut: (val: Date | null) => void;
}

export default function DateRangePicker({ checkIn, checkOut, setCheckIn, setCheckOut }: Props) {
    const [hoverDate, setHoverDate] = useState<Date | null>(null);
    const [activeDateTab, setActiveDateTab] = useState<'checkIn' | 'checkOut'>('checkIn');
    
    const today = new Date();
    const startOfToday = new Date(today.getFullYear(), today.getMonth(), today.getDate());
    const [currentMonth, setCurrentMonth] = useState(new Date(today.getFullYear(), today.getMonth(), 1));

    const handleDateClick = (date: Date, close: () => void) => {
        if (activeDateTab === 'checkIn') {
            setCheckIn(date);
            if (checkOut && date > checkOut) {
                setCheckOut(null);
            }
            setActiveDateTab('checkOut');
        } else {
            if (!checkIn) {
                setCheckIn(date);
                setActiveDateTab('checkOut');
            } else if (date < checkIn) {
                setCheckIn(date);
                setCheckOut(null);
            } else {
                setCheckOut(date);
                close();
            }
        }
    };

    const nextMonth = () => setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 1));
    const prevMonth = () => setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() - 1, 1));

    const calendarDays = generateCalendarDays(currentMonth.getFullYear(), currentMonth.getMonth());

    const isDateInRange = (date: Date) => {
        if (checkIn && checkOut) {
            return date > checkIn && date < checkOut;
        }
        if (checkIn && !checkOut && hoverDate) {
            if (hoverDate > checkIn) {
                return date > checkIn && date <= hoverDate;
            }
        }
        if (!checkIn && checkOut && hoverDate) {
            if (hoverDate < checkOut) {
                return date >= hoverDate && date < checkOut;
            }
        }
        return false;
    };

    const formatDate = (date: Date | null) => {
        if (!date) return 'Select Date';
        return date.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
    };

    return (
        <Popover className="relative w-full">
            {({ open, close }) => (
                <>
                    <Popover.Button as="div" className="w-full focus:outline-none cursor-pointer">
                        <div className={`flex relative w-full border rounded-xl transition-colors bg-white ${
                            open ? "border-primary ring-1 ring-primary" : "border-[#E2E8F0] hover:border-gray-400"
                        }`}>

                            <div
                                onClick={() => setActiveDateTab('checkIn')}
                                className={`flex-1 px-4 py-2 flex flex-col border-r border-[#E2E8F0] transition-colors rounded-l-xl ${
                                    activeDateTab === 'checkIn' && open ? "bg-blue-50/50" : ""
                                }`}
                            >
                                <span className="text-[10px] font-bold uppercase tracking-wider text-quaternary">Check-in</span>
                                <div className="flex items-center gap-2 mt-0.5">
                                    <Calendar size={15} className={checkIn ? 'text-primary' : 'text-quaternary-bright'} />
                                    <span className={`text-sm truncate ${checkIn ? "font-bold text-primary" : "text-quaternary font-normal"}`}>
                                        {formatDate(checkIn)}
                                    </span>
                                </div>
                            </div>

                            <div
                                onClick={() => setActiveDateTab('checkOut')}
                                className={`flex-1 px-4 py-2 flex flex-col transition-colors rounded-r-xl ${
                                    activeDateTab === 'checkOut' && open ? "bg-blue-50/50" : ""
                                }`}
                            >
                                <span className="text-[10px] font-bold uppercase tracking-wider text-quaternary">Check-out</span>
                                <div className="flex items-center gap-2 mt-0.5">
                                    <Calendar size={15} className={checkOut ? 'text-primary' : 'text-quaternary-bright'} />
                                    <span className={`text-sm truncate ${checkOut ? "font-bold text-primary" : "text-quaternary font-normal"}`}>
                                        {formatDate(checkOut)}
                                    </span>
                                </div>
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

                            <div
                                className="grid grid-cols-7 gap-y-0.5 text-center"
                                onMouseLeave={() => setHoverDate(null)}
                            >
                                {calendarDays.map((item, idx) => {
                                    const isPast = item.date < startOfToday;
                                    const isSelected =
                                        isSameDay(item.date, checkIn) ||
                                        isSameDay(item.date, checkOut);
                                    const inRange = isDateInRange(item.date);
                                    const isToday = isSameDay(
                                        item.date,
                                        startOfToday,
                                    );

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
                                                handleDateClick(
                                                    item.date,
                                                    close,
                                                )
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
