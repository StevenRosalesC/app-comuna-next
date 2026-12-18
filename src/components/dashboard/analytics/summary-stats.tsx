'use client';

interface SummaryStatsProps {
  summary: {
    totalPersons: number;
    totalMembers: number;
    totalWithDisability: number;
    totalWithPendingFees: number;
    averageAge: number;
    membershipRate: string;
    disabilityRate: string;
  };
}

export const SummaryStats = ({ summary }: SummaryStatsProps) => {
  const stats = [
    {
      title: 'Total personas',
      value: summary.totalPersons.toLocaleString()
    },
    {
      title: 'Comuneros activos',
      value: summary.totalMembers.toLocaleString()
    },
    {
      title: 'Con discapacidad',
      value: summary.totalWithDisability.toLocaleString()
    },
    {
      title: 'Cuotas pendientes',
      value: summary.totalWithPendingFees.toLocaleString()
    },
    {
      title: 'Edad promedio',
      value: `${summary.averageAge} años`
    },
    {
      title: 'Tasa comuneros',
      value: summary.membershipRate
    }
  ];

  return (
    <div className='grid grid-cols-3 lg:grid-cols-6 gap-px bg-border rounded-xl border overflow-hidden'>
      {stats.map((stat, index) => (
        <div
          key={index}
          className='bg-card p-2.5 sm:p-4 space-y-0.5 sm:space-y-1 min-w-0'
        >
          <span className='text-[11px] sm:text-xs font-medium text-muted-foreground block truncate'>
            {stat.title}
          </span>
          <p className='text-base sm:text-xl font-bold tracking-tight tabular-nums text-foreground truncate'>
            {stat.value}
          </p>
        </div>
      ))}
    </div>
  );
}; 