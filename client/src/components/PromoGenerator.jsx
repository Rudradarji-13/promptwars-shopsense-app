import React, { useState, useEffect, useRef } from 'react';
import { api } from '../utils/api.js';
import { generateWhatsAppLink } from '../utils/formatters.js';
import { LANGUAGES } from '../constants.js';

/**
 * Professional two-column promotional assistant modal.
 * Left column: WhatsApp broadcast preview.
 * Right column: Shelf sign preview.
 *
 * @param {{
 *   items: Array<Object>,
 *   onClose: () => void,
 *   onToast?: (message: string, type?: string) => void
 * }} props
 */
export function PromoGenerator({ items = [], onClose, onToast }) {
  const [selectedLanguage, setSelectedLanguage] = useState('en');
  const [loading, setLoading] = useState(true);
  const [promos, setPromos] = useState([]);
  const [batchPromo, setBatchPromo] = useState(null);
  const [notice, setNotice] = useState(null);
  const [copiedKey, setCopiedKey] = useState(null);
  const [error, setError] = useState(null);

  const modalRef = useRef(null);

  // Close on Escape key & trap focus
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        onClose();
        return;
      }
      if (e.key === 'Tab' && modalRef.current) {
        const focusable = modalRef.current.querySelectorAll(
          'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
        );
        if (focusable.length === 0) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];

        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  // Generate on click only (never pre-generated or stale)
  useEffect(() => {
    if (items && items.length > 0) {
      handleGenerate(selectedLanguage, false);
    }
  }, [selectedLanguage]);

  const handleGenerate = async (lang, regenerate = false) => {
    setLoading(true);
    setError(null);
    try {
      // Stateless promo generation: send full items payload
      const res = await api.generatePromo(items, lang, regenerate);
      setPromos(res.promos || []);
      setBatchPromo(res.batchPromo || null);
      setNotice(res.notice || (res.promos?.[0]?.notice ?? null));
    } catch (err) {
      setError(err.message || 'Failed to generate promotional copy');
    } finally {
      setLoading(false);
    }
  };

  const copyToClipboard = async (text, key) => {
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      if (onToast) onToast('Copied to clipboard', 'success');
      setTimeout(() => setCopiedKey(null), 2500);
    } catch {
      if (onToast) onToast('Failed to copy', 'error');
    }
  };

  const isMultiItem = items.length > 1;
  const currentPromo = promos[0] || {};
  const activeWhatsapp =
    isMultiItem && batchPromo?.whatsapp ? batchPromo.whatsapp : currentPromo.whatsapp || '';
  const activeShelf =
    isMultiItem && batchPromo?.shelf ? batchPromo.shelf : currentPromo.shelf || '';
  const activeSource =
    isMultiItem && batchPromo?.source ? batchPromo.source : currentPromo.source || 'template';

  const waLink = generateWhatsAppLink(activeWhatsapp);

  // Compute title with item name and real discount
  const singleItemName = items[0]?.name || 'Item';
  const realDiscount = currentPromo.discount ?? items[0]?.suggestedDiscount ?? 0;
  const modalTitle = isMultiItem
    ? `${items.length} items selected for promotion`
    : `${singleItemName} (${realDiscount}% off)`;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="promo-generator-title"
      className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={modalRef}
        className="relative w-full max-w-4xl bg-white rounded-lg border border-slate-200 shadow-xl overflow-hidden my-6 flex flex-col max-h-[90vh]"
      >
        {/* Top Header */}
        <div className="px-5 py-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white">
          <div>
            <h2 id="promo-generator-title" className="text-sm font-semibold text-slate-900">
              {modalTitle}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Review and share margin-safe promotional broadcasts and shelf signage.
            </p>
          </div>

          {/* Segmented language control & close */}
          <div className="flex items-center gap-3">
            <div
              className="inline-flex rounded-md p-0.5 bg-slate-100 border border-slate-200 text-xs"
              role="group"
              aria-label="Language selection"
            >
              {LANGUAGES.map((lang) => (
                <button
                  key={lang.value}
                  type="button"
                  onClick={() => setSelectedLanguage(lang.value)}
                  className={`min-h-[32px] px-3 py-1 rounded font-medium transition-colors ${
                    selectedLanguage === lang.value
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                  aria-pressed={selectedLanguage === lang.value}
                >
                  {lang.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close modal"
              className="min-h-[44px] min-w-[44px] flex items-center justify-center text-slate-400 hover:text-slate-700 rounded-md focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-600"
            >
              <span aria-hidden="true" className="text-xl leading-none">×</span>
            </button>
          </div>
        </div>

        {/* Notice banner (when template fallback is active) */}
        {activeSource === 'template' && (
          <div className="px-5 py-2 bg-slate-50 border-b border-slate-200 text-xs text-slate-600 flex items-center justify-between">
            <span>{notice || 'AI unavailable, showing template copy'}</span>
            <button
              type="button"
              onClick={() => handleGenerate(selectedLanguage, true)}
              disabled={loading}
              className="text-xs font-semibold text-teal-700 hover:text-teal-800 underline focus:outline-none focus-visible:ring-1 focus-visible:ring-teal-600 disabled:opacity-50"
            >
              Retry AI
            </button>
          </div>
        )}

        {/* Body: Two columns */}
        <div className="p-5 overflow-y-auto flex-1 space-y-4">
          {error && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-md text-xs text-red-700" role="alert">
              {error}
            </div>
          )}

          {loading ? (
            <div className="py-20 text-center text-slate-500 text-xs space-y-3" aria-live="polite">
              <div className="inline-block animate-spin rounded-full h-6 w-6 border-2 border-slate-300 border-t-teal-700" />
              <p className="font-medium text-slate-600">Generating promotional copy...</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {/* Left Column: WhatsApp Message Preview */}
              <div className="space-y-3 flex flex-col">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-700">
                    WhatsApp message preview
                  </span>
                  <span className="text-[11px] text-slate-400">
                    {activeSource === 'ai' ? 'Gemini copy' : 'Template copy'}
                  </span>
                </div>

                {/* WhatsApp Chat Bubble */}
                <div className="flex-1 p-4 bg-emerald-50/70 border border-emerald-200 rounded-lg shadow-2xs space-y-2">
                  <div className="text-[11px] font-semibold text-emerald-800 uppercase tracking-wide">
                    Outgoing message
                  </div>
                  <pre className="whitespace-pre-wrap font-sans text-xs text-slate-800 leading-relaxed bg-white/95 p-3.5 rounded border border-emerald-100">
                    {activeWhatsapp || 'Special offers available today! Visit us in-store.'}
                  </pre>
                </div>

                {/* WhatsApp Action Buttons */}
                <div className="flex items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => copyToClipboard(activeWhatsapp, 'wa')}
                    className="min-h-[44px] flex-1 px-3 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 transition-colors"
                  >
                    {copiedKey === 'wa' ? 'Copied' : 'Copy message'}
                  </button>
                  <a
                    href={waLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-h-[44px] flex-1 inline-flex items-center justify-center px-4 py-2 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-md focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 transition-colors"
                  >
                    Share on WhatsApp
                  </a>
                </div>
              </div>

              {/* Right Column: Shelf Sign Preview */}
              <div className="space-y-3 flex flex-col">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-700">
                    In-store shelf sign preview
                  </span>
                  <span className="text-[11px] text-slate-400">Print or shelf tag</span>
                </div>

                {/* Shelf Sign Display */}
                <div className="flex-1 p-4 bg-slate-50 border border-slate-300 rounded-lg space-y-2">
                  <div className="text-[11px] font-semibold text-slate-600 uppercase tracking-wide">
                    Shelf tag
                  </div>
                  <pre className="whitespace-pre-wrap font-mono text-xs text-slate-900 leading-relaxed bg-white p-3.5 rounded border border-slate-200">
                    {activeShelf || 'SPECIAL PROMOTION\nVisit store for details.'}
                  </pre>
                </div>

                {/* Shelf Action Buttons */}
                <div className="flex items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => copyToClipboard(activeShelf, 'shelf')}
                    className="min-h-[44px] w-full px-3 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 transition-colors"
                  >
                    {copiedKey === 'shelf' ? 'Copied' : 'Copy sign text'}
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-3 border-t border-slate-200 bg-slate-50 flex items-center justify-between">
          <button
            type="button"
            onClick={() => handleGenerate(selectedLanguage, true)}
            disabled={loading}
            className="min-h-[44px] px-3 py-2 text-xs font-semibold text-teal-800 hover:text-teal-900 bg-teal-50 border border-teal-200 rounded-md hover:bg-teal-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 disabled:opacity-50 transition-colors"
          >
            Regenerate
          </button>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] px-4 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-400"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}

export default PromoGenerator;
