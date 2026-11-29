export const API_BASE = 'http://localhost:3001/api';

export const TRIAGE_STATUS = Object.freeze({
  EXPIRED: 'EXPIRED',
  EXPIRING_SOON: 'EXPIRING_SOON',
  STOCKOUT_RISK: 'STOCKOUT_RISK',
  DEAD_STOCK: 'DEAD_STOCK',
  HEALTHY: 'HEALTHY',
});

export const TRIAGE_CONFIG = Object.freeze({
  [TRIAGE_STATUS.EXPIRED]: {
    label: 'Expired',
    color: 'bg-red-50 text-red-700 border-red-200',
    icon: '⛔',
    dotColor: 'bg-red-500',
  },
  [TRIAGE_STATUS.EXPIRING_SOON]: {
    label: 'Expiring Soon',
    color: 'bg-amber-50 text-amber-700 border-amber-200',
    icon: '⚠️',
    dotColor: 'bg-amber-500',
  },
  [TRIAGE_STATUS.STOCKOUT_RISK]: {
    label: 'Stockout Risk',
    color: 'bg-blue-50 text-blue-700 border-blue-200',
    icon: '🔻',
    dotColor: 'bg-blue-500',
  },
  [TRIAGE_STATUS.DEAD_STOCK]: {
    label: 'Dead Stock',
    color: 'bg-slate-100 text-slate-700 border-slate-200',
    icon: '📦',
    dotColor: 'bg-slate-500',
  },
  [TRIAGE_STATUS.HEALTHY]: {
    label: 'Healthy',
    color: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    icon: '✅',
    dotColor: 'bg-emerald-500',
  },
});

export const LANGUAGES = [
  { value: 'en', label: 'English' },
  { value: 'hi', label: 'हिन्दी' },
  { value: 'hinglish', label: 'Hinglish' },
];

export const CATEGORIES = [
  'Dairy',
  'Bakery',
  'Beverages',
  'Snacks',
  'Grains & Cereals',
  'Fruits & Vegetables',
  'Meat & Seafood',
  'Frozen Foods',
  'Canned Goods',
  'Condiments & Spices',
  'Personal Care',
  'Household',
  'Stationery',
  'Electronics',
  'Other',
];

export const UNITS = [
  'pcs',
  'kg',
  'g',
  'L',
  'mL',
  'dozen',
  'pack',
  'box',
  'bottle',
  'can',
  'bag',
  'carton',
  'tube',
  'strip',
];
