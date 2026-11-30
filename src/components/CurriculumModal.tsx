import React, { useState } from 'react';
import { STARTER_CURRICULUM } from '../data/tutorsData';
import { playNativeKhmerAudio, stopNativeAudio } from '../utils/khmerAudio';
import { Volume2, Square } from 'lucide-react';
import {
  SampeahIcon,
  TukTukIcon,
  MarketBasketIcon,
  NoodleBowlIcon,
  HelpBubbleIcon,
  PhoneChatIcon,
} from './ui/KhmerIcons';

/** One drawing per lesson, showing the situation the lesson is about. */
const ModuleIcon: Record<string, React.FC<{ className?: string }>> = {
  'mod-1': SampeahIcon,
  'mod-2': TukTukIcon,
  'mod-3': MarketBasketIcon,
  'mod-4': NoodleBowlIcon,
  'mod-5': HelpBubbleIcon,
  'mod-6': PhoneChatIcon,
};

interface CurriculumModalProps {
  onSelectPracticeModule: (moduleName: string) => void;
  onOpenPdf: () => void;
}

/**
 * The starter curriculum: six short units, each a handful of phrases with a tutor's note.
 * Written the way our Cambodian tutors explain things in a first lesson.
 */
export const CurriculumModal: React.FC<CurriculumModalProps> = ({ onSelectPracticeModule }) => {
  const [selectedModuleId, setSelectedModuleId] = useState<string>('mod-1');
  const [playingPhrase, setPlayingPhrase] = useState<string | null>(null);
  const [slow, setSlow] = useState(false);

  const activeModule = STARTER_CURRICULUM.find((m) => m.id === selectedModuleId) || STARTER_CURRICULUM[0];

  const handlePlayAudio = (khmer: string, audioUrl: string) => {
    if (!audioUrl) return;
    if (playingPhrase === khmer) {
      stopNativeAudio();
      setPlayingPhrase(null);
      return;
    }
    setPlayingPhrase(khmer);
    playNativeKhmerAudio(
      audioUrl,
      slow ? 0.8 : 1.0,
      () => setPlayingPhrase(khmer),
      () => setPlayingPhrase(null)
    );
  };

  const selectModule = (id: string) => {
    stopNativeAudio();
    setPlayingPhrase(null);
    setSelectedModuleId(id);
  };

  return (
    <div className="max-w-[1200px] mx-auto px-5 sm:px-8 py-10 sm:py-14">
      {/* Intro, in a tutor's voice */}
      <header className="max-w-[62ch]">
        <h1 className="text-[32px] sm:text-[40px] font-bold text-[#172033] leading-tight">Your first Khmer lessons</h1>
        <p className="mt-3 text-lg leading-relaxed text-[#545B70]">
          These are the phrases we teach first, in the order we teach them. Each one comes with a short note from us
          about how Cambodians really use it. Learn a few here, then practise them out loud with your tutor.
        </p>
      </header>

      <div className="mt-10 grid grid-cols-1 lg:grid-cols-[260px_1fr] gap-8 lg:gap-12 items-start">
        {/* Units: a real sequence, so they are numbered */}
        <nav aria-label="Lessons" className="min-w-0 lg:sticky lg:top-24">
          <ol className="flex lg:flex-col gap-2 overflow-x-auto no-scrollbar -mx-5 px-5 lg:mx-0 lg:px-0">
            {STARTER_CURRICULUM.map((mod, i) => {
              const active = selectedModuleId === mod.id;
              return (
                <li key={mod.id} className="shrink-0">
                  <button
                    onClick={() => selectModule(mod.id)}
                    aria-current={active ? 'true' : undefined}
                    className={`w-full text-left px-4 py-3 rounded-[10px] border transition-colors cursor-pointer whitespace-nowrap lg:whitespace-normal ${
                      active
                        ? 'border-[#2445C8] bg-[#2445C8]/5 text-[#172033]'
                        : 'border-[#DCE3EE] bg-white text-[#172033] hover:border-[#9AABD6]'
                    }`}
                  >
                    <span className="flex items-center gap-3">
                      {ModuleIcon[mod.id] && React.createElement(ModuleIcon[mod.id], { className: 'w-9 h-9 shrink-0' })}
                      <span>
                        <span className="text-sm text-[#545B70] tabular-nums">Lesson {i + 1}</span>
                        <span className="block text-[15px] font-semibold">{mod.title}</span>
                      </span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ol>
        </nav>

        {/* The active lesson */}
        <section aria-labelledby="lesson-title" className="min-w-0">
          <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 pb-6 border-b border-[#E6EBF3]">
            <div className="max-w-[60ch]">
              {ModuleIcon[activeModule.id] &&
                React.createElement(ModuleIcon[activeModule.id], { className: 'w-16 h-16 mb-3 -ml-1' })}
              <h2 id="lesson-title" className="text-2xl sm:text-[28px] font-bold text-[#172033]">
                {activeModule.title}
              </h2>
              <p className="mt-2 text-[16px] leading-relaxed text-[#545B70]">{activeModule.objective}</p>
            </div>
            <label className="flex items-center gap-2 text-[15px] text-[#172033] cursor-pointer select-none shrink-0">
              <input
                type="checkbox"
                checked={slow}
                onChange={(e) => setSlow(e.target.checked)}
                className="w-4 h-4 accent-[#2445C8]"
              />
              Play slower
            </label>
          </div>

          <ul className="divide-y divide-[#E6EBF3]">
            {activeModule.phrases.map((phrase) => {
              const isPlaying = playingPhrase === phrase.khmer;
              const hasAudio = Boolean(phrase.audioUrl);
              return (
                <li key={phrase.khmer} className="py-6 grid sm:grid-cols-[1fr_auto] gap-x-6 gap-y-3">
                  <div>
                    <p lang="km" className="text-[26px] sm:text-[30px] font-semibold text-[#172033] leading-[1.6]">
                      {phrase.khmer}
                    </p>
                    <p className="text-[17px] text-[#172033]">
                      {phrase.english}{' '}
                      <span className="italic text-[#545B70]">({phrase.phonetic})</span>
                    </p>
                    {phrase.culturalNote && (
                      <p className="mt-3 text-[15px] leading-relaxed text-[#3D4458] max-w-[62ch] pl-4 border-l-2 border-[#C8D3F0]">
                        {phrase.culturalNote}
                      </p>
                    )}
                  </div>

                  {hasAudio ? (
                    <button
                      onClick={() => handlePlayAudio(phrase.khmer, phrase.audioUrl)}
                      aria-label={isPlaying ? `Stop ${phrase.english}` : `Listen to ${phrase.english}`}
                      className={`self-start h-11 px-4 rounded-[10px] border text-[15px] font-medium inline-flex items-center gap-2 transition-colors cursor-pointer ${
                        isPlaying
                          ? 'border-[#2445C8] bg-[#2445C8] text-white'
                          : 'border-[#DCE3EE] bg-white text-[#172033] hover:border-[#9AABD6]'
                      }`}
                    >
                      {isPlaying ? <Square className="w-4 h-4 fill-current" /> : <Volume2 className="w-4 h-4" />}
                      {isPlaying ? 'Stop' : 'Listen'}
                    </button>
                  ) : (
                    <span className="self-start text-sm text-[#545B70]">Recording coming soon</span>
                  )}
                </li>
              );
            })}
          </ul>

          <div className="mt-8 rounded-[14px] bg-[#EEF2F7] px-6 py-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <p className="text-[16px] text-[#172033] max-w-[52ch]">
              Reading is a start. Saying it out loud, with someone who corrects you kindly, is how it sticks.
            </p>
            <button
              onClick={() => onSelectPracticeModule(activeModule.title)}
              className="h-12 px-6 rounded-[10px] bg-[#2445C8] hover:bg-[#1C37A3] text-white text-base font-semibold transition-colors cursor-pointer shrink-0"
            >
              Practise with a tutor
            </button>
          </div>
        </section>
      </div>
    </div>
  );
};
