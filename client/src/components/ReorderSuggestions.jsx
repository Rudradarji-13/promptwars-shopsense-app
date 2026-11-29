import React, { useState } from 'react';

/**
 * Reorder suggestions section for stockout-risk items.
 * Clean, calm small-business layout.
 *
 * @param {{
 *   items: Array<Object>,
 *   onEditItem?: (item: Object) => void
 * }} props
 */
export function ReorderSuggestions({ items = [], onEditItem }) {
  const [isExpanded, setIsExpanded] = useState(true);

  if (!items || items.length === 0) return null;

  return (
    <section aria-labelledby="reorder-section-title" className="mb-6">
      <div className="bg-white border border-slate-200 rounded-lg p-4 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 id="reorder-section-title" className="text-sm font-semibold text-slate-900">
              Reorder suggestions ({items.length} items)
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Items at or below reorder level, or with days-of-cover below supplier lead time.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setIsExpanded((prev) => !prev)}
            aria-expanded={isExpanded}
            className="min-h-[44px] px-3 py-1.5 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 self-start sm:self-auto transition-colors"
          >
            {isExpanded ? 'Hide suggestions' : `Show suggestions (${items.length})`}
          </button>
        </div>

        {isExpanded && (
          <div className="mt-3.5 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {items.map((item) => {
              const currentQty = Number(item.quantity) || 0;
              const reorderLvl = Number(item.reorderLevel) || 0;
              const suggestedQty = Math.max(reorderLvl * 2 - currentQty, reorderLvl || 10);
              const daysCover =
                item.avgDailySales > 0 ? Math.floor(currentQty / item.avgDailySales) : 0;

              return (
                <div
                  key={item.id}
                  className="p-3.5 bg-slate-50 border border-slate-200 rounded-lg flex flex-col justify-between space-y-2 text-xs"
                >
                  <div>
                    <div className="flex items-start justify-between gap-1.5">
                      <span className="font-semibold text-slate-900 truncate">{item.name}</span>
                      <span className="text-[11px] font-mono font-medium text-slate-600 bg-white border border-slate-200 px-1.5 py-0.5 rounded flex-shrink-0">
                        {daysCover}d cover
                      </span>
                    </div>
                    <div className="text-slate-500 mt-1">
                      Stock: <strong className="text-slate-800 tabular-nums">{currentQty} {item.unit}</strong> • Reorder at: <span className="tabular-nums">{reorderLvl} {item.unit}</span>
                    </div>
                  </div>

                  <div className="pt-2 border-t border-slate-200 flex items-center justify-between">
                    <div>
                      <span className="text-[10px] text-slate-500 uppercase tracking-wide block">Suggested order:</span>
                      <span className="font-bold text-slate-900 tabular-nums">+{suggestedQty} {item.unit}</span>
                    </div>

                    {onEditItem && (
                      <button
                        type="button"
                        onClick={() => onEditItem(item)}
                        className="min-h-[44px] px-3 py-1.5 text-xs font-semibold text-teal-800 bg-white border border-slate-300 rounded-md hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 transition-colors"
                      >
                        Adjust stock
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}

export default ReorderSuggestions;
