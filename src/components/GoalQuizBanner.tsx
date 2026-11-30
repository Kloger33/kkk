import React from 'react';

import { GoalPreference } from './GoalSelectionModal';
import { BriefcaseIcon, FamilyHomeIcon, KhmerNotebookIcon, TukTukIcon } from './ui/KhmerIcons';

const GoalIcon: Record<string, React.FC<{ className?: string }>> = {
  career: BriefcaseIcon,
  kids: FamilyHomeIcon,
  exams: KhmerNotebookIcon,
  travel: TukTukIcon,
};

interface GoalQuizBannerProps {
  userGoal: GoalPreference | null;
  onOpenGoalModal: () => void;
  onClearGoal: () => void;
  onSelectQuickGoal?: (
    title: string,
    focus: 'Conversational' | 'Business Khmer' | 'Script & Reading' | 'Travel Khmer'
  ) => void;
  selectedFocus?: string;
  onShowAll?: () => void;
}

export const GoalQuizBanner: React.FC<GoalQuizBannerProps> = ({
  userGoal,
  onOpenGoalModal,
  onClearGoal,
  onSelectQuickGoal,
  selectedFocus,
  onShowAll,
}) => {
  const goalCards = [
    {
      id: 'career',
      title: 'Work',
      desc: 'Meetings, NGOs and the office',
      focus: 'Business Khmer' as const,
    },
    {
      id: 'kids',
      title: 'Family',
      desc: 'In-laws, children and heritage',
      focus: 'Conversational' as const,
    },
    {
      id: 'exams',
      title: 'Reading and writing',
      desc: 'The Khmer script, step by step',
      focus: 'Script & Reading' as const,
    },
    {
      id: 'travel',
      title: 'Daily life',
      desc: 'Tuk-tuks, markets and food',
      focus: 'Travel Khmer' as const,
    },
  ];

  return (
    <div className="max-w-[1280px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-6">
      {!userGoal ? (
        <section aria-labelledby="goal-heading" className="pt-4 sm:pt-6">
          <div className="flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-2">
            <h2 id="goal-heading" className="text-2xl font-bold text-[#172033]">
              What do you need Khmer for?
            </h2>
            <button
              onClick={onOpenGoalModal}
              className="self-start text-[15px] font-medium text-[#172033] underline decoration-[#2445C8]/40 underline-offset-4 hover:decoration-[#2445C8] cursor-pointer"
            >
              Not sure? Answer three questions
            </button>
          </div>
          <p className="mt-1 text-[15px] text-[#545B70]">
            Pick one and we show the tutors who teach it.
            {selectedFocus && selectedFocus !== 'All Focuses' && onShowAll && (
              <>
                {' '}
                <button
                  onClick={onShowAll}
                  className="text-[#2445C8] underline underline-offset-4 decoration-[#2445C8]/40 hover:decoration-[#2445C8] cursor-pointer"
                >
                  Show all tutors
                </button>
              </>
            )}
          </p>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3 mt-5">
            {goalCards.map((item) => {
              const active = selectedFocus === item.focus;
              return (
              <button
                key={item.id}
                aria-pressed={active}
                onClick={() => {
                  if (active && onShowAll) {
                    onShowAll();
                  } else if (onSelectQuickGoal) {
                    onSelectQuickGoal(item.title, item.focus);
                  } else {
                    onOpenGoalModal();
                  }
                }}
                className={`min-h-[44px] px-4 py-3.5 rounded-[10px] border text-left transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#2445C8]/6 border-[#2445C8] shadow-[inset_0_0_0_1px_#2445C8]'
                    : 'bg-white border-[#DCE3EE] hover:border-[#2445C8]'
                }`}
              >
                <span className="flex items-center gap-3">
                  {GoalIcon[item.id] && React.createElement(GoalIcon[item.id], { className: 'w-10 h-10 sm:w-11 sm:h-11 shrink-0' })}
                  <span className="min-w-0">
                    <span className="block text-base font-semibold text-[#172033]">{item.title}</span>
                    <span className="hidden sm:block text-sm text-[#545B70] mt-0.5">{item.desc}</span>
                  </span>
                </span>
              </button>
              );
            })}
          </div>
        </section>
      ) : (
        <div className="pt-4 sm:pt-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <p className="text-[16px] text-[#172033]">
            You want Khmer for <strong className="font-semibold">{userGoal.title.toLowerCase()}</strong>
            {userGoal.level ? `, level ${userGoal.level.toLowerCase()}` : ''}. Below are the tutors who teach{' '}
            {userGoal.suggestedFocus.toLowerCase()}.
          </p>
          <div className="flex items-center gap-4 shrink-0 text-[15px]">
            <button onClick={onOpenGoalModal} className="text-[#2445C8] underline underline-offset-4 decoration-[#2445C8]/40 hover:decoration-[#2445C8] cursor-pointer">
              Change
            </button>
            <button onClick={onClearGoal} className="text-[#545B70] underline underline-offset-4 decoration-[#545B70]/40 hover:decoration-[#545B70] cursor-pointer">
              Show all tutors
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
