'use client';

import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu';
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger
} from '@/components/ui/collapsible';
import { ChevronUp, ChevronDown, Eye, MoreVertical, Search } from 'lucide-react';
import { DataTableSkeleton } from './data-table-skeleton';

interface DataTableProps {
  data: any[];
  loading: boolean;
  error: string | null;
  onSort: (field: string) => void;
  onSearch: (search: string) => void;
  onViewDetails: (personId: string) => void;
  onExport?: () => void;
  currentSort: {
    field: string;
    order: 'asc' | 'desc';
  };
  searchTerm: string;
  analyticsFilters?: any; // Advanced filters object
  viewMode?: 'initial' | 'filtered'; // View mode
}

export const DataTable = ({
  data,
  loading,
  error,
  onSort,
  onSearch,
  onViewDetails,
  onExport,
  currentSort,
  searchTerm,
  analyticsFilters,
  viewMode
}: DataTableProps) => {
  const [expandedCards, setExpandedCards] = useState<Record<string, boolean>>({});

  const toggleCard = (id: string) => {
    setExpandedCards((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const calculateAge = (birthDate: string) => {
    const today = new Date();
    const birth = new Date(birthDate);
    let age = today.getFullYear() - birth.getFullYear();
    const monthDiff = today.getMonth() - birth.getMonth();

    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birth.getDate())) {
      age--;
    }

    return age;
  };

  const getSortIcon = (field: string) => {
    if (currentSort.field !== field) return null;
    return currentSort.order === 'asc' ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />;
  };

  const getMembershipStatus = (person: any) => {
    if (person.members && person.members.length > 0) {
      const activeMember = person.members.find((member: any) => member.status);
      return activeMember ? (
        <Badge
          variant="outline"
          className="border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
        >
          Comunero Activo
        </Badge>
      ) : (
        <Badge variant="secondary">Comunero Inactivo</Badge>
      );
    }
    return <Badge variant="outline">No Comunero</Badge>;
  };

  const getDisabilityStatus = (person: any) => {
    if (person.hasDisability) {
      let color = 'border-blue-500/30 bg-blue-500/10 text-blue-700 dark:text-blue-400';
      if (person.disabilityPercentage >= 75) {
        color = 'border-rose-500/30 bg-rose-500/10 text-rose-700 dark:text-rose-400';
      } else if (person.disabilityPercentage >= 50) {
        color = 'border-orange-500/30 bg-orange-500/10 text-orange-700 dark:text-orange-400';
      } else if (person.disabilityPercentage >= 25) {
        color = 'border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-400';
      }

      return (
        <Badge variant="outline" className={`${color} tabular-nums`}>
          {person.disabilityPercentage}%
        </Badge>
      );
    }
    return <Badge variant="outline">Ninguno</Badge>;
  };

  const handleViewDetails = (person: any) => {
    if (person.members && person.members.length > 0) {
      window.open(`/dashboard/members/${person.members[0].memberId}`, '_blank');
    }
  };

  if (loading) {
    return <DataTableSkeleton />;
  }

  if (error) {
    return (
      <Card>
        <CardContent className="p-6">
          <div className="flex items-center justify-center h-32">
            <div className="text-center">
              <p className="text-red-600 mb-2">Error al cargar los datos</p>
              <p className="text-sm text-muted-foreground">{error}</p>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader className="px-4 sm:px-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <CardTitle className="text-base font-semibold">
            Resultados ({data.length} registros)
          </CardTitle>
          <div className="relative w-full sm:w-72">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Buscar por nombre, cédula o correo..."
              value={searchTerm}
              onChange={(e) => onSearch(e.target.value)}
              className="pl-9 w-full"
            />
          </div>
        </div>
      </CardHeader>
      <CardContent className="px-4 sm:px-6">
        {data.length === 0 && !loading ? (
          <div className="rounded-xl border border-dashed py-10 text-center">
            <p className="text-sm text-muted-foreground">No se encontraron datos</p>
          </div>
        ) : (
          <>
            {/* Mobile Card View */}
            <div className="space-y-3 md:hidden">
              {data.map((person) => {
                const hasMember = person.members && person.members.length > 0;
                const isExpanded = !!expandedCards[person.personId];
                return (
                  <Collapsible
                    key={person.personId}
                    open={isExpanded}
                    onOpenChange={() => toggleCard(person.personId)}
                    className="rounded-xl border bg-card p-4"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-semibold text-foreground truncate">
                          {person.lastName} {person.firstName}
                        </p>
                        <p className="mt-0.5 text-xs text-muted-foreground tabular-nums">
                          Cédula: {person.identification}
                        </p>
                        <div className="mt-2 flex flex-wrap items-center gap-1.5">
                          {getMembershipStatus(person)}
                          <Badge variant="outline" className="text-xs font-normal">
                            {person.neighborhood?.neighborhoodName || 'Sin barrio'}
                          </Badge>
                        </div>
                      </div>

                      {hasMember && (
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8 shrink-0 -mr-1.5 -mt-1"
                              aria-label="Acciones de persona"
                            >
                              <MoreVertical className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem onClick={() => handleViewDetails(person)}>
                              <Eye className="mr-2 h-4 w-4" />
                              Ver comunero
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      )}
                    </div>

                    <CollapsibleTrigger asChild>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="mt-3 w-full h-7 text-xs text-muted-foreground hover:text-foreground justify-between px-2 border-t pt-2 rounded-none"
                      >
                        <span>{isExpanded ? 'Ocultar información' : 'Más información'}</span>
                        <ChevronDown
                          className={`h-3.5 w-3.5 transition-transform duration-200 ${
                            isExpanded ? 'rotate-180' : ''
                          }`}
                        />
                      </Button>
                    </CollapsibleTrigger>

                    <CollapsibleContent className="space-y-2 pt-2.5 text-xs text-muted-foreground border-t mt-1">
                      <div className="flex items-center justify-between gap-2">
                        <span>Edad:</span>
                        <span className="font-medium text-foreground tabular-nums">
                          {calculateAge(person.birthDate)} años
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <span>Género:</span>
                        <span className="font-medium text-foreground">
                          {person.gender === 1 ? 'Masculino' : 'Femenino'}
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <span>Discapacidad:</span>
                        {getDisabilityStatus(person)}
                      </div>
                    </CollapsibleContent>
                  </Collapsible>
                );
              })}
            </div>

            {/* Desktop Table View */}
            <div className="hidden md:block overflow-x-auto rounded-xl border">
              <Table>
                <TableHeader>
                  <TableRow className="bg-muted/40">
                    <TableHead
                      className="cursor-pointer hover:bg-muted/50"
                      onClick={() => onSort('lastName')}
                    >
                      <div className="flex items-center gap-1">
                        Apellido
                        {getSortIcon('lastName')}
                      </div>
                    </TableHead>
                    <TableHead
                      className="cursor-pointer hover:bg-muted/50"
                      onClick={() => onSort('firstName')}
                    >
                      <div className="flex items-center gap-1">
                        Nombre
                        {getSortIcon('firstName')}
                      </div>
                    </TableHead>
                    <TableHead>Cédula</TableHead>
                    <TableHead>Edad</TableHead>
                    <TableHead>Género</TableHead>
                    <TableHead>Barrio</TableHead>
                    <TableHead>Membresía</TableHead>
                    <TableHead>Discapacidad</TableHead>
                    <TableHead className="text-right">Acciones</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {data.map((person) => (
                    <TableRow key={person.personId}>
                      <TableCell className="font-medium">{person.lastName}</TableCell>
                      <TableCell>{person.firstName}</TableCell>
                      <TableCell className="tabular-nums">{person.identification}</TableCell>
                      <TableCell className="tabular-nums">{calculateAge(person.birthDate)}</TableCell>
                      <TableCell>{person.gender === 1 ? 'Masculino' : 'Femenino'}</TableCell>
                      <TableCell>{person.neighborhood?.neighborhoodName || 'N/A'}</TableCell>
                      <TableCell>{getMembershipStatus(person)}</TableCell>
                      <TableCell>{getDisabilityStatus(person)}</TableCell>
                      <TableCell className="text-right">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleViewDetails(person)}
                          disabled={!person.members || person.members.length === 0}
                          title="Ver comunero"
                        >
                          <Eye className="h-4 w-4" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}; 