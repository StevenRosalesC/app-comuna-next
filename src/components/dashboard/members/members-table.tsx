// Table component for comuneros (members)
// Comments in English as requested
'use client';

import { useState } from 'react';
import { flexRender, Row, Table } from '@tanstack/react-table';
import { ChevronDown, Eye, MoreVertical, Pencil, Trash2 } from 'lucide-react';
import { Member } from '@/interfaces/members';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger
} from '@/components/ui/collapsible';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu';
import { cn } from '@/lib/utils';

interface MembersTableProps {
  table: Table<Member>;
  columns: any[];
  isLoading: boolean;
  onView: (member: Member) => void;
  onEdit: (member: Member) => void;
  onDelete: (member: Member) => void;
  canEdit: boolean;
  canDelete: boolean;
}

interface MemberMobileCardProps {
  row: Row<Member>;
  onView: (member: Member) => void;
  onEdit: (member: Member) => void;
  onDelete: (member: Member) => void;
  canEdit: boolean;
  canDelete: boolean;
}

function MemberMobileCard({
  row,
  onView,
  onEdit,
  onDelete,
  canEdit,
  canDelete
}: MemberMobileCardProps) {
  const [isOpen, setIsOpen] = useState(false);

  const member = row.original;
  const lastName = (row.getValue('lastName') as string) || '-';
  const firstName = (row.getValue('firstName') as string) || '-';
  const houseNumber = (row.getValue('houseNumber') as string) || '-';
  const joinDate = row.getValue('joinDate') as string | undefined;
  const status = row.getValue('status') as 'active' | 'inactive';
  const formattedJoinDate = joinDate
    ? new Date(joinDate).toLocaleDateString('es-ES')
    : '-';

  const identification = member.person?.identification;
  const phoneNumber = member.person?.phoneNumber;
  const email = member.person?.email;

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
              {lastName}
            </p>
            <p className='mt-0.5 truncate text-xs text-muted-foreground'>
              {firstName}
            </p>
          </div>
        </div>

        <div className='flex shrink-0 items-center gap-1'>
          <Badge variant={status === 'active' ? 'default' : 'destructive'}>
            {status === 'active' ? 'Activo' : 'Inactivo'}
          </Badge>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                type='button'
                variant='ghost'
                size='icon'
                className='h-8 w-8'
                aria-label='Acciones del comunero'
              >
                <MoreVertical className='h-4 w-4' />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent
              align='end'
              className='w-44 duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:animate-none'
            >
              <DropdownMenuItem onClick={() => onView(member)}>
                <Eye className='mr-2 h-4 w-4' />
                Ver comunero
              </DropdownMenuItem>
              {canEdit && (
                <DropdownMenuItem onClick={() => onEdit(member)}>
                  <Pencil className='mr-2 h-4 w-4' />
                  Editar comunero
                </DropdownMenuItem>
              )}
              {canDelete && (
                <>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    onClick={() => onDelete(member)}
                    className='text-destructive focus:text-destructive'
                  >
                    <Trash2 className='mr-2 h-4 w-4' />
                    Eliminar comunero
                  </DropdownMenuItem>
                </>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      {/* Collapsible trigger for additional member info */}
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
                N° Casa
              </span>
              <span className='font-medium'>{houseNumber}</span>
            </div>
            <div>
              <span className='block text-[11px] text-muted-foreground'>
                Fecha ingreso
              </span>
              <span className='font-medium tabular-nums'>
                {formattedJoinDate}
              </span>
            </div>
            {identification && (
              <div>
                <span className='block text-[11px] text-muted-foreground'>
                  Cédula
                </span>
                <span className='font-medium tabular-nums'>
                  {identification}
                </span>
              </div>
            )}
            {phoneNumber && (
              <div>
                <span className='block text-[11px] text-muted-foreground'>
                  Teléfono
                </span>
                <span className='font-medium tabular-nums'>{phoneNumber}</span>
              </div>
            )}
            {email && (
              <div className='col-span-2 min-w-0'>
                <span className='block text-[11px] text-muted-foreground'>
                  Correo
                </span>
                <span className='block truncate font-medium'>{email}</span>
              </div>
            )}
          </div>
        </CollapsibleContent>
      </div>
    </Collapsible>
  );
}

export default function MembersTable({
  table,
  columns,
  isLoading,
  onView,
  onEdit,
  onDelete,
  canEdit,
  canDelete
}: MembersTableProps) {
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
                aria-label='Seleccionar todos los comuneros de esta página'
              />
              <span>Seleccionar página</span>
            </label>
            <span className='tabular-nums'>
              {table.getFilteredSelectedRowModel().rows.length} / {rows.length}
            </span>
          </div>
        )}
        {isLoading ? (
          <div className='rounded-xl border bg-card py-10 text-center text-sm text-muted-foreground'>
            Cargando...
          </div>
        ) : rows?.length ? (
          rows.map((row) => (
            <MemberMobileCard
              key={row.id}
              row={row}
              onView={onView}
              onEdit={onEdit}
              onDelete={onDelete}
              canEdit={canEdit}
              canDelete={canDelete}
            />
          ))
        ) : (
          <div className='rounded-xl border bg-card px-4 py-10 text-center'>
            <div className='space-y-1'>
              <div className='text-sm font-medium'>
                No hay comuneros registrados
              </div>
              <div className='text-sm text-muted-foreground'>
                Cuando existan comuneros, aparecerán en esta lista.
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Desktop table */}
      <div className='hidden w-full overflow-x-auto rounded-md border md:block'>
        <table className='w-full min-w-[640px] text-xs sm:text-sm'>
          <thead className='bg-muted/40'>
            {table.getHeaderGroups().map((headerGroup) => (
              <tr key={headerGroup.id}>
                {headerGroup.headers.map((header) => (
                  <th
                    key={header.id}
                    className='px-4 py-2 text-left font-semibold text-muted-foreground'
                  >
                    {header.isPlaceholder
                      ? null
                      : flexRender(
                          header.column.columnDef.header,
                          header.getContext()
                        )}
                  </th>
                ))}
              </tr>
            ))}
          </thead>
          <tbody className='divide-y'>
            {isLoading ? (
              <tr>
                <td colSpan={columns.length} className='py-10 text-center'>
                  <div className='text-sm text-muted-foreground'>
                    Cargando...
                  </div>
                </td>
              </tr>
            ) : rows?.length ? (
              rows.map((row) => (
                <tr
                  key={row.id}
                  className='transition-colors hover:bg-muted/30'
                >
                  {row.getVisibleCells().map((cell) => (
                    <td key={cell.id} className='whitespace-nowrap px-4 py-2'>
                      {flexRender(
                        cell.column.columnDef.cell,
                        cell.getContext()
                      )}
                    </td>
                  ))}
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={columns.length} className='py-12 text-center'>
                  <div className='space-y-1'>
                    <div className='text-sm font-medium'>
                      No hay comuneros registrados
                    </div>
                    <div className='text-sm text-muted-foreground'>
                      Cuando existan comuneros, aparecerán en esta lista.
                    </div>
                  </div>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </>
  );
}
