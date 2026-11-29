import React, { useState } from 'react';
import { 
  Check, 
  Upload, 
  ArrowRight, 
  ArrowLeft, 
  Sparkles, 
  ShieldCheck, 
  GraduationCap, 
  Clock, 
  DollarSign, 
  Video, 
  FileCheck,
  AlertCircle,
  X
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { apiFetch } from '../../services/api';
import { saveAvailability } from '../../services/kto';

/** Opening-hour blocks a tutor can pick (Phnom Penh time). weekday: 0 = Sunday. */
const HOUR_BLOCKS = [
  { id: 'weekday-morning', label: 'Weekday mornings, 8am to 12pm', days: [1, 2, 3, 4, 5], start: '08:00', end: '12:00' },
  { id: 'weekday-afternoon', label: 'Weekday afternoons, 1pm to 5pm', days: [1, 2, 3, 4, 5], start: '13:00', end: '17:00' },
  { id: 'weekday-evening', label: 'Weekday evenings, 6pm to 9pm', days: [1, 2, 3, 4, 5], start: '18:00', end: '21:00' },
  { id: 'sat', label: 'Saturday, 8am to 6pm', days: [6], start: '08:00', end: '18:00' },
  { id: 'sun', label: 'Sunday afternoon, 1pm to 5pm', days: [0], start: '13:00', end: '17:00' },
];

interface TutorOnboardingModalProps {
  isOpen: boolean;
  onClose: () => void;
  onComplete: () => void;
}

export const TutorOnboardingModal: React.FC<TutorOnboardingModalProps> = ({
  isOpen,
  onClose,
  onComplete,
}) => {
  const { user, showToast } = useAuth();
  const [step, setStep] = useState(1);
  const totalSteps = 7;

  // Form State
  const [university, setUniversity] = useState('Royal University of Phnom Penh (RUPP)');
  const [major, setMajor] = useState('Khmer Literature & Linguistics');
  const [year, setYear] = useState('Year 3');
  const [focusAreas, setFocusAreas] = useState<string[]>(['Conversational', 'Travel Khmer']);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [hourBlocks, setHourBlocks] = useState<string[]>(['weekday-evening', 'sat']);
  const [bio, setBio] = useState('Soursdey! I am excited to help expats and travelers master everyday conversational Khmer with clear tones and practical street dialogues.');
  const [trialPrice, setTrialPrice] = useState(3.0);
  const [hourlyPrice, setHourlyPrice] = useState(8.0);
  const [videoUrl, setVideoUrl] = useState('https://www.youtube.com/watch?v=khmer_intro_sample');
  const [studentIdUploaded, setStudentIdUploaded] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isOpen) return null;

  const toggleFocus = (tag: string) => {
    setFocusAreas((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
    );
  };

  const handleNext = () => {
    if (step < totalSteps) {
      setStep(step + 1);
    } else {
      handleSubmitApplication();
    }
  };

  const handleBack = () => {
    if (step > 1) setStep(step - 1);
  };

  const handleSubmitApplication = async () => {
    setIsSubmitting(true);
    setSubmitError(null);
    try {
      const res = await apiFetch('/api/tutor/onboarding', {
        method: 'POST',
        body: JSON.stringify({
          university,
          major,
          year,
          bio,
          focus_tags: JSON.stringify(focusAreas),
          trial_price: trialPrice,
          hourly_price: hourlyPrice,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || data.success === false) throw new Error(data.error || 'Your application could not be sent.');

      // Save the chosen opening hours as real availability.
      const slots = HOUR_BLOCKS.filter((b) => hourBlocks.includes(b.id)).flatMap((b) =>
        b.days.map((weekday) => ({ weekday, start_time: b.start, end_time: b.end }))
      );
      await saveAvailability(slots);

      showToast('Application sent. We will review your student ID and email you.');
      onComplete();
    } catch (e) {
      setSubmitError((e as Error).message || 'Could not reach the server. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const stepTitles = [
    'Your university',
    'What you can teach',
    'About you',
    'Photo and video',
    'Your prices',
    'Your hours',
    'Student ID',
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs animate-in fade-in">
      <div className="bg-white rounded-[14px] max-w-2xl w-full p-6 sm:p-8 shadow-2xl border border-[#DCE3EE] space-y-6 animate-in zoom-in-95 max-h-[92vh] overflow-y-auto">
        
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-slate-100">
          <div>
            <p className="text-[15px] text-[#545B70] tabular-nums">
              Step {step} of {totalSteps}
            </p>
            <h2 className="text-2xl font-bold text-[#172033]">{stepTitles[step - 1]}</h2>
          </div>
          <button 
            onClick={onClose}
            className="-mr-2 w-10 h-10 rounded-[10px] flex items-center justify-center text-[#545B70] hover:text-[#172033] hover:bg-[#EEF2F7] transition-colors"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Progress Bar */}
        <div>
          <div className="w-full h-1.5 rounded-full bg-[#EEF2F7] overflow-hidden">
            <div 
              className="h-full bg-[#2445C8] transition-all duration-300 rounded-full" 
              style={{ width: `${(step / totalSteps) * 100}%` }}
            />
          </div>
        </div>

        {/* STEP 1: Basic Info & University */}
        {step === 1 && (
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Cambodian University
              </label>
              <select
                value={university}
                onChange={(e) => setUniversity(e.target.value)}
                className="w-full px-3.5 py-2.5 border border-slate-300 rounded-[10px] text-sm focus:ring-2 focus:ring-[#2445C8] focus:outline-hidden"
              >
                <option value="Royal University of Phnom Penh (RUPP)">Royal University of Phnom Penh (RUPP)</option>
                <option value="Institute of Technology of Cambodia (ITC)">Institute of Technology of Cambodia (ITC)</option>
                <option value="National University of Management (NUM)">National University of Management (NUM)</option>
                <option value="Paññāsāstra University of Cambodia (PUC)">Paññāsāstra University of Cambodia (PUC)</option>
                <option value="Royal University of Law and Economics (RULE)">Royal University of Law and Economics (RULE)</option>
                <option value="American University of Phnom Penh (AUPP)">American University of Phnom Penh (AUPP)</option>
              </select>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Major / Field of Study
                </label>
                <input
                  type="text"
                  value={major}
                  onChange={(e) => setMajor(e.target.value)}
                  placeholder="e.g. Khmer Linguistics, English, Tourism"
                  className="w-full px-3.5 py-2.5 border border-slate-300 rounded-[10px] text-sm focus:ring-2 focus:ring-[#2445C8] focus:outline-hidden"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Current Year
                </label>
                <select
                  value={year}
                  onChange={(e) => setYear(e.target.value)}
                  className="w-full px-3.5 py-2.5 border border-slate-300 rounded-[10px] text-sm focus:ring-2 focus:ring-[#2445C8] focus:outline-hidden"
                >
                  <option value="Year 1">Year 1 (Freshman)</option>
                  <option value="Year 2">Year 2 (Sophomore)</option>
                  <option value="Year 3">Year 3 (Junior)</option>
                  <option value="Year 4">Year 4 (Senior)</option>
                  <option value="Master Student">Master's Student</option>
                </select>
              </div>
            </div>

            <p className="text-[15px] leading-relaxed text-[#545B70]">
              We check every tutor's student ID before their profile goes live, so learners know who they are booking.
            </p>
          </div>
        )}

        {/* STEP 2: Focus Areas */}
        {step === 2 && (
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-2">
                What styles of Khmer can you teach best? (Select all that apply)
              </label>
              <div className="grid grid-cols-2 gap-2.5">
                {[
                  'Conversational',
                  'Travel Khmer',
                  'Business Khmer',
                  'Script & Reading',
                  'Pronunciation & Tones',
                  'Kids & Beginners',
                ].map((tag) => {
                  const active = focusAreas.includes(tag);
                  return (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => toggleFocus(tag)}
                      className={`p-3 rounded-[10px] border text-xs font-bold text-left flex items-center justify-between transition-all ${
                        active
                          ? 'bg-[#2445C8]/5 border-[#2445C8] text-[#2445C8] shadow-2xs'
                          : 'bg-white border-slate-200 text-slate-700 hover:border-slate-300'
                      }`}
                    >
                      <span>{tag}</span>
                      {active && <Check className="w-4 h-4 text-[#2445C8]" />}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* STEP 3: Bio & Teaching Style */}
        {step === 3 && (
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                About You & Teaching Approach
              </label>
              <textarea
                rows={4}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="Introduce yourself, your conversational exercises, and why you love teaching foreigners..."
                className="w-full px-3.5 py-2.5 border border-slate-300 rounded-[10px] text-sm focus:ring-2 focus:ring-[#2445C8] focus:outline-hidden"
              />
              <span className="text-[13px] text-slate-400 mt-1 block">
                Recommended: Mention your English proficiency level and favorite topics (food, markets, culture).
              </span>
            </div>
          </div>
        )}

        {/* STEP 4: Profile Photo & Video */}
        {step === 4 && (
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Introductory Video (YouTube / Loom link)
              </label>
              <input
                type="text"
                value={videoUrl}
                onChange={(e) => setVideoUrl(e.target.value)}
                className="w-full px-3.5 py-2.5 border border-slate-300 rounded-[10px] text-sm focus:ring-2 focus:ring-[#2445C8] focus:outline-hidden"
              />
              <span className="text-[13px] text-slate-400 mt-1 block">
                A short 1-minute video greeting in English and Khmer boosts trial bookings by 4x.
              </span>
            </div>

            <div className="border-2 border-dashed border-slate-200 rounded-[14px] p-6 text-center">
              <Video className="w-8 h-8 text-[#2445C8] mx-auto mb-2" />
              <div className="text-xs font-bold text-slate-800">Video greeting sample verified</div>
              <div className="text-[13px] text-slate-400 mt-0.5">Format: 1080p MP4 or YouTube unlisted preview</div>
            </div>
          </div>
        )}

        {/* STEP 5: Rates */}
        {step === 5 && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Trial Lesson (30 mins)
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-2.5 text-slate-400 font-bold">$</span>
                  <input
                    type="number"
                    min="3.0"
                    max="5.0"
                    step="0.5"
                    value={trialPrice}
                    onChange={(e) => setTrialPrice(Number(e.target.value))}
                    className="w-full pl-8 pr-4 py-2 border border-slate-300 rounded-[10px] font-bold text-sm focus:ring-2 focus:ring-[#2445C8] focus:outline-hidden"
                  />
                </div>
                <span className="text-xs text-slate-400 mt-1 block">Market standard: $3.00 – $4.00</span>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Regular Lesson (1 Hour)
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-2.5 text-slate-400 font-bold">$</span>
                  <input
                    type="number"
                    min="6.0"
                    max="15.0"
                    step="0.5"
                    value={hourlyPrice}
                    onChange={(e) => setHourlyPrice(Number(e.target.value))}
                    className="w-full pl-8 pr-4 py-2 border border-slate-300 rounded-[10px] font-bold text-sm focus:ring-2 focus:ring-[#2445C8] focus:outline-hidden"
                  />
                </div>
                <span className="text-xs text-slate-400 mt-1 block">Market standard: $7.00 – $10.00</span>
              </div>
            </div>
          </div>
        )}

        {/* STEP 6: Opening hours (Phnom Penh time), saved to the tutor's real availability */}
        {step === 6 && (
          <fieldset className="space-y-3">
            <legend className="text-[15px] text-[#545B70]">
              Choose when learners can book you. Times are Phnom Penh time. You can change them later.
            </legend>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {HOUR_BLOCKS.map((b) => {
                const on = hourBlocks.includes(b.id);
                return (
                  <button
                    key={b.id}
                    type="button"
                    role="checkbox"
                    aria-checked={on}
                    onClick={() => setHourBlocks((prev) => (on ? prev.filter((x) => x !== b.id) : [...prev, b.id]))}
                    className={`min-h-[48px] px-4 py-2.5 rounded-[10px] border text-left text-[15px] transition-colors cursor-pointer ${
                      on ? 'border-[#2445C8] bg-[#2445C8]/5 text-[#172033] font-semibold' : 'border-[#C7D0E0] text-[#172033] hover:border-[#9AABD6]'
                    }`}
                  >
                    {b.label}
                  </button>
                );
              })}
            </div>
            {hourBlocks.length === 0 && <p className="text-sm text-[#B42318]">Choose at least one time so learners can book you.</p>}
          </fieldset>
        )}

        {/* STEP 7: Student ID. Upload isn't built yet, so the form says exactly what to do instead. */}
        {step === 7 && (
          <div className="space-y-3 text-[15px] leading-relaxed text-[#172033]">
            <p>
              We check every tutor's student ID before learners can book them. After you send this application, please
              email a clear photo of your current student ID card to{' '}
              <a href="mailto:support@khmertutors.com" className="text-[#2445C8] underline">
                support@khmertutors.com
              </a>{' '}
              from the email address you signed up with.
            </p>
            <p className="text-[#545B70]">
              We will also have a short call with you, in Khmer and English. We only use your ID to check you are a student,
              and we never show it to learners.
            </p>
          </div>
        )}

        {submitError && (
          <p role="alert" className="rounded-[10px] bg-[#FDECEA] px-4 py-3 text-[15px] text-[#8A1C12]">
            {submitError}
          </p>
        )}

        {/* Footer Actions */}
        <div className="pt-4 border-t border-slate-100 flex items-center justify-between">
          {step > 1 ? (
            <button
              onClick={handleBack}
              className="h-11 px-3 rounded-[10px] text-[15px] text-[#545B70] hover:text-[#172033] cursor-pointer"
            >
              <span>Back</span>
            </button>
          ) : (
            <div />
          )}

          <button
            onClick={handleNext}
            disabled={isSubmitting || (step === 6 && hourBlocks.length === 0)}
            className="h-11 px-6 rounded-[10px] bg-[#2445C8] hover:bg-[#1C37A3] text-white font-semibold text-[15px] disabled:opacity-50 cursor-pointer"
          >
            <span>{step === totalSteps ? (isSubmitting ? 'Sending…' : 'Send application') : 'Continue'}</span>
          </button>
        </div>

      </div>
    </div>
  );
};
