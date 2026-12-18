import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow
} from '@/components/ui/table';
import {
  flexRender,
  OnChangeFn,
  Row,
  RowSelectionState,
  SortingState
} from '@tanstack/react-table';
import { PersonsTableSkeleton } from './persons-table-skeleton';
import { Person } from '@/interfaces/persons';
import { PersonEditDialog } from './person-edit-dialog';
import { useState, useMemo } from 'react';
import { usePersonsTable } from './hooks/use-persons-table';
import { ApproveRequirementsDialog } from './approve-requirements-dialog';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger
} from '@/components/ui/collapsible';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu';
import { ChevronDown, LayoutList, MoreVertical, Pencil } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useNeighborhoodsStore } from '@/hooks/store/useNeighborhoodsStore';
import { usePermission } from '@/hooks/usePermission';
import { ValidActions, ValidModules } from '@/constants/permissions';
import { isAdult } from '@/utils/persons';

interface PersonsTableProps {
  data: Person[];
  isLoading: boolean;
  pageSize: number;
  sorting: SortingState;
  onSortingChange: (sorting: SortingState) => void;
  rowSelection: RowSelectionState;
  onRowSelectionChange: OnChangeFn<RowSelectionState>;
  updatePerson: (person: Person) => void;
}

interface PersonMobileCardProps {
  row: Row<Person>;
  neighborhoodName: string;
  canEdit: boolean;
  canApprove: boolean;
  onEdit: (person: Person) => void;
  onViewRequirements: (person: Person) => void;
}

function PersonMobileCard({
  row,
  neighborhoodName,
  canEdit,
  canApprove,
  onEdit,
  onViewRequirements
}: PersonMobileCardProps) {
  const [isOpen, setIsOpen] = useState(false);
  const person = row.original;

  const formattedBirthDate = person.birthDate
    ? new Date(person.birthDate).toLocaleDateString('es-ES')
    : '-';

  const isApproveDisabled =
    !person.status ||
    !isAdult(new Date(person.birthDate)) ||
    (person?.memberCount ?? 0) > 0;

  return (
    <Collapsible
      open={isOpen}
      onOpenChange={setIsOpen}
      className={cn(
        'rounded-xl border bg-card p-3.5 shadow-sm transition-colors',
        row.getIsSelected() && 'border-primary/50 bg-primary/5'
      )}
    >
      {/* Essential info + 3-dot actions menu */}
      <div className='flex items-start justify-between gap-2'>
        <div className='flex min-w-0 items-start gap-2.5'>
          <Checkbox
            checked={row.getIsSelected()}
            onCheckedChange={(value) => row.toggleSelected(!!value)}
            aria-label='Seleccionar fila'
            className='mt-0.5 shrink-0'
          />
          <div className='min-w-0'>
            <p className='truncate text-sm font-semibold leading-tight'>
              {person.lastName || '-'}
            </p>
            <p className='mt-0.5 truncate text-xs text-muted-foreground'>
              {person.firstName || '-'}
            </p>
          </div>
        </div>

        <div className='flex shrink-0 items-center gap-1'>
          <Badge variant={person.status ? 'default' : 'destructive'}>
            {person.status ? 'Activo' : 'Inactivo'}
          </Badge>

          {(canEdit || canApprove) && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  type='button'
                  variant='ghost'
                  size='icon'
                  className='h-8 w-8'
                  aria-label='Acciones de la persona'
                >
                  <MoreVertical className='h-4 w-4' />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent
                align='end'
                className='w-44 duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:animate-none'
              >
                {canEdit && (
                  <DropdownMenuItem onClick={() => onEdit(person)}>
                    <Pencil className='mr-2 h-4 w-4' />
                    Editar
                  </DropdownMenuItem>
                )}
                {canApprove && (
                  <DropdownMenuItem
                    disabled={isApproveDisabled}
                    onClick={() => onViewRequirements(person)}
                  >
                    <LayoutList className='mr-2 h-4 w-4' />
                    Ver requisitos
                  </DropdownMenuItem>
                )}
              </DropdownMenuContent>
            </DropdownMenu>
          )}
        </div>
      </div>

      {/* Collapsible trigger for additional person info */}
      <div className='mt-3 border-t pt-2'>
        <CollapsibleTrigger asChild>
          <button
            type='button'
            className='flex w-full items-center justify-between text-xs font-medium text-muted-foreground transition-colors hover:text-foreground'
          >
            <span>{isOpen ? 'Ocultar información' : 'Más información'}</span>
            <ChevronDown
              className={cn(
                'h-4 w-4 transition-transform duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none',
                isOpen && 'rotate-180'
              )}
            />
          </button>
        </CollapsibleTrigger>

        <CollapsibleContent>
          <div className='mt-2.5 grid grid-cols-2 gap-x-3 gap-y-2 rounded-lg bg-muted/40 p-2.5 text-xs'>
            <div>
              <span className='block text-[11px] text-muted-foreground'>
                Cédula
              </span>
              <span className='font-medium tabular-nums'>
                {person.identification || '-'}
              </span>
            </div>
            <div>
              <span className='block text-[11px] text-muted-foreground'>
                Nacimiento
              </span>
              <span className='font-medium tabular-nums'>
                {formattedBirthDate}
              </span>
            </div>
            <div>
              <span className='block text-[11px] text-muted-foreground'>
                Barrio
              </span>
              <span className='block truncate font-medium'>
                {neighborhoodName}
              </span>
            </div>
            <div>
              <span className='block text-[11px] text-muted-foreground'>
                Teléfono
              </span>
              <span className='font-medium tabular-nums'>
                {person.phoneNumber || '-'}
              </span>
            </div>
            {person.email && (
              <div className='col-span-2 min-w-0'>
                <span className='block text-[11px] text-muted-foreground'>
                  Email
                </span>
                <span className='block truncate font-medium'>
                  {person.email}
                </span>
              </div>
            )}
          </div>
        </CollapsibleContent>
      </div>
    </Collapsible>
  );
}

export function PersonsTable({
  data,
  isLoading,
  pageSize,
  sorting,
  onSortingChange,
  rowSelection,
  onRowSelectionChange,
  updatePerson
}: PersonsTableProps) {
  const [selectedPersonId, setSelectedPersonId] = useState<string | null>(null);
  const [fallbackPerson, setFallbackPerson] = useState<Person | null>(null);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [approveRequirementsDialogOpen, setApproveRequirementsDialogOpen] =
    useState(false);

  const neighborhoods = useNeighborhoodsStore((state) => state.neighborhoods);
  const canEdit = usePermission(ValidModules.PERSONS, [ValidActions.UPDATE]);
  const canApprove = usePermission(ValidModules.PERSONS, [
    ValidActions.APPROVE_REQUIREMENTS
  ]);

  const selectedPerson = useMemo(() => {
    if (!selectedPersonId) return null;
    return data.find((p) => p.personId === selectedPersonId) || fallbackPerson;
  }, [data, selectedPersonId, fallbackPerson]);

  const handleOpenEdit = (person: Person) => {
    setSelectedPersonId(person.personId);
    setFallbackPerson(person);
    setEditDialogOpen(true);
  };

  const handleOpenRequirements = (person: Person) => {
    setSelectedPersonId(person.personId);
    setFallbackPerson(person);
    setApproveRequirementsDialogOpen(true);
  };

  const { table, columns } = usePersonsTable({
    data,
    sorting,
    onSortingChange,
    rowSelection,
    onRowSelectionChange,
    onEdit: handleOpenEdit,
    onViewRequirements: handleOpenRequirements
  });

  const rows = table.getRowModel().rows;

  return (
    <>
      {/* Mobile card list (avoids horizontal scrolling on small screens) */}
      <div className='space-y-2.5 md:hidden'>
        {!isLoading && rows?.length > 0 && (
          <div className='flex items-center justify-between px-1 text-xs text-muted-foreground'>
            <label className='flex cursor-pointer items-center gap-2 font-medium'>
              <Checkbox
                checked={
                  table.getIsAllPageRowsSelected() ||
                  (table.getIsSomePageRowsSelected() && 'indeterminate')
                }
                onCheckedChange={(value) =>
                  table.toggleAllPageRowsSelected(!!value)
                }
                aria-label='Seleccionar todas las personas de esta página'
              />
              <span>Seleccionar página</span>
            </label>
            <span className='tabular-nums'>
              {table.getFilteredSelectedRowModel().rows.length} / {rows.length}
            </span>
          </div>
        )}

        {isLoading ? (
          <div className='space-y-2.5'>
            {[1, 2, 3, 4, 5].map((item) => (
              <div
                key={item}
                className='space-y-3 rounded-xl border bg-card p-3.5 shadow-sm'
              >
                <div className='flex items-start justify-between gap-2'>
                  <div className='flex items-start gap-2.5'>
                    <Skeleton className='mt-0.5 h-4 w-4 rounded' />
                    <div className='space-y-1.5'>
                      <Skeleton className='h-4 w-36' />
                      <Skeleton className='h-3 w-28' />
                    </div>
                  </div>
                  <div className='flex items-center gap-1.5'>
                    <Skeleton className='h-5 w-16 rounded-full' />
                    <Skeleton className='h-8 w-8 rounded-md' />
                  </div>
                </div>
                <div className='border-t pt-2'>
                  <Skeleton className='h-4 w-28' />
                </div>
              </div>
            ))}
          </div>
        ) : rows?.length ? (
          rows.map((row) => {
            const neighborhood = neighborhoods?.find(
              (n) =>
                Boolean(row.original.neighborhoodId) &&
                n.neighborhoodId === row.original.neighborhoodId
            );

            return (
              <PersonMobileCard
                key={row.id}
                row={row}
                neighborhoodName={neighborhood?.neighborhoodName ?? '-'}
                canEdit={canEdit}
                canApprove={canApprove}
                onEdit={handleOpenEdit}
                onViewRequirements={handleOpenRequirements}
              />
            );
          })
        ) : (
          <div className='rounded-xl border bg-card px-4 py-10 text-center text-sm text-muted-foreground'>
            No hay resultados
          </div>
        )}
      </div>

      {/* Desktop table */}
      <div className='hidden w-full overflow-x-auto rounded-md border md:block'>
        <Table className='min-w-[640px] text-xs sm:text-sm'>
          <TableHeader>
            {table.getHeaderGroups().map((headerGroup) => (
              <TableRow key={headerGroup.id}>
                {headerGroup.headers.map((header) => (
                  <TableHead key={header.id}>
                    {header.isPlaceholder
                      ? null
                      : flexRender(
                          header.column.columnDef.header,
                          header.getContext()
                        )}
                  </TableHead>
                ))}
              </TableRow>
            ))}
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <PersonsTableSkeleton columns={columns.length} rows={pageSize} />
            ) : rows?.length ? (
              rows.map((row) => (
                <TableRow
                  key={row.id}
                  data-state={row.getIsSelected() && 'selected'}
                  className='hover:bg-muted/50'
                >
                  {row.getVisibleCells().map((cell) => (
                    <TableCell key={cell.id}>
                      {flexRender(
                        cell.column.columnDef.cell,
                        cell.getContext()
                      )}
                    </TableCell>
                  ))}
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell
                  colSpan={columns.length}
                  className='h-24 text-center'
                >
                  No hay resultados
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
      {selectedPerson && (
        <PersonEditDialog
          person={selectedPerson}
          open={editDialogOpen}
          onOpenChange={setEditDialogOpen}
          onSave={(person) => updatePerson(person)}
        />
      )}
      {selectedPerson && (
        <ApproveRequirementsDialog
          person={selectedPerson}
          open={approveRequirementsDialogOpen}
          onOpenChange={setApproveRequirementsDialogOpen}
        />
      )}
    </>
  );
}
