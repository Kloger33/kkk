import React from 'react';
import { X } from 'lucide-react';

/** Plain-language details of what the pilot records. Opened from the top bar or the footer. */
export const PrivacyDetailsModal: React.FC<{ onClose: () => void }> = ({ onClose }) => (
  <div
    className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-[#172033]/60"
    role="dialog"
    aria-modal="true"
    aria-labelledby="privacy-title"
    onClick={onClose}
  >
    <div
      className="bg-white rounded-[14px] max-w-lg w-full p-6 sm:p-7 text-[#172033] max-h-[85vh] overflow-y-auto"
      onClick={(e) => e.stopPropagation()}
    >
      <div className="flex items-start justify-between gap-4">
        <h3 id="privacy-title" className="text-xl font-bold">What we record during the pilot</h3>
        <button onClick={onClose} className="p-2 -m-2 text-[#545B70] hover:text-[#172033] cursor-pointer" aria-label="Close">
          <X className="w-5 h-5" />
        </button>
      </div>

      <div className="mt-4 space-y-4 text-[15px] leading-relaxed text-[#545B70]">
        <p>
          KhmerTutors Online is a small test with invited learners and Cambodian university students. To see what
          works, we keep a simple record of:
        </p>
        <ul className="list-disc pl-5 space-y-1.5">
          <li>which pages are opened, and when someone signs up or books a lesson</li>
          <li>the feedback and lesson ratings you send us</li>
          <li>your browser and screen size, so we can fix layout problems</li>
        </ul>
        <p>
          Payments are simulated with pilot credit, so no card details are ever asked for or stored.
        </p>
        <p>
          To see or delete what we hold about you, email{' '}
          <a href="mailto:support@khmertutors.com" className="text-[#2445C8] underline underline-offset-2">
            support@khmertutors.com
          </a>
          .
        </p>
      </div>

      <button
        onClick={onClose}
        className="mt-6 h-11 px-5 rounded-[10px] bg-[#2445C8] hover:bg-[#1c37a4] text-white text-[15px] font-semibold cursor-pointer"
      >
        Close
      </button>
    </div>
  </div>
);
