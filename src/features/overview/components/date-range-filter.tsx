'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { CalendarIcon, RefreshCw, X } from 'lucide-react';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { cn } from '@/lib/utils';
import { DateRange } from 'react-day-picker';
import { useQueryClient } from '@tanstack/react-query';

interface DateRangeFilterProps {
  onDateRangeChange: (dateRange: string | undefined) => void;
  className?: string;
}

export function DateRangeFilter({ onDateRangeChange, className }: DateRangeFilterProps) {
  const [date, setDate] = useState<DateRange | undefined>({
    from: undefined,
    to: undefined
  });
  const [isOpen, setIsOpen] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [quickDays, setQuickDays] = useState<number | null>(null);
  const queryClient = useQueryClient();

  // Set default date range to current year
  useEffect(() => {
    const now = new Date();
    const startOfYear = new Date(now.getFullYear(), 0, 1);
    const endOfYear = new Date(now.getFullYear(), 11, 31);

    setDate({
      from: startOfYear,
      to: endOfYear
    });
    setQuickDays(null);

    const dateRange = `${format(startOfYear, 'yyyy-MM-dd')},${format(endOfYear, 'yyyy-MM-dd')}`;
    onDateRangeChange(dateRange);
  }, [onDateRangeChange]);

  const handleDateChange = (newDate: DateRange | undefined) => {
    setDate(newDate);
    setQuickDays(null);

    if (newDate?.from && newDate?.to) {
      const dateRange = `${format(newDate.from, 'yyyy-MM-dd')},${format(newDate.to, 'yyyy-MM-dd')}`;
      onDateRangeChange(dateRange);
      setIsOpen(false);
    } else {
      onDateRangeChange(undefined);
    }
  };

  const handleQuickFilter = (days: number) => {
    const now = new Date();
    const from = new Date(now);
    from.setDate(now.getDate() - days);

    setDate({
      from,
      to: now
    });
    setQuickDays(days);
    setIsOpen(false);

    const dateRange = `${format(from, 'yyyy-MM-dd')},${format(now, 'yyyy-MM-dd')}`;
    onDateRangeChange(dateRange);
  };

  const clearFilter = () => {
    setDate(undefined);
    setQuickDays(null);
    onDateRangeChange(undefined);
  };

  const handleRefresh = async () => {
    setIsRefreshing(true);
    try {
      await queryClient.invalidateQueries({
        predicate: (query) => {
          const key = query.queryKey?.[0];
          return typeof key === 'string' && key.startsWith('dashboard-');
        }
      });
    } finally {
      setIsRefreshing(false);
    }
  };

  return (
    <div className={cn('flex flex-wrap items-center gap-2', className)}>
      {/* Quick range pills */}
      <div className='inline-flex items-center rounded-lg border bg-muted/40 p-0.5'>
        {[7, 30, 90].map((days) => (
          <Button
            key={days}
            type='button'
            variant={quickDays === days ? 'secondary' : 'ghost'}
            size='sm'
            onClick={() => handleQuickFilter(days)}
            className={cn(
              'h-7 px-2.5 text-xs tabular-nums',
              quickDays === days && 'bg-background shadow-xs font-medium'
            )}
          >
            {days}d
          </Button>
        ))}
      </div>

      {/* Date Range Popover */}
      <Popover open={isOpen} onOpenChange={setIsOpen}>
        <PopoverTrigger asChild>
          <Button
            variant='outline'
            size='sm'
            className={cn(
              'h-8 justify-start text-left font-normal text-xs flex-1 sm:flex-none sm:min-w-[210px]',
              !date?.from && 'text-muted-foreground'
            )}
          >
            <CalendarIcon className='mr-2 h-3.5 w-3.5 shrink-0' />
            {date?.from ? (
              date.to ? (
                <span className='truncate tabular-nums'>
                  {format(date.from, 'dd MMM, y', { locale: es })} -{' '}
                  {format(date.to, 'dd MMM, y', { locale: es })}
                </span>
              ) : (
                <span className='truncate tabular-nums'>
                  {format(date.from, 'dd MMM, y', { locale: es })}
                </span>
              )
            ) : (
              <span>Todo el historial</span>
            )}
          </Button>
        </PopoverTrigger>
        <PopoverContent className='w-auto p-0' align='end'>
          <Calendar
            mode='range'
            defaultMonth={date?.from}
            selected={date}
            onSelect={handleDateChange}
            numberOfMonths={1}
          />
        </PopoverContent>
      </Popover>

      {date?.from && (
        <Button
          type='button'
          variant='ghost'
          size='icon'
          onClick={clearFilter}
          title='Limpiar filtro de fechas'
          className='h-8 w-8 text-muted-foreground shrink-0'
        >
          <X className='h-3.5 w-3.5' />
        </Button>
      )}

      <Button
        type='button'
        onClick={handleRefresh}
        disabled={isRefreshing}
        variant='outline'
        size='icon'
        title='Actualizar métricas'
        className='h-8 w-8 shrink-0'
      >
        <RefreshCw className={`h-3.5 w-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
      </Button>
    </div>
  );
} 
