import React from 'react';
import { Badge } from './Badge.jsx';
import { formatCurrency, formatDate } from '../utils/formatters.js';
import { TRIAGE_STATUS } from '../constants.js';

/**
 * Professional, calm inventory table with sticky header and right-aligned numbers.
 *
 * @param {{
 *   items: Array<Object>,
 *   onEdit: (item: Object) => void,
 *   onDelete: (id: string) => void,
 *   onCreatePromo: (item: Object) => void,
 *   sortField: string,
 *   sortDirection: 'asc'|'desc',
 *   onSort: (field: string) => void,
 *   onLoadDemo?: () => void
 * }} props
 */
export function InventoryTable({
  items = [],
  onEdit = () => {},
  onDelete = () => {},
  onCreatePromo = () => {},
  sortField = 'name',
  sortDirection = 'asc',
  onSort = () => {},
  onLoadDemo,
  onOpenUpload,
}) {
  const DISPLAY_LIMIT = 200;
  const displayedItems = items.slice(0, DISPLAY_LIMIT);

  const getSortIndicator = (field) => {
    if (sortField !== field) return null;
    return (
      <span className="ml-1 text-[10px]" aria-hidden="true">
        {sortDirection === 'asc' ? '▲' : '▼'}
      </span>
    );
  };

  const getAriaSort = (field) => {
    if (sortField !== field) return 'none';
    return sortDirection === 'asc' ? 'ascending' : 'descending';
  };

  if (items.length === 0) {
    return (
      <div className="p-8 text-center bg-white rounded-lg border border-slate-200 space-y-5">
        <div>
          <h3 className="text-sm font-semibold text-slate-800">No inventory items found</h3>
          <p className="mt-1 text-xs text-slate-500 max-w-md mx-auto">
            Track stock, detect expiry risks, and broadcast flash deals in 3 clicks. Clear filters or load sample items to begin.
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-3">
          {onLoadDemo && (
            <button
              type="button"
              onClick={onLoadDemo}
              className="min-h-[44px] px-4 py-2 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-md focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 transition-colors"
            >
              Load demo data
            </button>
          )}
          {onOpenUpload && (
            <button
              type="button"
              onClick={onOpenUpload}
              className="min-h-[44px] px-4 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-400 transition-colors"
            >
              Upload CSV
            </button>
          )}
        </div>

        {/* 3-step "How it works" line */}
        <div className="pt-4 border-t border-slate-100 max-w-xl mx-auto">
          <div className="bg-slate-50 border border-slate-200 rounded-md px-4 py-3 text-xs text-slate-600 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 font-medium text-slate-700">
              <span className="w-4 h-4 rounded-full bg-slate-200 text-slate-800 inline-flex items-center justify-center text-[10px] font-bold">1</span>
              <span>Add stock and expiry dates</span>
            </div>
            <span className="hidden sm:inline text-slate-400">→</span>
            <div className="flex items-center gap-1.5 font-medium text-slate-700">
              <span className="w-4 h-4 rounded-full bg-slate-200 text-slate-800 inline-flex items-center justify-center text-[10px] font-bold">2</span>
              <span>See what's at risk</span>
            </div>
            <span className="hidden sm:inline text-slate-400">→</span>
            <div className="flex items-center gap-1.5 font-medium text-slate-700">
              <span className="w-4 h-4 rounded-full bg-slate-200 text-slate-800 inline-flex items-center justify-center text-[10px] font-bold">3</span>
              <span>Send a promo on WhatsApp</span>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {items.length > DISPLAY_LIMIT && (
        <div className="px-3.5 py-2 bg-slate-100 border border-slate-200 rounded-md text-xs text-slate-600 flex items-center justify-between">
          <span>Showing the first {DISPLAY_LIMIT} of {items.length} items.</span>
          <span>Filter or search to view specific items.</span>
        </div>
      )}

      {/* Desktop & Tablet Table */}
      <div className="hidden md:block overflow-hidden bg-white rounded-lg border border-slate-200 shadow-xs">
        <div className="overflow-x-auto max-h-[640px]">
          <table className="w-full text-left text-xs border-collapse">
            <caption className="sr-only">Inventory items list</caption>
            <thead className="sticky top-0 bg-slate-50 border-b border-slate-200 z-10 text-[11px] font-semibold text-slate-600 uppercase tracking-wider">
              <tr>
                <th scope="col" className="py-3 px-4" aria-sort={getAriaSort('name')}>
                  <button
                    type="button"
                    onClick={() => onSort('name')}
                    className="flex items-center font-semibold text-slate-700 hover:text-teal-700 focus:outline-none focus-visible:underline"
                  >
                    Item name {getSortIndicator('name')}
                  </button>
                </th>
                <th scope="col" className="py-3 px-3" aria-sort={getAriaSort('category')}>
                  <button
                    type="button"
                    onClick={() => onSort('category')}
                    className="flex items-center font-semibold text-slate-700 hover:text-teal-700 focus:outline-none focus-visible:underline"
                  >
                    Category {getSortIndicator('category')}
                  </button>
                </th>
                <th scope="col" className="py-3 px-3 text-right" aria-sort={getAriaSort('quantity')}>
                  <button
                    type="button"
                    onClick={() => onSort('quantity')}
                    className="inline-flex items-center font-semibold text-slate-700 hover:text-teal-700 focus:outline-none focus-visible:underline ml-auto"
                  >
                    Stock {getSortIndicator('quantity')}
                  </button>
                </th>
                <th scope="col" className="py-3 px-3 text-right" aria-sort={getAriaSort('costPrice')}>
                  <button
                    type="button"
                    onClick={() => onSort('costPrice')}
                    className="inline-flex items-center font-semibold text-slate-700 hover:text-teal-700 focus:outline-none focus-visible:underline ml-auto"
                  >
                    Cost {getSortIndicator('costPrice')}
                  </button>
                </th>
                <th scope="col" className="py-3 px-3 text-right" aria-sort={getAriaSort('sellingPrice')}>
                  <button
                    type="button"
                    onClick={() => onSort('sellingPrice')}
                    className="inline-flex items-center font-semibold text-slate-700 hover:text-teal-700 focus:outline-none focus-visible:underline ml-auto"
                  >
                    Price {getSortIndicator('sellingPrice')}
                  </button>
                </th>
                <th scope="col" className="py-3 px-3" aria-sort={getAriaSort('expiryDate')}>
                  <button
                    type="button"
                    onClick={() => onSort('expiryDate')}
                    className="flex items-center font-semibold text-slate-700 hover:text-teal-700 focus:outline-none focus-visible:underline"
                  >
                    Expiry {getSortIndicator('expiryDate')}
                  </button>
                </th>
                <th scope="col" className="py-3 px-3 text-right">Daily sales</th>
                <th scope="col" className="py-3 px-3" aria-sort={getAriaSort('triageStatus')}>
                  <button
                    type="button"
                    onClick={() => onSort('triageStatus')}
                    className="flex items-center font-semibold text-slate-700 hover:text-teal-700 focus:outline-none focus-visible:underline"
                  >
                    Status {getSortIndicator('triageStatus')}
                  </button>
                </th>
                <th scope="col" className="py-3 px-4 text-right">
                  <span className="sr-only">Actions</span>
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {displayedItems.map((item) => {
                const status = item.triageStatus || item.triage?.status || TRIAGE_STATUS.HEALTHY;
                const isAtRisk = status !== TRIAGE_STATUS.HEALTHY;
                const daysLeft = item.daysToExpiry ?? item.triage?.daysToExpiry;

                return (
                  <tr key={item.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-2.5 px-4 font-medium text-slate-900">
                      <div>{item.name}</div>
                      {item.reorderLevel > 0 && (
                        <div className="text-[11px] text-slate-400 font-normal">
                          Reorder ≤ {item.reorderLevel} {item.unit}
                        </div>
                      )}
                    </td>
                    <td className="py-2.5 px-3 text-slate-600">
                      <span className="text-[11px] px-1.5 py-0.5 rounded bg-slate-100 text-slate-700">
                        {item.category}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-800">
                      {item.quantity} <span className="text-slate-400 font-sans text-[11px]">{item.unit}</span>
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-600">
                      {formatCurrency(item.costPrice)}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums font-medium text-slate-900">
                      {formatCurrency(item.sellingPrice)}
                    </td>
                    <td className="py-2.5 px-3 text-slate-600">
                      <div>{formatDate(item.expiryDate)}</div>
                      {daysLeft !== null && daysLeft !== undefined && (
                        <div
                          className={`text-[11px] font-medium ${
                            daysLeft < 0
                              ? 'text-red-700'
                              : daysLeft <= 7
                              ? 'text-amber-700'
                              : 'text-slate-400'
                          }`}
                        >
                          {daysLeft < 0
                            ? `${Math.abs(daysLeft)}d expired`
                            : daysLeft === 0
                            ? 'Expires today'
                            : `${daysLeft}d left`}
                        </div>
                      )}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-600">
                      {item.avgDailySales || 0}/d
                    </td>
                    <td className="py-2.5 px-3">
                      <Badge status={status} />
                    </td>
                    <td className="py-2.5 px-4 text-right">
                      <div className="inline-flex items-center justify-end gap-1">
                        {isAtRisk && (
                          <button
                            type="button"
                            onClick={() => onCreatePromo(item)}
                            title="Create promo message"
                            aria-label={`Create promo for ${item.name}`}
                            className="min-h-[36px] px-2 py-1 text-xs font-medium text-teal-800 bg-teal-50 border border-teal-200 rounded hover:bg-teal-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 transition-colors"
                          >
                            Promo
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => onEdit(item)}
                          aria-label={`Edit ${item.name}`}
                          className="min-h-[36px] min-w-[36px] p-1.5 rounded text-slate-500 hover:text-slate-900 hover:bg-slate-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 transition-colors"
                        >
                          <svg className="w-3.5 h-3.5" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                            <path d="M13.586 3.586a2 2 0 112.828 2.828l-.793.793-2.828-2.828.793-.793zM11.379 5.793L3 14.172V17h2.828l8.38-8.379-2.83-2.828z" />
                          </svg>
                        </button>
                        <button
                          type="button"
                          onClick={() => onDelete(item.id)}
                          aria-label={`Delete ${item.name}`}
                          className="min-h-[36px] min-w-[36px] p-1.5 rounded text-slate-500 hover:text-red-700 hover:bg-red-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-red-600 transition-colors"
                        >
                          <svg className="w-3.5 h-3.5" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                            <path fillRule="evenodd" d="M9 2a1 1 0 00-.894.553L7.382 4H4a1 1 0 000 2v10a2 2 0 002 2h8a2 2 0 002-2V6a1 1 0 100-2h-3.382l-.724-1.447A1 1 0 0011 2H9zM7 8a1 1 0 012 0v6a1 1 0 11-2 0V8zm5-1a1 1 0 00-1 1v6a1 1 0 102 0V8a1 1 0 00-1-1z" clipRule="evenodd" />
                          </svg>
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Mobile Card Layout */}
      <div className="md:hidden space-y-2.5">
        {displayedItems.map((item) => {
          const status = item.triageStatus || item.triage?.status || TRIAGE_STATUS.HEALTHY;
          const isAtRisk = status !== TRIAGE_STATUS.HEALTHY;
          const daysLeft = item.daysToExpiry ?? item.triage?.daysToExpiry;

          return (
            <div key={item.id} className="p-3.5 bg-white border border-slate-200 rounded-lg space-y-2">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="font-semibold text-sm text-slate-900">{item.name}</h3>
                  <span className="text-[11px] text-slate-500">{item.category}</span>
                </div>
                <Badge status={status} />
              </div>

              <div className="grid grid-cols-2 gap-2 text-xs text-slate-600 py-1 border-t border-b border-slate-100 font-mono tabular-nums">
                <div>Stock: <strong className="text-slate-800">{item.quantity} {item.unit}</strong></div>
                <div className="text-right">Price: <strong className="text-slate-900">{formatCurrency(item.sellingPrice)}</strong></div>
                <div>Cost: <span>{formatCurrency(item.costPrice)}</span></div>
                <div className="text-right">
                  {daysLeft !== null && daysLeft !== undefined ? (
                    <span className={daysLeft < 0 ? 'text-red-700' : daysLeft <= 7 ? 'text-amber-700' : ''}>
                      {daysLeft < 0 ? 'Expired' : `${daysLeft}d left`}
                    </span>
                  ) : (
                    '—'
                  )}
                </div>
              </div>

              <div className="flex items-center justify-between pt-1">
                {isAtRisk ? (
                  <button
                    type="button"
                    onClick={() => onCreatePromo(item)}
                    className="min-h-[44px] px-3 py-1.5 text-xs font-semibold text-teal-800 bg-teal-50 border border-teal-200 rounded-md hover:bg-teal-100"
                  >
                    Create promo
                  </button>
                ) : (
                  <span className="text-xs text-slate-400">Fresh stock</span>
                )}

                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => onEdit(item)}
                    aria-label={`Edit ${item.name}`}
                    className="min-h-[44px] min-w-[44px] flex items-center justify-center text-slate-600 hover:text-slate-900"
                  >
                    <svg className="w-4 h-4" viewBox="0 0 20 20" fill="currentColor">
                      <path d="M13.586 3.586a2 2 0 112.828 2.828l-.793.793-2.828-2.828.793-.793zM11.379 5.793L3 14.172V17h2.828l8.38-8.379-2.83-2.828z" />
                    </svg>
                  </button>
                  <button
                    type="button"
                    onClick={() => onDelete(item.id)}
                    aria-label={`Delete ${item.name}`}
                    className="min-h-[44px] min-w-[44px] flex items-center justify-center text-slate-600 hover:text-red-700"
                  >
                    <svg className="w-4 h-4" viewBox="0 0 20 20" fill="currentColor">
                      <path fillRule="evenodd" d="M9 2a1 1 0 00-.894.553L7.382 4H4a1 1 0 000 2v10a2 2 0 002 2h8a2 2 0 002-2V6a1 1 0 100-2h-3.382l-.724-1.447A1 1 0 0011 2H9zM7 8a1 1 0 012 0v6a1 1 0 11-2 0V8zm5-1a1 1 0 00-1 1v6a1 1 0 102 0V8a1 1 0 00-1-1z" clipRule="evenodd" />
                    </svg>
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default InventoryTable;
