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
    <div className='grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 divide-y lg:divide-y-0 lg:divide-x rounded-xl border bg-card overflow-hidden'>
      {stats.map((stat, index) => (
        <div
          key={index}
          className={`p-4 space-y-1 ${index % 2 === 1 ? 'border-l sm:border-l-0' : ''} ${
            index % 3 !== 0 ? 'sm:border-l lg:border-l-0' : ''
          }`}
        >
          <span className='text-xs font-medium text-muted-foreground block truncate'>
            {stat.title}
          </span>
          <p className='text-lg sm:text-xl font-bold tracking-tight tabular-nums text-foreground'>
            {stat.value}
          </p>
        </div>
      ))}
    </div>
  );
}; 