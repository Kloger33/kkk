import React, { useState } from 'react';
import { Search, X } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';

export interface PreplyFiltersProps {
  selectedFocus: string;
  setSelectedFocus: (focus: string) => void;
  priceFilter: string;
  setPriceFilter: (price: string) => void;
  timeFilter: string;
  setTimeFilter: (time: string) => void;
  superTutorOnly: boolean;
  setSuperTutorOnly: (val: boolean) => void;
  savedOnly: boolean;
  setSavedOnly: (val: boolean) => void;
  savedCount?: number;
  sortBy: string;
  setSortBy: (sort: string) => void;
  searchQuery: string;
  setSearchQuery: (query: string) => void;
  totalResults: number;
  onResetFilters: () => void;
}

const PRICE_OPTIONS = [
  { value: 'all', label: 'Any price' },
  { value: 'under8', label: 'Under $8 an hour' },
  { value: '8to10', label: '$8 to $10 an hour' },
  { value: 'above10', label: 'Over $10 an hour' },
];

const TIME_OPTIONS = [
  { value: 'all', label: 'Any time' },
  { value: 'morning', label: 'Mornings' },
  { value: 'afternoon', label: 'Afternoons' },
  { value: 'evening', label: 'Evenings' },
];

const SORT_OPTIONS = [
  { value: 'rating', label: 'Best rated' },
  { value: 'price-asc', label: 'Lowest price' },
  { value: 'price-desc', label: 'Highest price' },
  { value: 'popular', label: 'Most lessons' },
];

const selectClass =
  'h-10 rounded-[10px] border border-[#DCE3EE] bg-white px-3 text-[14px] text-[#172033] focus:outline-hidden focus:ring-2 focus:ring-[#2445C8]/25 focus:border-[#2445C8] cursor-pointer';

export const PreplyFilters: React.FC<PreplyFiltersProps> = ({
  selectedFocus,
  priceFilter,
  setPriceFilter,
  timeFilter,
  setTimeFilter,
  savedOnly,
  setSavedOnly,
  savedCount = 0,
  sortBy,
  setSortBy,
  searchQuery,
  setSearchQuery,
  totalResults,
  onResetFilters,
}) => {
  const { t, language } = useLanguage();
  const [sheetOpen, setSheetOpen] = useState(false);

  const hasActiveFilters =
    selectedFocus !== 'All Focuses' ||
    priceFilter !== 'all' ||
    timeFilter !== 'all' ||
    savedOnly ||
    searchQuery.trim().length > 0;

  const count =
    language === 'km'
      ? `${totalResults} ${t('filters.foundSuffix')}`
      : `${totalResults} ${totalResults === 1 ? 'tutor' : 'tutors'}`;

  const savedButton = (
    <button
      type="button"
      onClick={() => setSavedOnly(!savedOnly)}
      aria-pressed={savedOnly}
      className={`h-10 px-3.5 rounded-[10px] border text-[14px] cursor-pointer transition-colors ${
        savedOnly
          ? 'border-[#2445C8] bg-[#2445C8]/8 text-[#2445C8] font-semibold'
          : 'border-[#DCE3EE] bg-white text-[#172033] hover:border-[#2445C8]/50'
      }`}
    >
      {t('filters.savedTutors')}
      {savedCount > 0 && <span className="ml-1.5 tabular-nums text-[#545B70]">{savedCount}</span>}
    </button>
  );

  return (
    <section
      aria-label="Filter tutors"
      className="bg-white border-y border-[#E3E8F0] sticky top-[64px] lg:top-[72px] z-30"
    >
      <div className="max-w-[1280px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-3 flex flex-wrap items-center gap-2.5">
        <label className="relative flex-1 min-w-[200px] max-w-sm">
          <span className="sr-only">Search tutors</span>
          <Search className="w-4 h-4 text-[#6B7287] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                // Close the phone keyboard and show the results.
                (e.target as HTMLInputElement).blur();
                document.getElementById('tutors-grid')?.scrollIntoView({ behavior: 'smooth' });
              }
              if (e.key === 'Escape') setSearchQuery('');
            }}
            enterKeyHint="search"
            placeholder={t('filters.searchPlaceholder')}
            className="w-full h-10 pl-9 pr-9 bg-white border border-[#DCE3EE] rounded-[10px] text-[14px] text-[#172033] placeholder:text-[#6B7287] focus:outline-hidden focus:ring-2 focus:ring-[#2445C8]/25 focus:border-[#2445C8]"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-[#6B7287] hover:text-[#172033] cursor-pointer"
              aria-label="Clear search"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </label>

        {/* Desktop and tablet: everything in one row */}
        <div className="hidden sm:contents">
          <select
            value={priceFilter}
            onChange={(e) => setPriceFilter(e.target.value)}
            className={selectClass}
            aria-label="Price"
          >
            {PRICE_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>{o.label}</option>
            ))}
          </select>
          <select
            value={timeFilter}
            onChange={(e) => setTimeFilter(e.target.value)}
            className={selectClass}
            aria-label="Time of day, Phnom Penh time"
          >
            {TIME_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>{o.label}</option>
            ))}
          </select>
          {savedButton}
          {hasActiveFilters && (
            <button
              type="button"
              onClick={onResetFilters}
              className="h-10 px-2 text-[14px] text-[#2445C8] underline underline-offset-4 decoration-[#2445C8]/40 hover:decoration-[#2445C8] cursor-pointer"
            >
              {t('filters.reset')}
            </button>
          )}
          <div className="ml-auto flex items-center gap-3">
            <span className="text-[14px] text-[#545B70] tabular-nums" aria-live="polite">{count}</span>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className={selectClass}
              aria-label="Sort tutors"
            >
              {SORT_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>{o.label}</option>
              ))}
            </select>
          </div>
        </div>

        {/* Phone: search on top, then one button that opens the rest */}
        <div className="flex sm:hidden w-full items-center gap-2">
          <button
            type="button"
            onClick={() => setSheetOpen(true)}
            className="h-10 px-3.5 rounded-[10px] border border-[#DCE3EE] bg-white text-[14px] text-[#172033] cursor-pointer"
          >
            Filters and sort{hasActiveFilters ? ' (on)' : ''}
          </button>
          {savedButton}
          <span className="ml-auto text-[14px] text-[#545B70] tabular-nums" aria-live="polite">{count}</span>
        </div>
      </div>

      {sheetOpen && (
        <div className="fixed inset-0 z-50 flex flex-col justify-end bg-[#172033]/50 sm:hidden" role="dialog" aria-modal="true" aria-label="Filters and sort">
          <div className="absolute inset-0" onClick={() => setSheetOpen(false)} />
          <div className="relative bg-white rounded-t-[14px] p-5 space-y-4 max-h-[85vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h3 className="text-[17px] font-semibold text-[#172033]">Filters and sort</h3>
              <button
                type="button"
                onClick={() => setSheetOpen(false)}
                className="p-2 -m-2 text-[#545B70]"
                aria-label="Close"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {[
              { label: 'Price', value: priceFilter, set: setPriceFilter, options: PRICE_OPTIONS },
              { label: 'Time of day (Phnom Penh time)', value: timeFilter, set: setTimeFilter, options: TIME_OPTIONS },
              { label: 'Sort by', value: sortBy, set: setSortBy, options: SORT_OPTIONS },
            ].map((f) => (
              <label key={f.label} className="block">
                <span className="block text-[14px] font-medium text-[#172033] mb-1.5">{f.label}</span>
                <select value={f.value} onChange={(e) => f.set(e.target.value)} className={`${selectClass} w-full`}>
                  {f.options.map((o) => (
                    <option key={o.value} value={o.value}>{o.label}</option>
                  ))}
                </select>
              </label>
            ))}

            <div className="flex items-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => {
                  onResetFilters();
                  setSheetOpen(false);
                }}
                className="h-11 px-4 rounded-[10px] border border-[#DCE3EE] text-[14px] text-[#172033]"
              >
                {t('filters.reset')}
              </button>
              <button
                type="button"
                onClick={() => setSheetOpen(false)}
                className="flex-1 h-11 rounded-[10px] bg-[#2445C8] text-white text-[15px] font-semibold"
              >
                Show {count}
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
