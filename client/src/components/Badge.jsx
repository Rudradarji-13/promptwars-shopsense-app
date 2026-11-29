import React from 'react';
import { TRIAGE_CONFIG } from '../constants.js';

/**
 * Compact triage status badge showing icon and text.
 * Meets WCAG AA contrast and non-color indicator requirements.
 *
 * @param {{ status: string, className?: string }} props
 */
export function Badge({ status, className = '' }) {
  const config = TRIAGE_CONFIG[status] || {
    label: status || 'Unknown',
    color: 'bg-slate-100 text-slate-700 border-slate-200',
    icon: 'ℹ',
    dotColor: 'bg-slate-400',
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-xs font-medium border ${config.color} ${className}`}
      role="status"
    >
      <span aria-hidden="true" className="text-xs leading-none">
        {config.icon}
      </span>
      <span>{config.label}</span>
    </span>
  );
}

export default Badge;
