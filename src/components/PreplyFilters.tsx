import React, { useEffect, useRef, useState } from 'react';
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

// Used in the phone sheet.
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

  const [stuck, setStuck] = useState(false);
  const sentinel = useRef<HTMLDivElement | null>(null);
  // Add a soft shadow only while the search bar is pinned to the top of the screen.
  useEffect(() => {
    const el = sentinel.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver(([e]) => setStuck(!e.isIntersecting), { rootMargin: '-80px 0px 0px 0px' });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const savedButton = (
    <button
      type="button"
      onClick={() => setSavedOnly(!savedOnly)}
      aria-pressed={savedOnly}
      className={`h-10 px-3.5 rounded-[8px] text-[15px] cursor-pointer transition-colors whitespace-nowrap ${
        savedOnly ? 'bg-[#2445C8]/10 text-[#2445C8] font-semibold' : 'text-[#172033] hover:bg-[#EEF2F7]'
      }`}
    >
      {t('filters.savedTutors')}
      {savedCount > 0 && <span className="ml-1.5 tabular-nums text-[#545B70]">{savedCount}</span>}
    </button>
  );

  const plainSelect =
    'h-10 pl-3 pr-8 rounded-[8px] bg-transparent text-[15px] text-[#172033] hover:bg-[#EEF2F7] focus:outline-hidden focus-visible:ring-2 focus-visible:ring-[#2445C8]/30 cursor-pointer';
  const divider = <span className="hidden sm:block w-px h-6 bg-[#E3E8F0] shrink-0" aria-hidden="true" />;

  return (
    <section aria-labelledby="tutor-list-title" className="max-w-[1280px] w-full mx-auto px-4 sm:px-6 lg:px-8 pt-8 sm:pt-10">
      {/* Title row: what this list is, how many, and how it is sorted */}
      <div className="flex items-end justify-between gap-4 mb-4">
        <div>
          <h2 id="tutor-list-title" className="text-[22px] sm:text-2xl font-bold text-[#172033]">
            Khmer tutors
          </h2>
          <p className="text-[15px] text-[#545B70] mt-0.5" aria-live="polite">
            {count}
            {hasActiveFilters ? ' match your search' : ' available this week'}
          </p>
        </div>
        <label className="hidden sm:flex items-center gap-2 text-[15px] text-[#545B70]">
          Sort by
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="h-10 pl-3 pr-8 rounded-[10px] border border-[#DCE3EE] bg-white text-[15px] text-[#172033] focus:outline-hidden focus:ring-2 focus:ring-[#2445C8]/25 focus:border-[#2445C8] cursor-pointer"
          >
            {SORT_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>{o.label}</option>
            ))}
          </select>
        </label>
      </div>

      <div ref={sentinel} aria-hidden="true" />

      {/* The search bar: one calm container, pinned while you scroll the list */}
      <div className="sticky top-[64px] lg:top-[72px] z-30 -mx-4 sm:mx-0 px-4 sm:px-0 py-2 bg-[#F3F5F9]">
        <div
          role="search"
          className={`bg-white border rounded-[14px] p-1.5 flex items-center gap-1.5 transition-shadow ${
            stuck ? 'border-[#DCE3EE] shadow-[0_6px_20px_rgba(23,32,51,0.08)]' : 'border-[#DCE3EE]'
          }`}
        >
          <label className="relative flex-1 min-w-0">
            <span className="sr-only">Search tutors</span>
            <Search className="w-5 h-5 text-[#6B7287] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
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
              className="w-full h-11 pl-11 pr-10 rounded-[10px] bg-transparent text-[16px] text-[#172033] placeholder:text-[#6B7287] focus:outline-hidden focus:bg-[#F7F9FC]"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 rounded-full text-[#6B7287] hover:text-[#172033] hover:bg-[#EEF2F7] cursor-pointer"
                aria-label="Clear search"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </label>

          {/* Desktop and tablet: filters sit inside the same bar */}
          <div className="hidden sm:flex items-center gap-1 shrink-0">
            {divider}
            <select value={priceFilter} onChange={(e) => setPriceFilter(e.target.value)} className={plainSelect} aria-label="Price">
              {PRICE_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>{o.label}</option>
              ))}
            </select>
            {divider}
            <select value={timeFilter} onChange={(e) => setTimeFilter(e.target.value)} className={plainSelect} aria-label="Time of day, your time">
              {TIME_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>{o.label}</option>
              ))}
            </select>
            {divider}
            {savedButton}
          </div>

          {/* Phone: one button opens the filters */}
          <button
            type="button"
            onClick={() => setSheetOpen(true)}
            className="sm:hidden h-11 px-3.5 rounded-[10px] bg-[#EEF2F7] text-[15px] font-medium text-[#172033] cursor-pointer shrink-0"
          >
            Filters{hasActiveFilters ? ' (on)' : ''}
          </button>
        </div>

        {hasActiveFilters && (
          <div className="flex items-center gap-3 pt-2 text-[14px]">
            <button
              type="button"
              onClick={onResetFilters}
              className="text-[#2445C8] underline underline-offset-4 decoration-[#2445C8]/40 hover:decoration-[#2445C8] cursor-pointer"
            >
              {t('filters.reset')}
            </button>
          </div>
        )}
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
              { label: 'Time of day (your time)', value: timeFilter, set: setTimeFilter, options: TIME_OPTIONS },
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

            <label className="flex items-center gap-3 h-11 px-3 rounded-[10px] border border-[#DCE3EE] cursor-pointer">
              <input
                type="checkbox"
                checked={savedOnly}
                onChange={(e) => setSavedOnly(e.target.checked)}
                className="w-5 h-5 accent-[#2445C8]"
              />
              <span className="text-[15px] text-[#172033]">
                Only show saved tutors{savedCount > 0 ? ` (${savedCount})` : ''}
              </span>
            </label>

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
