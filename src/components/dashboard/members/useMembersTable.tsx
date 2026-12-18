import {
  useReactTable,
  getCoreRowModel,
  SortingState,
  RowSelectionState,
  OnChangeFn
} from '@tanstack/react-table';
import { useMembersTableColumns } from './members-table-columns';
import { Member } from '@/interfaces/members';
import React from 'react';
import { Eye } from 'lucide-react';
import { Pencil } from 'lucide-react';
import { Trash2 } from 'lucide-react';
import {
  Tooltip,
  TooltipTrigger,
  TooltipContent
} from '@/components/ui/tooltip';
import { usePermission } from '@/hooks/usePermission';
import { ValidActions, ValidModules } from '@/constants/permissions';

interface UseMembersTableProps {
  data: Member[];
  sorting: SortingState;
  onSortingChange: (sorting: SortingState) => void;
  rowSelection: RowSelectionState;
  onRowSelectionChange: OnChangeFn<RowSelectionState>;
  onEdit: (member: Member) => void;
  onView: (member: Member) => void;
  onDelete: (member: Member) => void;
}

export function useMembersTable({
  data,
  sorting,
  onSortingChange,
  rowSelection,
  onRowSelectionChange,
  onEdit,
  onView,
  onDelete
}: UseMembersTableProps) {
  const canEdit = usePermission(ValidModules.MEMBERS, [ValidActions.UPDATE]);
  const canDelete = usePermission(ValidModules.MEMBERS, [ValidActions.DELETE]);
  const columns = useMembersTableColumns({
    actions: (member: Member) => (
      <div className='flex items-center justify-end gap-1.5'>
        <Tooltip>
          <TooltipTrigger asChild>
            <button
              type='button'
              className='inline-flex h-8 w-8 items-center justify-center rounded-md text-blue-600 transition-colors hover:bg-blue-50 dark:hover:bg-blue-950/40'
              title='Ver'
              aria-label='Ver comunero'
              onClick={() => onView(member)}
            >
              <Eye className='h-4 w-4' />
            </button>
          </TooltipTrigger>
          <TooltipContent>Ver comunero</TooltipContent>
        </Tooltip>
        {canEdit && (
          <Tooltip>
            <TooltipTrigger asChild>
              <button
                type='button'
                className='inline-flex h-8 w-8 items-center justify-center rounded-md text-yellow-600 transition-colors hover:bg-yellow-50 dark:hover:bg-yellow-950/40'
                title='Editar'
                aria-label='Editar comunero'
                onClick={() => onEdit(member)}
              >
                <Pencil className='h-4 w-4' />
              </button>
            </TooltipTrigger>
            <TooltipContent>Editar comunero</TooltipContent>
          </Tooltip>
        )}
        {canDelete && (
          <Tooltip>
            <TooltipTrigger asChild>
              <button
                type='button'
                className='inline-flex h-8 w-8 items-center justify-center rounded-md text-red-600 transition-colors hover:bg-red-50 dark:hover:bg-red-950/40'
                title='Eliminar'
                aria-label='Eliminar comunero'
                onClick={() => onDelete(member)}
              >
                <Trash2 className='h-4 w-4' />
              </button>
            </TooltipTrigger>
            <TooltipContent>Eliminar comunero</TooltipContent>
          </Tooltip>
        )}
      </div>
    )
  });

  const table = useReactTable({
    data,
    columns,
    getRowId: (row) => row.memberId,
    getCoreRowModel: getCoreRowModel(),
    enableRowSelection: true,
    state: { sorting, rowSelection },
    onRowSelectionChange,
    onSortingChange: (updater) => {
      if (typeof updater === 'function') {
        const newSorting = updater(sorting);
        onSortingChange(newSorting);
      } else {
        onSortingChange(updater);
      }
    },
    manualSorting: true
  });

  return { table, columns, canEdit, canDelete };
}
