'use client';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { dashboardService, type MemberOverdueFee } from '@/services/dashboard';
import { Calendar, User, AlertTriangle, DollarSign, BadgeAlert } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { useQuery } from '@tanstack/react-query';
import { addMonths, differenceInDays, differenceInMonths, startOfDay } from 'date-fns';
import Link from 'next/link';

interface MembersOverdueFeesProps {
  limit?: number;
  dateRange?: string;
}

export function MembersOverdueFees({ limit = 5, dateRange }: MembersOverdueFeesProps) {
  const { data: members, isLoading, isError } = useQuery<MemberOverdueFee[]>({
    queryKey: ['dashboard-members-overdue-fees', limit, dateRange],
    queryFn: () => dashboardService.getMembersOverdueFees({ limit, dateRange })
  });

  if (isLoading) {
    return (
      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
          <CardTitle>Miembros con cuotas atrasadas</CardTitle>
          <Button asChild variant="ghost" size="sm">
            <Link href="/dashboard/annual-fee">Ver cuotas</Link>
          </Button>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="flex items-center space-x-4">
                <div className="h-10 w-10 bg-muted animate-pulse rounded-full" />
                <div className="flex-1 space-y-2">
                  <div className="h-4 w-3/4 bg-muted animate-pulse rounded" />
                  <div className="h-3 w-1/2 bg-muted animate-pulse rounded" />
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }

  if (isError || !Array.isArray(members) || members.length === 0) {
    return (
      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
          <CardTitle>Miembros con cuotas atrasadas</CardTitle>
          <Button asChild variant="ghost" size="sm">
            <Link href="/dashboard/annual-fee">Ver cuotas</Link>
          </Button>
        </CardHeader>
        <CardContent className="py-10">
          <div className="flex flex-col items-center gap-2 text-center">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-muted">
              <BadgeAlert className="h-5 w-5 text-muted-foreground" />
            </div>
            <p className="text-sm font-medium">Sin cuotas atrasadas</p>
            <p className="text-xs text-muted-foreground">
              Las cuotas pendientes y vencidas se mostrarán aquí.
            </p>
            <div className="mt-2 flex flex-wrap items-center justify-center gap-2">
              <Button asChild size="sm">
                <Link href="/dashboard/annual-fee">Ir a cuotas</Link>
              </Button>
              <Button asChild variant="outline" size="sm">
                <Link href="/dashboard/members">Ver comuneros</Link>
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('es-ES', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      timeZone: 'UTC'
    });
  };

  const formatAmount = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD'
    }).format(amount);
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'PENDING':
        return <Badge variant="secondary" className="bg-yellow-100 text-yellow-800">Pendiente</Badge>;
      case 'PAID':
        return <Badge variant="secondary" className="bg-green-100 text-green-800">Pagado</Badge>;
      case 'OVERDUE':
        return <Badge variant="secondary" className="bg-red-100 text-red-800">Atrasado</Badge>;
      default:
        return <Badge variant="secondary">{status}</Badge>;
    }
  };

  const formatOverdueDuration = (dueDateString: string): string | null => {
    const dueStart = startOfDay(new Date(dueDateString));
    const todayStart = startOfDay(new Date());
    const totalDays = differenceInDays(todayStart, dueStart);
    if (totalDays <= 0) return null;

    const totalMonths = differenceInMonths(todayStart, dueStart);
    if (totalMonths >= 12) {
      const years = Math.floor(totalMonths / 12);
      const remMonths = totalMonths % 12;
      const yearLabel = `${years} ${years === 1 ? 'año' : 'años'}`;
      if (remMonths > 0) {
        return `${yearLabel} y ${remMonths} ${remMonths === 1 ? 'mes' : 'meses'} de atraso`;
      }
      return `${yearLabel} de atraso`;
    }

    if (totalMonths >= 1) {
      const afterMonths = addMonths(dueStart, totalMonths);
      const remDays = Math.max(0, differenceInDays(todayStart, afterMonths));
      const remWeeks = Math.floor(remDays / 7);
      const leftoverDays = remDays % 7;
      const monthLabel = `${totalMonths} ${totalMonths === 1 ? 'mes' : 'meses'}`;
      if (remWeeks > 0) {
        return `${monthLabel} y ${remWeeks} ${remWeeks === 1 ? 'semana' : 'semanas'} de atraso`;
      }
      if (leftoverDays > 0) {
        return `${monthLabel} y ${leftoverDays} ${leftoverDays === 1 ? 'día' : 'días'} de atraso`;
      }
      return `${monthLabel} de atraso`;
    }

    if (totalDays >= 7) {
      const weeks = Math.floor(totalDays / 7);
      const remDays = totalDays % 7;
      const weekLabel = `${weeks} ${weeks === 1 ? 'semana' : 'semanas'}`;
      if (remDays > 0) {
        return `${weekLabel} y ${remDays} ${remDays === 1 ? 'día' : 'días'} de atraso`;
      }
      return `${weekLabel} de atraso`;
    }

    return `${totalDays} ${totalDays === 1 ? 'día' : 'días'} de atraso`;
  };

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
        <CardTitle>Miembros con cuotas atrasadas</CardTitle>
        <Button asChild variant="ghost" size="sm">
          <Link href="/dashboard/annual-fee">Ver cuotas</Link>
        </Button>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {members.map((member, index) => {
            const overdueLabel = formatOverdueDuration(member.dueDate);
            return (
              <div
                key={index}
                className="flex items-start space-x-4 rounded-lg border p-3 transition-colors hover:bg-muted/40"
              >
                <div className="h-10 w-10 bg-red-100 rounded-full flex items-center justify-center flex-shrink-0">
                  <User className="h-5 w-5 text-red-600" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between mb-1">
                    <h4 className="text-sm font-medium truncate">
                      {member.name}
                    </h4>
                    {getStatusBadge(member.status)}
                  </div>
                  <div className="flex items-center space-x-4 mb-2">
                    <div className="flex items-center space-x-2">
                      <DollarSign className="h-3 w-3 text-muted-foreground" />
                      <span className="text-sm font-semibold text-red-600">
                        {formatAmount(member.amountDue)}
                      </span>
                    </div>
                    {overdueLabel && (
                      <div className="flex items-center space-x-2">
                        <AlertTriangle className="h-3 w-3 text-orange-500" />
                        <span className="text-xs text-orange-600">
                          {overdueLabel}
                        </span>
                      </div>
                    )}
                  </div>
                  <div className="flex items-center space-x-2">
                    <Calendar className="h-3 w-3 text-muted-foreground" />
                    <span className="text-xs text-muted-foreground">
                      Vence: {formatDate(member.dueDate)}
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
} 
