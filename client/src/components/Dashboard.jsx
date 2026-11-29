import React from 'react';
import { formatCurrency } from '../utils/formatters.js';
import { TRIAGE_STATUS } from '../constants.js';

/**
 * Row of six summary cards for ShopSense triage overview.
 *
 * @param {{
 *   summary: {
 *     total: number,
 *     expired: number,
 *     expiringSoon: number,
 *     deadStock: number,
 *     stockoutRisk: number,
 *     healthy: number,
 *     moneyAtRisk: number
 *   },
 *   activeFilter?: string | null,
 *   onSelectFilter?: (status: string | null) => void,
 * }} props
 */
export function Dashboard({
  summary = {},
  activeFilter = null,
  onSelectFilter = () => {},
}) {
  const cards = [
    {
      id: 'moneyAtRisk',
      filterKey: null,
      label: 'Money at risk',
      value: formatCurrency(summary.moneyAtRisk || 0),
      hint: 'Cost value locked in expired and dead stock',
      indicatorClass: 'bg-slate-400',
    },
    {
      id: 'expiringSoon',
      filterKey: TRIAGE_STATUS.EXPIRING_SOON,
      label: 'Expiring soon',
      value: summary.expiringSoon || 0,
      hint: `${summary.expiringSoon || 0} items expire within the next 7 days`,
      indicatorClass: 'bg-amber-500',
    },
    {
      id: 'expired',
      filterKey: TRIAGE_STATUS.EXPIRED,
      label: 'Expired',
      value: summary.expired || 0,
      hint: `${summary.expired || 0} items past their expiration date`,
      indicatorClass: 'bg-red-500',
    },
    {
      id: 'deadStock',
      filterKey: TRIAGE_STATUS.DEAD_STOCK,
      label: 'Dead stock',
      value: summary.deadStock || 0,
      hint: `${summary.deadStock || 0} items with zero sales or >60 days cover`,
      indicatorClass: 'bg-slate-500',
    },
    {
      id: 'stockoutRisk',
      filterKey: TRIAGE_STATUS.STOCKOUT_RISK,
      label: 'Stockout risk',
      value: summary.stockoutRisk || 0,
      hint: `${summary.stockoutRisk || 0} items at or below reorder level`,
      indicatorClass: 'bg-blue-500',
    },
    {
      id: 'healthy',
      filterKey: TRIAGE_STATUS.HEALTHY,
      label: 'Healthy',
      value: summary.healthy || 0,
      hint: `${summary.healthy || 0} items with safe stock levels and active sales`,
      indicatorClass: 'bg-emerald-500',
    },
  ];

  return (
    <section aria-label="Inventory triage overview" className="space-y-4">
      {/* Row of six summary cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
        {cards.map((card) => {
          const isSelected = card.filterKey && activeFilter === card.filterKey;
          const isClickable = Boolean(card.filterKey);

          const cardContent = (
            <div
              className={`p-3.5 bg-white border rounded-lg transition-colors text-left flex flex-col justify-between h-full ${
                isSelected
                  ? 'border-teal-700 ring-1 ring-teal-700 bg-teal-50/10'
                  : 'border-slate-200 hover:border-slate-300'
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-1.5">
                  <span className="text-xs font-medium text-slate-600 truncate">{card.label}</span>
                  <span className={`w-2 h-2 rounded-full ${card.indicatorClass} flex-shrink-0`} aria-hidden="true" />
                </div>
                <div className="mt-2 text-2xl font-bold tabular-nums tracking-tight text-slate-900">
                  {card.value}
                </div>
              </div>
              <p className="mt-2 text-[11px] text-slate-500 leading-normal">
                {card.hint}
              </p>
            </div>
          );

          if (!isClickable) {
            return (
              <div key={card.id} className="h-full">
                {cardContent}
              </div>
            );
          }

          return (
            <button
              key={card.id}
              type="button"
              onClick={() => onSelectFilter(isSelected ? null : card.filterKey)}
              aria-label={`${card.label}: ${card.value}`}
              aria-pressed={isSelected}
              className="focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 rounded-lg text-left h-full"
            >
              {cardContent}
            </button>
          );
        })}
      </div>
    </section>
  );
}

export default Dashboard;
