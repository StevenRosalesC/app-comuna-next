'use client';

import React from 'react';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow
} from '@/components/ui/table';
import { Skeleton } from '@/components/ui/skeleton';
import { DataTablePagination } from '@/components/ui/table/data-table-pagination';
import { cn } from '@/lib/utils';

export interface DataTableColumn<T> {
  id: string;
  header: React.ReactNode;
  cell: (item: T, index: number) => React.ReactNode;
  headerClassName?: string;
  cellClassName?: string;
  onHeaderClick?: () => void;
}

export interface ResponsiveDataTablePagination {
  pageIndex: number;
  pageCount: number;
  pageSize: number;
  totalCount?: number;
  onPageIndexChange: (page: number) => void;
  onPageSizeChange: (size: number) => void;
}

export interface ResponsiveDataTableProps<T> {
  data: T[];
  getRowKey: (item: T, index: number) => string;
  columns: DataTableColumn<T>[];
  renderMobileCard: (item: T, index: number) => React.ReactNode;
  isLoading?: boolean;
  skeletonCount?: number;
  renderMobileSkeleton?: (index: number) => React.ReactNode;
  renderDesktopSkeletonRow?: (index: number) => React.ReactNode;
  emptyMessage?: string;
  pagination?: ResponsiveDataTablePagination;
  className?: string;
  tableContainerClassName?: string;
  headerRowClassName?: string;
}

export function ResponsiveDataTable<T>({
  data,
  getRowKey,
  columns,
  renderMobileCard,
  isLoading = false,
  skeletonCount = 5,
  renderMobileSkeleton,
  renderDesktopSkeletonRow,
  emptyMessage = 'No se encontraron registros.',
  pagination,
  className,
  tableContainerClassName,
  headerRowClassName
}: ResponsiveDataTableProps<T>) {
  const safeSkeletonCount = Math.max(1, Math.min(skeletonCount, 10));

  return (
    <div className={cn('space-y-4', className)}>
      {/* Mobile Card View */}
      <div className='space-y-3 md:hidden'>
        {isLoading ? (
          Array.from({ length: Math.min(safeSkeletonCount, 5) }).map((_, i) =>
            renderMobileSkeleton ? (
              <React.Fragment key={i}>{renderMobileSkeleton(i)}</React.Fragment>
            ) : (
              <div key={i} className='rounded-xl border bg-card p-4 space-y-2.5'>
                <div className='flex items-center justify-between gap-2'>
                  <Skeleton className='h-4 w-40' />
                  <Skeleton className='h-5 w-16 rounded-full' />
                </div>
                <Skeleton className='h-3 w-full' />
              </div>
            )
          )
        ) : data.length > 0 ? (
          data.map((item, index) => (
            <React.Fragment key={getRowKey(item, index)}>
              {renderMobileCard(item, index)}
            </React.Fragment>
          ))
        ) : (
          <div className='rounded-xl border border-dashed p-6 text-center text-sm text-muted-foreground'>
            {emptyMessage}
          </div>
        )}
      </div>

      {/* Desktop Table View */}
      <div className={cn('hidden md:block rounded-xl border bg-card overflow-hidden', tableContainerClassName)}>
        <Table>
          <TableHeader>
            <TableRow className={cn('bg-muted/40', headerRowClassName)}>
              {columns.map((col) => (
                <TableHead
                  key={col.id}
                  onClick={col.onHeaderClick}
                  className={cn(
                    col.onHeaderClick && 'cursor-pointer hover:bg-muted/50',
                    col.headerClassName
                  )}
                >
                  {col.header}
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              Array.from({ length: safeSkeletonCount }).map((_, i) =>
                renderDesktopSkeletonRow ? (
                  <React.Fragment key={i}>
                    {renderDesktopSkeletonRow(i)}
                  </React.Fragment>
                ) : (
                  <TableRow key={i}>
                    {columns.map((col) => (
                      <TableCell key={col.id}>
                        <Skeleton className='h-4 w-full max-w-[140px]' />
                      </TableCell>
                    ))}
                  </TableRow>
                )
              )
            ) : data.length > 0 ? (
              data.map((item, index) => (
                <TableRow key={getRowKey(item, index)}>
                  {columns.map((col) => (
                    <TableCell key={col.id} className={col.cellClassName}>
                      {col.cell(item, index)}
                    </TableCell>
                  ))}
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell
                  colSpan={columns.length}
                  className='h-24 text-center text-muted-foreground'
                >
                  {emptyMessage}
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      {/* Optional Pagination */}
      {pagination && (
        <div>
          {pagination.totalCount !== undefined && (
            <div className='mb-2 text-center text-xs text-muted-foreground sm:text-left tabular-nums'>
              {pagination.totalCount} registros en total.
            </div>
          )}
          <DataTablePagination
            pageIndex={pagination.pageIndex}
            pageCount={pagination.pageCount}
            pageSize={pagination.pageSize}
            isLoading={isLoading}
            onPageIndexChange={pagination.onPageIndexChange}
            onPageSizeChange={pagination.onPageSizeChange}
          />
        </div>
      )}
    </div>
  );
}
