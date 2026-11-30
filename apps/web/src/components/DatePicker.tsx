import { CalendarDays, ChevronDown, ChevronLeft, ChevronRight, Info } from 'lucide-react';
import { useEffect, useId, useLayoutEffect, useRef, useState, type KeyboardEvent } from 'react';
import { createPortal, flushSync } from 'react-dom';
import clsx from 'clsx';

type DatePickerProps = {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  onBlur: () => void;
  invalid?: boolean;
  describedBy?: string;
};

const weekDays = ['一', '二', '三', '四', '五', '六', '日'];

function startOfToday() {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), now.getDate());
}

function dateKey(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

function parseDate(value: string) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return null;
  const date = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  return Number.isNaN(date.getTime()) ? null : date;
}

function addDays(date: Date, amount: number) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + amount);
}

function formatDate(date: Date) {
  return `${date.getFullYear()} 年 ${date.getMonth() + 1} 月 ${date.getDate()} 日`;
}

export default function DatePicker({ id, label, value, onChange, onBlur, invalid, describedBy }: DatePickerProps) {
  const today = startOfToday();
  const firstSelectableDate = addDays(today, 1);
  const selectedDate = parseDate(value);
  const [open, setOpen] = useState(false);
  const [viewDate, setViewDate] = useState(() => selectedDate && selectedDate > today ? selectedDate : today);
  const [position, setPosition] = useState({ left: 16, top: 16, width: 368, maxHeight: 432 });
  const rootRef = useRef<HTMLDivElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const calendarId = useId();
  const currentMonth = viewDate.getMonth() === today.getMonth() && viewDate.getFullYear() === today.getFullYear();
  const firstWeekday = (new Date(viewDate.getFullYear(), viewDate.getMonth(), 1).getDay() + 6) % 7;
  const daysInMonth = new Date(viewDate.getFullYear(), viewDate.getMonth() + 1, 0).getDate();
  const autoFocusDate = selectedDate && selectedDate > today
    ? selectedDate
    : currentMonth
      ? firstSelectableDate
      : new Date(viewDate.getFullYear(), viewDate.getMonth(), 1);
  const autoFocusOutsideView = autoFocusDate.getFullYear() !== viewDate.getFullYear() || autoFocusDate.getMonth() !== viewDate.getMonth();

  const close = () => {
    setOpen(false);
    onBlur();
  };

  const updatePosition = () => {
    const trigger = triggerRef.current;
    if (!trigger) return;
    const rect = trigger.getBoundingClientRect();
    const margin = 16;
    const gap = 12;
    const width = Math.min(368, window.innerWidth - margin * 2);
    const naturalHeight = dialogRef.current?.scrollHeight ?? 432;
    const spaceBelow = Math.max(0, window.innerHeight - rect.bottom - gap - margin);
    const spaceAbove = Math.max(0, rect.top - gap - margin);
    const openAbove = spaceBelow < naturalHeight && spaceAbove > spaceBelow;
    const viewportMaxHeight = Math.max(120, window.innerHeight - margin * 2);
    const maxHeight = Math.min(viewportMaxHeight, Math.max(120, openAbove ? spaceAbove : spaceBelow));
    const height = Math.min(naturalHeight, maxHeight);
    const preferredTop = openAbove ? rect.top - gap - height : rect.bottom + gap;
    const top = Math.min(Math.max(margin, preferredTop), window.innerHeight - margin - height);
    const left = Math.min(Math.max(margin, rect.left), window.innerWidth - width - margin);
    setPosition({ left, top, width, maxHeight });
  };

  useLayoutEffect(() => {
    if (!open) return;
    updatePosition();
    window.addEventListener('resize', updatePosition);
    window.addEventListener('scroll', updatePosition, true);
    return () => {
      window.removeEventListener('resize', updatePosition);
      window.removeEventListener('scroll', updatePosition, true);
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const handlePointerDown = (event: PointerEvent) => {
      const target = event.target as Node;
      if (!rootRef.current?.contains(target) && !dialogRef.current?.contains(target)) close();
    };
    const handleKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        close();
        triggerRef.current?.focus({ preventScroll: true });
      }
    };
    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  useLayoutEffect(() => {
    if (!open) return;
    dialogRef.current?.querySelector<HTMLButtonElement>('[data-autofocus="true"]')?.focus({ preventScroll: true });
  }, [open]);

  const toggleOpen = () => {
    if (open) {
      close();
      return;
    }
    setViewDate(selectedDate && selectedDate > today ? selectedDate : today);
    updatePosition();
    setOpen(true);
  };

  const selectDate = (date: Date) => {
    onChange(dateKey(date));
    close();
    triggerRef.current?.focus({ preventScroll: true });
  };

  const focusDate = (date: Date) => {
    const nextDate = date < firstSelectableDate ? firstSelectableDate : date;
    flushSync(() => setViewDate(nextDate));
    dialogRef.current?.querySelector<HTMLButtonElement>(`[data-date="${dateKey(nextDate)}"]`)?.focus({ preventScroll: true });
  };

  const handleDayKeyDown = (event: KeyboardEvent<HTMLButtonElement>, date: Date) => {
    const moves: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 };
    if (event.key in moves) {
      event.preventDefault();
      focusDate(addDays(date, moves[event.key]));
    }
    if (event.key === 'Home' || event.key === 'End') {
      event.preventDefault();
      const weekday = (date.getDay() + 6) % 7;
      focusDate(addDays(date, event.key === 'Home' ? -weekday : 6 - weekday));
    }
  };

  return <div ref={rootRef} className="relative w-full">
    <button
      ref={triggerRef}
      id={id}
      type="button"
      aria-label={label}
      aria-haspopup="dialog"
      aria-expanded={open}
      aria-controls={open ? calendarId : undefined}
      aria-invalid={invalid || undefined}
      aria-describedby={describedBy}
      onClick={toggleOpen}
      className={clsx(
        'group flex min-h-[4.25rem] w-full items-center gap-4 rounded-2xl border bg-[#07133d]/80 px-4 py-4 text-left shadow-[inset_0_1px_0_rgba(255,255,255,.04)] outline-none backdrop-blur-md transition sm:px-5',
        invalid
          ? 'border-rose-300/50 focus:border-rose-300 focus:ring-2 focus:ring-rose-300/10'
          : 'border-white/15 hover:border-white/30 focus:border-[#6FFF00]/60 focus:ring-2 focus:ring-[#6FFF00]/10',
      )}
    >
      <span className={clsx('grid size-11 shrink-0 place-items-center rounded-xl border transition', invalid ? 'border-rose-300/20 bg-rose-300/10 text-rose-200' : open ? 'border-[#6FFF00]/30 bg-[#6FFF00]/10 text-[#6FFF00]' : 'border-white/10 bg-white/[.045] text-slate-400 group-hover:text-white')}>
        <CalendarDays size={21} strokeWidth={1.7} />
      </span>
      <span className="min-w-0 flex-1">
        <span className={clsx('block truncate text-sm font-medium sm:text-base', selectedDate ? 'text-white' : 'text-white/35')}>
          {selectedDate ? formatDate(selectedDate) : '请选择决策节点'}
        </span>
        <span className="mt-1 block text-[11px] text-slate-500">仅可选择未来日期</span>
      </span>
      <ChevronDown size={18} className={clsx('shrink-0 text-slate-500 transition-transform', open && 'rotate-180 text-[#6FFF00]')} />
    </button>

    {open && createPortal(<div
      ref={dialogRef}
      id={calendarId}
      role="dialog"
      aria-label={`${label}日历`}
      style={{ position: 'fixed', left: position.left, top: position.top, width: position.width, maxHeight: position.maxHeight }}
      className="glass-modal fixed z-[70] overflow-y-auto rounded-3xl p-4 shadow-2xl sm:p-5"
    >
      <div className="mb-4 flex items-center justify-between gap-3">
        <button type="button" aria-label="上个月" disabled={currentMonth} onClick={() => setViewDate(new Date(viewDate.getFullYear(), viewDate.getMonth() - 1, 1))} className="grid size-9 place-items-center rounded-xl border border-white/10 bg-white/[.035] text-slate-300 transition hover:border-white/25 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6FFF00] disabled:cursor-not-allowed disabled:opacity-25">
          <ChevronLeft size={17} />
        </button>
        <p aria-live="polite" className="text-sm font-medium tracking-wide text-white">{viewDate.getFullYear()} 年 {viewDate.getMonth() + 1} 月</p>
        <button type="button" aria-label="下个月" data-autofocus={autoFocusOutsideView ? 'true' : undefined} onClick={() => setViewDate(new Date(viewDate.getFullYear(), viewDate.getMonth() + 1, 1))} className="grid size-9 place-items-center rounded-xl border border-white/10 bg-white/[.035] text-slate-300 transition hover:border-white/25 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6FFF00]">
          <ChevronRight size={17} />
        </button>
      </div>
      <div className="grid grid-cols-7 gap-1 text-center text-[11px] text-slate-500">
        {weekDays.map(day => <span key={day} className="grid h-8 place-items-center">{day}</span>)}
      </div>
      <div className="grid grid-cols-7 gap-1">
        {Array.from({ length: 42 }, (_, index) => {
          const day = index - firstWeekday + 1;
          const date = new Date(viewDate.getFullYear(), viewDate.getMonth(), day);
          if (day < 1 || day > daysInMonth) return <span key={index} className="h-10" />;
          const key = dateKey(date);
          const disabled = date <= today;
          const isSelected = !disabled && value === key;
          const isToday = key === dateKey(today);
          return <button
            key={index}
            type="button"
            data-date={key}
            data-autofocus={key === dateKey(autoFocusDate) ? 'true' : undefined}
            aria-label={`${formatDate(date)}${disabled ? '，不可选' : ''}`}
            aria-pressed={isSelected}
            aria-current={isToday ? 'date' : undefined}
            disabled={disabled}
            onClick={() => selectDate(date)}
            onKeyDown={event => handleDayKeyDown(event, date)}
            className={clsx(
              'relative grid h-10 place-items-center rounded-xl text-sm outline-none transition',
              disabled
                ? 'cursor-not-allowed bg-black/40 text-white/20'
                : isSelected
                  ? 'bg-[#6FFF00] font-semibold text-[#03102a] shadow-[0_6px_20px_rgba(111,255,0,.18)] focus-visible:ring-2 focus-visible:ring-[#6FFF00]/50'
                  : 'text-slate-300 hover:bg-white/[.08] hover:text-white focus-visible:ring-2 focus-visible:ring-[#6FFF00]/50',
            )}
          >
            {date.getDate()}
            {isToday && <span className="absolute bottom-1 size-1 rounded-full bg-white/25" />}
          </button>;
        })}
      </div>
      <div className="mt-4 flex items-center gap-2 border-t border-white/[.07] pt-3 text-[11px] text-slate-500">
        <Info size={13} className="shrink-0" />
        今天及之前的日期不可选，仅可选择未来日期
      </div>
    </div>, document.body)}
  </div>;
}
