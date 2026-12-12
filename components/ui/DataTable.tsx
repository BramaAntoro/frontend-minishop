'use client';

import type { ReactNode } from 'react';
import { FormError } from '@/components/ui/FormError';

export interface DataTableColumn<T> {
  key: string;
  header: string;
  sortKey?: string;
  align?: 'left' | 'right';
  render: (row: T) => ReactNode;
}

interface DataTableProps<T> {
  columns: DataTableColumn<T>[];
  data: T[];
  rowKey: (row: T) => string | number;
  renderMobileCard?: (row: T) => ReactNode;
  sort?: string;
  direction?: 'asc' | 'desc';
  onSort?: (sortKey: string) => void;
  isLoading?: boolean;
  error?: string | null;
  onRetry?: () => void;
  emptyTitle?: string;
  emptyDescription?: string;
}

export function DataTable<T>({
  columns,
  data,
  rowKey,
  renderMobileCard,
  sort,
  direction,
  onSort,
  isLoading = false,
  error = null,
  onRetry,
  emptyTitle = 'Belum ada data',
  emptyDescription,
}: DataTableProps<T>) {
  if (error) {
    return (
      <div className="rounded-[6px] border border-line bg-snow p-6">
        <FormError message={error} variant="banner" />
        {onRetry ? (
          <div className="mt-4">
            <button
              type="button"
              onClick={onRetry}
              className="inline-flex h-10 items-center justify-center rounded-[6px] bg-spruce px-4 text-sm font-semibold text-snow transition-colors hover:bg-spruce-hover"
            >
              Coba lagi
            </button>
          </div>
        ) : null}
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="space-y-3 rounded-[6px] border border-line bg-snow p-4" aria-busy="true">
        <div className="h-10 w-full rounded-[6px] bg-mist" />
        <div className="h-[52px] w-full rounded-[6px] bg-mist" />
        <div className="h-[52px] w-full rounded-[6px] bg-mist" />
        <div className="h-[52px] w-full rounded-[6px] bg-mist" />
        <div className="h-[52px] w-full rounded-[6px] bg-mist" />
      </div>
    );
  }

  if (data.length === 0) {
    return (
      <div className="rounded-[6px] border border-line bg-snow px-6 py-10 text-left">
        <p className="text-base font-semibold text-spruce">{emptyTitle}</p>
        {emptyDescription ? (
          <p className="mt-1 text-sm text-slate">{emptyDescription}</p>
        ) : null}
      </div>
    );
  }

  return (
    <div>
      {/* Mobile stacked cards */}
      {renderMobileCard ? (
        <div className="space-y-3 md:hidden">
          {data.map((row) => (
            <div
              key={rowKey(row)}
              className="rounded-[6px] border border-line bg-snow p-4"
            >
              {renderMobileCard(row)}
            </div>
          ))}
        </div>
      ) : null}

      {/* Desktop table */}
      <div
        className={`overflow-x-auto rounded-[6px] border border-line bg-snow ${
          renderMobileCard ? 'hidden md:block' : 'block'
        }`}
      >
        <table className="w-full border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-line bg-mist">
              {columns.map((col) => {
                const isSorted = Boolean(col.sortKey && sort === col.sortKey);
                const alignClass = col.align === 'right' ? 'text-right' : 'text-left';

                return (
                  <th
                    key={col.key}
                    scope="col"
                    className={`px-4 py-3 font-semibold text-spruce ${alignClass}`}
                  >
                    {col.sortKey && onSort ? (
                      <button
                        type="button"
                        onClick={() => onSort(col.sortKey!)}
                        className={`inline-flex items-center gap-1.5 font-semibold text-spruce hover:underline ${
                          col.align === 'right' ? 'flex-row-reverse' : ''
                        }`}
                      >
                        <span>{col.header}</span>
                        <span className="text-xs text-slate" aria-hidden="true">
                          {isSorted ? (direction === 'asc' ? '↑' : '↓') : '↕'}
                        </span>
                      </button>
                    ) : (
                      col.header
                    )}
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {data.map((row) => (
              <tr key={rowKey(row)} className="h-[52px] transition-colors hover:bg-mist/50">
                {columns.map((col) => (
                  <td
                    key={col.key}
                    className={`px-4 py-2.5 align-middle ${
                      col.align === 'right' ? 'text-right tabular-nums' : 'text-left'
                    }`}
                  >
                    {col.render(row)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
