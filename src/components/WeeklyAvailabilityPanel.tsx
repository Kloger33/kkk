import React from 'react';
import { Star, X } from 'lucide-react';
import { Tutor } from '../data/tutorsData';
import { useLanguage } from '../context/LanguageContext';
import { TutorAvatarContent } from './ui/TutorAvatar';
import { upcomingMoments, weekdayLabel, weekdayLong, dateLabel, timeLabel, timeZoneNote, phnomPenhHint, viewerTimeZone } from '../utils/time';

/** Minutes since midnight in the viewer's time zone, for sorting a day's times. */
const timeOfDay = (d: Date) => {
  const [h, m] = d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: viewerTimeZone() }).split(':');
  return (Number(h) % 24) * 60 + Number(m);
};

interface WeeklyAvailabilityPanelProps {
  tutor: Tutor | null;
  onBookSlot: (tutor: Tutor, day: string, slot: string) => void;
  onOpenFullProfile: (tutor: Tutor) => void;
  isMobileDrawerOpen?: boolean;
  onCloseMobileDrawer?: () => void;
}

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export const WeeklyAvailabilityPanel: React.FC<WeeklyAvailabilityPanelProps> = ({
  tutor,
  onBookSlot,
  onOpenFullProfile,
  isMobileDrawerOpen = false,
  onCloseMobileDrawer,
}) => {
  const { t } = useLanguage();

  if (!tutor) return null;

  // Each weekly slot as its next real moment, placed under the viewer's own weekday and time.
  const moments = upcomingMoments(tutor.availability, new Date(), tutor.booked ?? []);
  const getMomentsForDay = (day: string) =>
    moments
      .filter((m) => weekdayLabel(m.at) === day)
      .sort((a, b) => timeOfDay(a.at) - timeOfDay(b.at));

  const PanelBody = (
    <div className="bg-white border border-[#DCE3EE] rounded-[14px] p-5 space-y-4">
      {/* Header */}
      <div className="flex items-start justify-between gap-3 pb-3.5 border-b border-slate-100">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-11 h-11 rounded-full bg-[#EEF2F7] text-[#172033] font-semibold text-sm overflow-hidden flex items-center justify-center shrink-0">
            <TutorAvatarContent tutor={tutor} />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <h3 className="font-display font-medium text-base text-[#172033] truncate">
                {tutor.name}
              </h3>
              {tutor.reviewsCount > 0 && (
                <span className="inline-flex items-center gap-0.5 text-xs tabular-nums font-medium text-[#172033] shrink-0">
                  <Star className="w-3.5 h-3.5 text-[#F2B23A] fill-[#F2B23A]" />
                  {tutor.rating.toFixed(1)}
                </span>
              )}
            </div>
            <div className="text-[13px] text-[#545B70] flex items-center gap-1 truncate mt-0.5">
              <span className="truncate">{tutor.university}</span>
            </div>
          </div>
        </div>

        {onCloseMobileDrawer && (
          <button
            type="button"
            onClick={onCloseMobileDrawer}
            className="lg:hidden p-1.5 rounded-lg text-[#6B7287] hover:text-[#172033] hover:bg-slate-100 cursor-pointer"
            aria-label="Close availability preview"
          >
            <X className="w-5 h-5" />
          </button>
        )}
      </div>

      {/* Panel Title & Timezone */}
      <div className="flex items-center justify-between gap-2">
        <h4 className="text-base font-semibold text-[#172033]">{t('panel.title')}</h4>
        <span className="text-[13px] text-[#545B70]">{timeZoneNote()}</span>
      </div>

      <p className="text-[13px] text-[#545B70] -mt-2">{t('panel.clickSlot')}</p>

      {/* 7-Day Weekly Availability Grid */}
      <div className="grid grid-cols-7 gap-1.5">
        {WEEKDAYS.map((day) => {
          const dayMoments = getMomentsForDay(day);
          return (
            <div key={day} className="flex flex-col items-center gap-1.5 min-w-0">
              <div className="w-full text-center py-1 text-[13px] font-semibold text-[#172033]">
                {day}
              </div>

              <div className="w-full space-y-1 max-h-52 overflow-y-auto no-scrollbar">
                {dayMoments.length > 0 ? (
                  dayMoments.map((m) => {
                    const hint = phnomPenhHint(m.at);
                    const label = `Book ${weekdayLong(m.at)} ${dateLabel(m.at)} at ${timeLabel(m.at)}${hint ? ` (${hint})` : ''}`;
                    return (
                      <button
                        key={`${m.ppDay}-${m.ppSlot}`}
                        type="button"
                        onClick={() => onBookSlot(tutor, m.ppDay, m.ppSlot)}
                        title={label}
                        aria-label={label}
                        className="w-full min-h-[36px] px-1 rounded-[8px] bg-white hover:bg-[#2445C8] text-[#2445C8] hover:text-white border border-[#2445C8]/30 hover:border-[#2445C8] text-[13px] font-semibold tabular-nums transition-colors cursor-pointer text-center truncate focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#2445C8]"
                      >
                        {timeLabel(m.at)}
                      </button>
                    );
                  })
                ) : (
                  <div className="py-3 text-center text-xs text-[#9AA3B5]" aria-label="No open times">–</div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Pricing & Actions Footer */}
      <div className="pt-2 border-t border-slate-100 space-y-2.5">
        <p className="text-[13px] text-[#545B70]">
          Trial <strong className="tabular-nums text-[#172033]">${tutor.trialPrice}</strong> for 30 minutes, then{' '}
          <strong className="tabular-nums text-[#172033]">${tutor.hourlyRate}</strong> an hour.
        </p>

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => onBookSlot(tutor, tutor.availability[0]?.day || 'Mon', tutor.availability[0]?.slots[0] || '10:00 AM')}
            className="min-h-[44px] px-3 py-2 rounded-[10px] bg-[#2445C8] hover:bg-[#1c37a4] text-white text-[14px] font-semibold transition-colors cursor-pointer"
          >
            {t('card.bookTrial')} ${tutor.trialPrice}
          </button>

          <button
            type="button"
            onClick={() => onOpenFullProfile(tutor)}
            className="min-h-[44px] px-3 py-2 rounded-[10px] bg-white hover:bg-[#EEF2F7] text-[#172033] border border-[#DCE3EE] text-[14px] font-medium transition-colors cursor-pointer"
          >
            <span className="truncate">{t('panel.openFull')}</span>
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Sticky Side Panel */}
      <aside className="hidden lg:block lg:sticky lg:top-[160px]" aria-label="Selected Tutor Weekly Availability">
        {PanelBody}
      </aside>

      {/* Mobile / Tablet Preview Sheet when triggered */}
      {isMobileDrawerOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex items-end sm:items-center justify-center bg-[#172033]/60 backdrop-blur-xs p-0 sm:p-4">
          <div className="fixed inset-0" onClick={onCloseMobileDrawer} />
          <div className="relative z-10 w-full sm:max-w-md max-h-[90vh] overflow-y-auto rounded-t-3xl sm:rounded-[14px]">
            {PanelBody}
          </div>
        </div>
      )}
    </>
  );
};
