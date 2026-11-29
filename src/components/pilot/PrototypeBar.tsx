import React from 'react';
import { DEMO_ACCOUNTS, DemoRole } from '../../context/PrototypeContext';

interface PrototypeBarProps {
  signedInAs: { name: string; roleLabel: string } | null;
  busyRole: DemoRole | null;
  onTryAs: (role: DemoRole) => void;
  onLogout: () => void;
  onOpenFeedback: () => void;
}

/**
 * The strip at the very top of the research prototype. It says plainly that everything is sample data,
 * and lets a tester jump straight into each side of the marketplace.
 */
export const PrototypeBar: React.FC<PrototypeBarProps> = ({ signedInAs, busyRole, onTryAs, onLogout, onOpenFeedback }) => {
  const roles: DemoRole[] = ['learner', 'tutor', 'admin'];
  const article: Record<DemoRole, string> = { learner: 'a learner', tutor: 'a tutor', admin: 'an admin' };

  return (
    <div className="bg-[#172033] text-white text-[14px] relative z-50">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-2.5 flex flex-col md:flex-row md:items-center gap-2 md:gap-5">
        <p className="text-slate-200 leading-snug">
          <strong className="text-white font-semibold">Research prototype.</strong>{' '}
          <span className="hidden sm:inline">Tutors, learners and payments are samples. Nothing is charged.</span>
          <span className="sm:hidden">Sample data. Nothing is charged.</span>
        </p>

        <div className="md:ml-auto flex flex-wrap items-center gap-2">
          {signedInAs ? (
            <>
              <span className="text-slate-200">
                Viewing as <strong className="text-white font-semibold">{signedInAs.name}</strong> ({signedInAs.roleLabel})
              </span>
              <button
                onClick={onLogout}
                className="h-8 px-3 rounded-[8px] border border-white/30 text-white hover:bg-white/10 cursor-pointer"
              >
                Switch view
              </button>
            </>
          ) : (
            <>
              <span className="text-slate-200">Try it as</span>
              {roles.map((r) => (
                <button
                  key={r}
                  onClick={() => onTryAs(r)}
                  disabled={busyRole !== null}
                  title={DEMO_ACCOUNTS[r].who}
                  className="h-8 px-3 rounded-[8px] bg-white text-[#172033] font-semibold hover:bg-[#E3E9FF] disabled:opacity-60 cursor-pointer"
                >
                  {busyRole === r ? 'Opening…' : article[r]}
                </button>
              ))}
            </>
          )}
          <button
            onClick={onOpenFeedback}
            className="h-8 px-2 text-white underline underline-offset-2 decoration-white/50 hover:decoration-white cursor-pointer"
          >
            Send feedback
          </button>
        </div>
      </div>
    </div>
  );
};
