import React, { createContext, useContext, useEffect, useState } from 'react';

/**
 * Whether the site runs as a research prototype (server PROTOTYPE_MODE=true).
 * Read from /api/health so it can be switched on Vercel without a rebuild.
 */
const PrototypeContext = createContext<boolean>(false);

export const PrototypeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [isPrototype, setIsPrototype] = useState<boolean>(() => {
    try {
      return sessionStorage.getItem('kto_prototype') === '1';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    let alive = true;
    fetch('/api/health')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (!alive || !d) return;
        const on = d.prototype === true;
        setIsPrototype(on);
        try {
          sessionStorage.setItem('kto_prototype', on ? '1' : '0');
        } catch {
          /* storage unavailable: fine */
        }
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);

  return <PrototypeContext.Provider value={isPrototype}>{children}</PrototypeContext.Provider>;
};

export const usePrototype = () => useContext(PrototypeContext);

/** Sample accounts loaded in prototype mode. The passwords are public on purpose. */
export const DEMO_ACCOUNTS = {
  learner: { email: 'alex@expatphnompenh.com', password: 'StudentPass123!', label: 'Learner', who: 'Alex, an expat in Phnom Penh' },
  tutor: { email: 'bopha.seng@rupp.edu.kh', password: 'TutorPass123!', label: 'Tutor', who: 'Bopha, Year 3 at RUPP' },
  admin: { email: 'admin@khmertutors.com', password: 'AdminPass123!', label: 'Admin', who: 'Approves tutors' },
} as const;

export type DemoRole = keyof typeof DEMO_ACCOUNTS;
