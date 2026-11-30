/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo, useEffect, useCallback } from 'react';
import { PreplyNavbar } from './components/PreplyNavbar';
import { PreplyFilters } from './components/PreplyFilters';
import { tutorMatches } from './utils/search';
import { SampeahIcon, FamilyHomeIcon, LotusSearchIcon } from './components/ui/KhmerIcons';
import { slotInstant, viewerTimeZone } from './utils/time';

const viewerHour = (d: Date) =>
  Number(d.toLocaleTimeString('en-GB', { hour: '2-digit', hour12: false, timeZone: viewerTimeZone() }).slice(0, 2)) % 24;
import { PreplyTutorCard } from './components/PreplyTutorCard';
import { BookingModal } from './components/BookingModal';
import { TutorProfileModal } from './components/TutorProfileModal';
import { ChatModal } from './components/ChatModal';
import { CurriculumModal } from './components/CurriculumModal';
import { MyLessonsView } from './components/MyLessonsView';
import { TutorHomeView } from './components/tutor/TutorHomeView';
import { StudentDashboardView } from './components/student/StudentDashboardView';
import { TutorOnboardingModal } from './components/tutor/TutorOnboardingModal';
import { AdminPortalView } from './components/admin/AdminPortalView';
import { TeachLandingView } from './components/public/TeachLandingView';
import { AuthModal } from './components/auth/AuthModal';
import { ForbiddenView } from './components/auth/ForbiddenView';
import { PdfViewerModal } from './components/PdfViewerModal';
import { ApiConsoleModal } from './components/ApiConsoleModal';
import { GoalSelectionModal, GoalPreference } from './components/GoalSelectionModal';
import { FindTutorsHero } from './components/FindTutorsHero';
import { GoalQuizBanner } from './components/GoalQuizBanner';
import { PlacesSection } from './components/PlacesSection';
import { WeeklyAvailabilityPanel } from './components/WeeklyAvailabilityPanel';
import { DevRoleSwitcher } from './components/DevRoleSwitcher';
import { PilotTopBanner } from './components/pilot/PilotTopBanner';
import { PilotFeedbackModal } from './components/pilot/PilotFeedbackModal';
import { PilotMicroSurveyModal, SurveyKind } from './components/pilot/PilotMicroSurveyModal';
import { PrivacyDetailsModal } from './components/pilot/PilotConsentNotice';
import { useAuth } from './context/AuthContext';
import { useLanguage } from './context/LanguageContext';
import {
  INITIAL_MESSAGES,
  Tutor,
  Booking,
  MessageThread,
} from './data/tutorsData';
import { Check, Sparkles, Mail, X, Heart } from 'lucide-react';
import { fetchTutors, fetchStudentLessons, fetchThreads, Lesson } from './services/kto';
import { usePrototype, DEMO_ACCOUNTS, DemoRole } from './context/PrototypeContext';
import { PrototypeBar } from './components/pilot/PrototypeBar';

export default function App() {
  const { user, isAuthenticated, activeRole, setActiveRole, toastDetail, showToast, dismissToast, refreshUser, login, logout } =
    useAuth();
  const { t } = useLanguage();
  const isPrototype = usePrototype();
  const [demoBusy, setDemoBusy] = useState<DemoRole | null>(null);

  /** Research prototype: log in as a sample account and open the matching page. */
  const handleTryAs = async (role: DemoRole) => {
    setDemoBusy(role);
    const account = DEMO_ACCOUNTS[role];
    const res = await login(account.email, account.password);
    setDemoBusy(null);
    if (!res.success) {
      showToast(res.error || 'Could not open the sample account. Please try again.');
      return;
    }
    setIsAuthModalOpen(false);
    if (role === 'learner') {
      setActiveRole('STUDENT');
      setActiveView('browse');
    } else if (role === 'tutor') {
      setActiveRole('TUTOR');
      setActiveView('tutor-dashboard');
    } else {
      setActiveRole('ADMIN');
      setActiveView('admin-portal');
    }
    window.scrollTo({ top: 0 });
  };

  // Navigation View State
  const [activeView, setActiveView] = useState<
    'browse' | 'lessons' | 'curriculum' | 'tutor-dashboard' | 'student-dashboard' | 'admin-portal' | 'teach'
  >('browse');
  const [tutorSubTab, setTutorSubTab] = useState<'overview' | 'schedule' | 'lessons' | 'students' | 'earnings'>(
    'overview'
  );

  // Filter States
  const [selectedFocus, setSelectedFocus] = useState<string>('All Focuses');
  const [priceFilter, setPriceFilter] = useState<string>('all');
  const [timeFilter, setTimeFilter] = useState<string>('all');
  const [superTutorOnly, setSuperTutorOnly] = useState<boolean>(false);
  const [isPrivacyOpen, setIsPrivacyOpen] = useState(false);
  const [savedOnly, setSavedOnly] = useState<boolean>(false);
  const [savedTutorIds, setSavedTutorIds] = useState<string[]>([]);
  const [sortBy, setSortBy] = useState<string>('rating');
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Interactive Data States
  // Tutors and lessons come from the backend (/api); nothing here is sample data.
  const [tutors, setTutors] = useState<Tutor[]>([]);
  const [tutorsState, setTutorsState] = useState<'loading' | 'ready' | 'error'>('loading');
  const [lessons, setLessons] = useState<Lesson[]>([]);
  const [lessonsState, setLessonsState] = useState<'idle' | 'loading' | 'ready' | 'error'>('idle');

  const loadTutors = useCallback(async () => {
    try {
      const list = await fetchTutors();
      setTutors(list);
      setTutorsState('ready');
    } catch {
      setTutorsState('error');
    }
  }, []);

  const isStudent = Boolean(user?.roles.includes('STUDENT'));
  const loadLessons = useCallback(async () => {
    if (!isStudent) {
      setLessons([]);
      setLessonsState('idle');
      return;
    }
    setLessonsState((s) => (s === 'ready' ? s : 'loading'));
    try {
      const { lessons: list } = await fetchStudentLessons();
      setLessons(list);
      setLessonsState('ready');
    } catch {
      setLessonsState('error');
    }
  }, [isStudent]);

  useEffect(() => {
    void loadTutors();
  }, [loadTutors]);
  useEffect(() => {
    void loadLessons();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isStudent, user?.id]);

  const upcomingLessons = lessons.filter((l) => l.status === 'Upcoming');
  const [tutorHomeKey, setTutorHomeKey] = useState(0);

  // Pilot Feedback & Survey States
  const [isFeedbackOpen, setIsFeedbackOpen] = useState(false);
  const [isSurveyOpen, setIsSurveyOpen] = useState(false);
  const [activeSurveyKind, setActiveSurveyKind] = useState<SurveyKind>('booking_ease');
  const [surveyTutorName, setSurveyTutorName] = useState<string>('your tutor');

  // Modals & Availability Side Panel State
  const [bookingTutor, setBookingTutor] = useState<Tutor | null>(null);
  const [preselectedDay, setPreselectedDay] = useState<string | null>(null);
  const [preselectedSlot, setPreselectedSlot] = useState<string | null>(null);
  const [isBookingOpen, setIsBookingOpen] = useState(false);

  const [selectedPreviewTutorId, setSelectedPreviewTutorId] = useState<string>('');
  useEffect(() => {
    if (!selectedPreviewTutorId && tutors[0]) setSelectedPreviewTutorId(tutors[0].id);
  }, [tutors, selectedPreviewTutorId]);
  const [isMobilePreviewOpen, setIsMobilePreviewOpen] = useState(false);

  const [profileTutor, setProfileTutor] = useState<Tutor | null>(null);
  const [isProfileOpen, setIsProfileOpen] = useState(false);

  const [chatTutor, setChatTutor] = useState<Tutor | null>(null);
  const [isChatOpen, setIsChatOpen] = useState(false);

  const [isPdfOpen, setIsPdfOpen] = useState(false);
  const [isApiConsoleOpen, setIsApiConsoleOpen] = useState(false);
  const [isGoalModalOpen, setIsGoalModalOpen] = useState(false);
  const [userGoal, setUserGoal] = useState<GoalPreference | null>(null);

  // Auth & Onboarding Modals
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [authModalTab, setAuthModalTab] = useState<'login' | 'signup'>('login');
  const [authInitialRole, setAuthInitialRole] = useState<'STUDENT' | 'TUTOR'>('STUDENT');
  const [authContextMessage, setAuthContextMessage] = useState<{ signup: string; login: string } | null>(null);
  // A booking the visitor started before logging in; resumed once they are signed in.
  const [pendingBooking, setPendingBooking] = useState<{ tutor: Tutor; day?: string; slot?: string } | null>(null);
  const [isTutorOnboardingOpen, setIsTutorOnboardingOpen] = useState(false);

  // Filter Logic
  const filteredTutors = useMemo(() => {
    return tutors
      .filter((tutor) => {
        if (selectedFocus !== 'All Focuses') {
          if (!tutor.focusAreas.includes(selectedFocus as any)) return false;
        }
        if (priceFilter === 'under8' && tutor.hourlyRate >= 8) return false;
        if (priceFilter === '8to10' && (tutor.hourlyRate < 8 || tutor.hourlyRate > 10)) return false;
        if (priceFilter === 'above10' && tutor.hourlyRate < 10) return false;
        if (superTutorOnly && !tutor.superTutor) return false;
        if (savedOnly && !savedTutorIds.includes(tutor.id)) return false;

        if (timeFilter !== 'all') {
          const hasTimeSlot = tutor.availability.some((day) =>
            day.slots.some((slot) => {
              // The learner's own clock: a 9am Phnom Penh slot is an evening slot in London.
              const hour = viewerHour(slotInstant(day.day, slot));
              if (timeFilter === 'morning') return hour < 12;
              if (timeFilter === 'afternoon') return hour >= 12 && hour < 17;
              if (timeFilter === 'evening') return hour >= 17;
              return true;
            })
          );
          if (!hasTimeSlot) return false;
        }

        if (searchQuery.trim() && !tutorMatches(tutor, searchQuery)) return false;

        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'rating') return b.rating - a.rating;
        if (sortBy === 'price-asc') return a.hourlyRate - b.hourlyRate;
        if (sortBy === 'price-desc') return b.hourlyRate - a.hourlyRate;
        if (sortBy === 'popular') return b.lessonsTaught - a.lessonsTaught;
        if (sortBy === 'students') return b.activeStudents - a.activeStudents;
        return 0;
      });
  }, [tutors, selectedFocus, priceFilter, timeFilter, superTutorOnly, savedOnly, savedTutorIds, sortBy, searchQuery]);

  // Handlers
  const handleOpenBooking = (tutor: Tutor, day?: string, slot?: string) => {
    if (!isAuthenticated) {
      const firstName = tutor.name.split(' ')[0];
      setPendingBooking({ tutor, day, slot });
      setAuthContextMessage({
        signup: `Create a free account to book your $${tutor.trialPrice} trial with ${firstName}.`,
        login: `Log in to book your $${tutor.trialPrice} trial with ${firstName}.`,
      });
      setAuthModalTab('signup');
      setIsAuthModalOpen(true);
      return;
    }
    setPreselectedDay(day || null);
    setPreselectedSlot(slot || null);
    setBookingTutor(tutor);
    setIsMobilePreviewOpen(false);
    setIsBookingOpen(true);
  };

  // Resume the booking the visitor started once they have signed up or logged in.
  useEffect(() => {
    if (isAuthenticated && pendingBooking) {
      const { tutor, day, slot } = pendingBooking;
      setPendingBooking(null);
      setAuthContextMessage(null);
      setPreselectedDay(day || null);
      setPreselectedSlot(slot || null);
      setBookingTutor(tutor);
      setIsMobilePreviewOpen(false);
      setIsBookingOpen(true);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAuthenticated, pendingBooking]);

  // Dialog closed without signing in: forget the half-started booking.
  // (Runs after the resume effect above, so a successful login still resumes it.)
  useEffect(() => {
    if (!isAuthModalOpen && !isAuthenticated && pendingBooking) setPendingBooking(null);
  }, [isAuthModalOpen, isAuthenticated, pendingBooking]);

  const closeAuthModal = useCallback(() => {
    setIsAuthModalOpen(false);
    setAuthContextMessage(null);
    setAuthInitialRole('STUDENT');
  }, []);

  const handlePreviewTutor = (tutor: Tutor) => {
    setSelectedPreviewTutorId(tutor.id);
    if (window.innerWidth < 1024) {
      setIsMobilePreviewOpen(true);
    }
  };

  const handleOpenProfile = (tutor: Tutor) => {
    setProfileTutor(tutor);
    setIsProfileOpen(true);
  };

  const handleOpenChat = (tutor: Tutor) => {
    if (!isAuthenticated) {
      setAuthModalTab('login');
      setIsAuthModalOpen(true);
      return;
    }
    setChatTutor(tutor);
    setIsChatOpen(true);
  };

  // The booking is already saved by the booking window; reload lessons and the credit balance.
  const handleBookingConfirmed = () => {
    void loadLessons();
    void refreshUser();
    void loadTutors(); // the booked time disappears from everyone's lists
  };


  const handleToggleSaveTutor = (tutor: Tutor) => {
    const exists = savedTutorIds.includes(tutor.id);
    setSavedTutorIds((prev) =>
      exists ? prev.filter((id) => id !== tutor.id) : [...prev, tutor.id]
    );

    if (exists) {
      showToast(t('toast.tutorRemoved').replace('{name}', tutor.name), {
        variant: 'removed',
        actionLabel: t('toast.undo'),
        onAction: () => {
          setSavedTutorIds((prev) => (prev.includes(tutor.id) ? prev : [...prev, tutor.id]));
        },
        durationMs: 3200,
      });
    } else {
      showToast(t('toast.tutorSaved').replace('{name}', tutor.name), {
        variant: 'saved',
        actionLabel: !savedOnly ? t('toast.viewSaved') : undefined,
        onAction: !savedOnly
          ? () => {
              setSavedOnly(true);
              document.getElementById('tutors-grid')?.scrollIntoView({ behavior: 'smooth' });
            }
          : undefined,
        durationMs: 3000,
      });
    }
  };

  const handleResetFilters = () => {
    setSelectedFocus('All Focuses');
    setPriceFilter('all');
    setTimeFilter('all');
    setSuperTutorOnly(false);
    setSavedOnly(false);
    setSearchQuery('');
    setUserGoal(null);
  };

  const handleSelectGoal = (goal: GoalPreference) => {
    setUserGoal(goal);
    setSelectedFocus(goal.suggestedFocus);
  };

  const handleClearGoal = () => {
    setUserGoal(null);
    setSelectedFocus('All Focuses');
  };

  // Unread messages for the header badge, refreshed on login and whenever the chat closes.
  const [totalUnread, setTotalUnread] = useState(0);
  useEffect(() => {
    if (!isAuthenticated || isChatOpen) return;
    fetchThreads()
      .then((ts) => setTotalUnread(ts.reduce((n, t) => n + t.unread, 0)))
      .catch(() => setTotalUnread(0));
  }, [isAuthenticated, isChatOpen, user?.id]);

  const selectedPreviewTutor = useMemo(() => {
    return (
      filteredTutors.find((item) => item.id === selectedPreviewTutorId) ||
      tutors.find((item) => item.id === selectedPreviewTutorId) ||
      filteredTutors[0] ||
      tutors[0] ||
      null
    );
  }, [filteredTutors, tutors, selectedPreviewTutorId]);

  return (
    <div className="min-h-screen w-full max-w-full overflow-x-hidden bg-[#F3F5F9] text-[#172033] flex flex-col selection:bg-[#2445C8]/20">
      {/* Pilot Mode Banner */}
      {isPrototype ? (
        <PrototypeBar
          signedInAs={
            user
              ? {
                  name: user.name.split(' ')[0],
                  roleLabel: user.roles.includes('ADMIN') ? 'admin' : user.roles.includes('TUTOR') ? 'tutor' : 'learner',
                }
              : null
          }
          busyRole={demoBusy}
          onTryAs={handleTryAs}
          onLogout={() => {
            logout();
            setActiveView('browse');
          }}
          onOpenFeedback={() => setIsFeedbackOpen(true)}
        />
      ) : (
        <PilotTopBanner onOpenFeedback={() => setIsFeedbackOpen(true)} onOpenPrivacy={() => setIsPrivacyOpen(true)} />
      )}

      {/* Traditional Signature of Khmer Art Header Strip (Public Homepage Only) */}


      {/* Role-Aware Top Navigation */}
      <PreplyNavbar
        activeView={activeView}
        setActiveView={setActiveView}
        tutorSubTab={tutorSubTab}
        setTutorSubTab={setTutorSubTab}
        unreadCount={totalUnread}
        upcomingCount={upcomingLessons.length}
        onOpenPdf={() => setIsPdfOpen(true)}
        onOpenMessages={() => {
          if (!isAuthenticated) {
            setAuthModalTab('login');
            setIsAuthModalOpen(true);
          } else {
            setIsChatOpen(true);
          }
        }}
        onOpenApiConsole={() => setIsApiConsoleOpen(true)}
        onOpenGoalModal={() => setIsGoalModalOpen(true)}
        activeGoalTitle={userGoal?.title}
        onOpenAuthModal={(tab = 'login') => {
          setAuthModalTab(tab);
          setIsAuthModalOpen(true);
        }}
        onOpenTutorOnboarding={() => setIsTutorOnboardingOpen(true)}
      />

      {/* Main Content Area */}
      <main className="flex-1">
        {activeView === 'browse' && (
          <div>
            <FindTutorsHero
              onFindTutorClick={() => {
                const el = document.getElementById('tutors-grid');
                if (el) el.scrollIntoView({ behavior: 'smooth' });
              }}
              onBookTrialClick={() => {
                if (tutors.length > 0) handleOpenBooking(tutors[0]);
              }}
              featuredTutor={tutors[0]}
              tutors={tutors}
              onTeachClick={() => setActiveView('teach')}
            />

            <PlacesSection />

            <GoalQuizBanner
              userGoal={userGoal}
              onOpenGoalModal={() => setIsGoalModalOpen(true)}
              onClearGoal={handleClearGoal}
              onSelectQuickGoal={(_title, focus) => {
                setSelectedFocus(focus);
                const el = document.getElementById('tutors-grid');
                if (el) el.scrollIntoView({ behavior: 'smooth' });
              }}
              selectedFocus={selectedFocus}
              onShowAll={() => setSelectedFocus('All Focuses')}
            />

            <PreplyFilters
              selectedFocus={selectedFocus}
              setSelectedFocus={setSelectedFocus}
              priceFilter={priceFilter}
              setPriceFilter={setPriceFilter}
              timeFilter={timeFilter}
              setTimeFilter={setTimeFilter}
              superTutorOnly={superTutorOnly}
              setSuperTutorOnly={setSuperTutorOnly}
              savedOnly={savedOnly}
              setSavedOnly={setSavedOnly}
              savedCount={savedTutorIds.length}
              sortBy={sortBy}
              setSortBy={setSortBy}
              searchQuery={searchQuery}
              setSearchQuery={setSearchQuery}
              totalResults={filteredTutors.length}
              onResetFilters={handleResetFilters}
            />

            <div
              id="tutors-grid"
              className="max-w-[1280px] w-full mx-auto px-4 sm:px-6 lg:px-8 pt-3 pb-8 scroll-mt-40 sm:scroll-mt-44"
            >
              {tutorsState === 'loading' ? (
                <p className="py-16 text-center text-[16px] text-[#545B70]">Loading tutors…</p>
              ) : tutorsState === 'error' ? (
                <div className="py-14 text-center">
                  <p className="text-[16px] text-[#172033]">Tutors could not be loaded. Check your connection and try again.</p>
                  <button
                    onClick={() => {
                      setTutorsState('loading');
                      void loadTutors();
                    }}
                    className="mt-4 h-11 px-5 rounded-[10px] bg-[#2445C8] text-white text-[15px] font-semibold cursor-pointer"
                  >
                    Try again
                  </button>
                </div>
              ) : tutors.length === 0 ? (
                <div className="py-14 max-w-[52ch] mx-auto text-center">
                  <SampeahIcon className="w-16 h-16 mx-auto mb-3" />
                  <p className="text-xl font-semibold text-[#172033]">Our first tutors are joining now</p>
                  <p className="mt-2 text-[16px] text-[#545B70]">
                    We are checking their student IDs. Please come back in a few days, or email support@khmertutors.com
                    and we will tell you when lessons open.
                  </p>
                </div>
              ) : filteredTutors.length > 0 ? (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                  <div className="lg:col-span-8 space-y-4">
                    {filteredTutors.map((tutor) => (
                      <PreplyTutorCard
                        key={tutor.id}
                        tutor={tutor}
                        onBook={(item) => handleOpenBooking(item)}
                        onPreview={handlePreviewTutor}
                        onOpenProfile={handleOpenProfile}
                        isSelectedForPreview={selectedPreviewTutor?.id === tutor.id}
                        isSaved={savedTutorIds.includes(tutor.id)}
                        onToggleSave={handleToggleSaveTutor}
                      />
                    ))}
                  </div>

                  <div className="lg:col-span-4">
                    <WeeklyAvailabilityPanel
                      tutor={selectedPreviewTutor}
                      onBookSlot={(tutor, day, slot) => handleOpenBooking(tutor, day, slot)}
                      onOpenFullProfile={handleOpenProfile}
                      isMobileDrawerOpen={isMobilePreviewOpen}
                      onCloseMobileDrawer={() => setIsMobilePreviewOpen(false)}
                    />
                  </div>
                </div>
              ) : (
                <div className="bg-white border border-[#DCE3EE] rounded-[14px] px-6 py-12 text-center space-y-4">
                  {savedOnly ? (
                    <>
                      <FamilyHomeIcon className="w-14 h-14 mx-auto" />
                      <h3 className="font-display text-base font-bold text-[#172033]">
                        No saved tutors yet
                      </h3>
                      <p className="text-slate-600 text-xs max-w-md mx-auto">
                        Press Save on a tutor to keep them here.
                      </p>
                      <button
                        onClick={() => setSavedOnly(false)}
                        className="px-5 py-2.5 bg-[#2445C8] hover:bg-[#1c37a4] text-white font-bold text-xs rounded-xl shadow-xs transition-colors cursor-pointer"
                      >
                        Show all tutors
                      </button>
                    </>
                  ) : (
                    <>
                      <LotusSearchIcon className="w-14 h-14 mx-auto" />
                      <p className="text-[17px] font-semibold text-[#172033]">
                        {searchQuery.trim()
                          ? `No tutor matches "${searchQuery.trim()}"`
                          : 'No tutor matches these filters'}
                      </p>
                      <p className="text-[15px] text-[#545B70]">
                        Try one word, like a topic or a name. Or search for:
                      </p>
                      <div className="flex flex-wrap justify-center gap-2">
                        {['speaking', 'reading', 'work', 'travel'].map((word) => (
                          <button
                            key={word}
                            onClick={() => {
                              handleResetFilters();
                              setSearchQuery(word);
                            }}
                            className="h-10 px-4 rounded-[10px] border border-[#DCE3EE] bg-white text-[15px] text-[#172033] hover:border-[#2445C8] cursor-pointer"
                          >
                            {word}
                          </button>
                        ))}
                      </div>
                      <button
                        onClick={handleResetFilters}
                        className="text-[15px] text-[#2445C8] underline underline-offset-4 cursor-pointer"
                      >
                        Show all tutors
                      </button>
                    </>
                  )}
                </div>
              )}
            </div>

          </div>
        )}

        {activeView === 'curriculum' && (
          <CurriculumModal
            onSelectPracticeModule={() => {
              setActiveView('browse');
              setSelectedFocus('Conversational');
            }}
            onOpenPdf={() => setIsPdfOpen(true)}
          />
        )}

        {activeView === 'lessons' && (
          <MyLessonsView
            lessons={lessons}
            state={lessonsState}
            isLoggedIn={isAuthenticated}
            onReload={() => {
              void loadLessons();
              void refreshUser();
              void loadTutors();
            }}
            onMessageTutor={(tutorId) => {
              const tutor = tutors.find((item) => item.id === tutorId);
              if (tutor) handleOpenChat(tutor);
            }}
            onBrowseTutors={() => setActiveView('browse')}
            onLogIn={() => {
              setAuthModalTab('login');
              setIsAuthModalOpen(true);
            }}
          />
        )}

        {activeView === 'student-dashboard' && (
          isAuthenticated ? (
            <StudentDashboardView
              onFindTutors={() => setActiveView('browse')}
              onOpenCurriculum={() => setActiveView('curriculum')}
              onOpenMessages={() => setIsChatOpen(true)}
              onOpenLessons={() => setActiveView('lessons')}
              onBookTutor={handleOpenBooking}
              featuredTutors={tutors}
            />
          ) : (
            <ForbiddenView
              requiredRole="STUDENT"
              onGoHome={() => {
                setAuthModalTab('login');
                setIsAuthModalOpen(true);
              }}
            />
          )
        )}

        {activeView === 'tutor-dashboard' && (
          user && user.roles.includes('TUTOR') ? (
            <TutorHomeView
              key={tutorHomeKey}
              onEditApplication={() => setIsTutorOnboardingOpen(true)}
              onOpenMessages={() => setIsChatOpen(true)}
            />
          ) : (
            <ForbiddenView
              requiredRole="TUTOR"
              onGoHome={() => setActiveView(user?.roles.includes('ADMIN') ? 'admin-portal' : 'browse')}
            />
          )
        )}

        {activeView === 'admin-portal' && (
          user && user.roles.includes('ADMIN') ? (
            <AdminPortalView />
          ) : (
            <ForbiddenView
              requiredRole="ADMIN"
              onGoHome={() => setActiveView(user?.roles.includes('TUTOR') ? 'tutor-dashboard' : 'browse')}
            />
          )
        )}

        {activeView === 'teach' && (
          <TeachLandingView
            onApplyToTeach={() => {
              if (!isAuthenticated) {
                setAuthInitialRole('TUTOR');
                setAuthModalTab('signup');
                setIsAuthModalOpen(true);
              } else {
                setIsTutorOnboardingOpen(true);
              }
            }}
            onBrowseTutors={() => setActiveView('browse')}
          />
        )}
      </main>

      {/* Footer: plain links, honest one-line description */}
      <footer className="bg-white border-t border-[#E6EBF3] text-[#545B70] text-[15px]">
        <div className="max-w-[1200px] w-full mx-auto px-5 sm:px-8 py-10 grid gap-8 sm:grid-cols-[1fr_auto] items-start">
          <div className="max-w-[46ch]">
            <div className="flex items-center gap-2.5">
              <img src="/assets/logo_kto_new.png" alt="" className="h-8 w-auto object-contain" />
              <span className="font-semibold text-[#172033]">KhmerTutors Online</span>
            </div>
            <p className="mt-3 leading-relaxed">
              One-on-one Khmer lessons with Cambodian university students. A pilot project based in Phnom Penh.
              Payments are simulated during the pilot.
            </p>
          </div>
          <nav aria-label="Footer" className="flex flex-col gap-2.5">
            <button onClick={() => setActiveView('browse')} className="text-left text-[#172033] hover:text-[#2445C8] cursor-pointer">
              Find a tutor
            </button>
            <button onClick={() => setActiveView('curriculum')} className="text-left text-[#172033] hover:text-[#2445C8] cursor-pointer">
              Curriculum
            </button>
            <button onClick={() => setActiveView('teach')} className="text-left text-[#172033] hover:text-[#2445C8] cursor-pointer">
              Teach Khmer
            </button>
            <button onClick={() => setIsFeedbackOpen(true)} className="text-left text-[#172033] hover:text-[#2445C8] cursor-pointer">
              Send feedback
            </button>
            <button onClick={() => setIsPrivacyOpen(true)} className="text-left text-[#172033] hover:text-[#2445C8] cursor-pointer">
              What we record
            </button>
            <a href="mailto:support@khmertutors.com" className="text-[#172033] hover:text-[#2445C8]">
              support@khmertutors.com
            </a>
          </nav>
        </div>
        <div className="border-t border-[#E6EBF3]">
          <p className="max-w-[1200px] mx-auto px-5 sm:px-8 py-4 text-sm">© 2026 KhmerTutors Online, Phnom Penh, Cambodia</p>
        </div>
      </footer>

      <AuthModal
        isOpen={isAuthModalOpen}
        onClose={closeAuthModal}
        initialTab={authModalTab}
        contextMessage={authContextMessage}
        onTryDemo={isPrototype ? handleTryAs : undefined}
        initialRole={authInitialRole}
      />

      <TutorOnboardingModal
        isOpen={isTutorOnboardingOpen}
        onClose={() => setIsTutorOnboardingOpen(false)}
        onComplete={() => {
          setIsTutorOnboardingOpen(false);
          setActiveView('tutor-dashboard');
          setTutorHomeKey((k) => k + 1); // reload the tutor page with the new status and hours
        }}
      />

      <BookingModal
        tutor={bookingTutor}
        isOpen={isBookingOpen}
        onClose={() => setIsBookingOpen(false)}
        onBookingConfirmed={handleBookingConfirmed}
        preselectedDay={preselectedDay}
        preselectedSlot={preselectedSlot}
        onTriggerSurvey={() => {
          if (bookingTutor) setSurveyTutorName(bookingTutor.name);
          setActiveSurveyKind('booking_ease');
          setIsSurveyOpen(true);
        }}
      />

      <TutorProfileModal
        tutor={profileTutor}
        isOpen={isProfileOpen}
        onClose={() => setIsProfileOpen(false)}
        onBook={handleOpenBooking}
        onMessage={handleOpenChat}
      />

      <ChatModal
        isOpen={isChatOpen}
        onClose={() => {
          setIsChatOpen(false);
          setChatTutor(null);
        }}
        startWith={chatTutor ? { id: Number(chatTutor.id), name: chatTutor.name } : null}
      />

      <PdfViewerModal isOpen={isPdfOpen} onClose={() => setIsPdfOpen(false)} />

      {(import.meta.env.DEV || user?.roles.includes('ADMIN')) && (
        <ApiConsoleModal isOpen={isApiConsoleOpen} onClose={() => setIsApiConsoleOpen(false)} />
      )}

      <GoalSelectionModal
        isOpen={isGoalModalOpen}
        onClose={() => setIsGoalModalOpen(false)}
        onSelectGoal={handleSelectGoal}
        currentGoalId={userGoal?.goalId}
      />

      {/* Subtle Floating Toast Notification (positioned clear of Feedback FAB) */}
      {toastDetail && (
        <div
          key={toastDetail.id}
          role="status"
          aria-live="polite"
          className="fixed top-[72px] left-1/2 -translate-x-1/2 w-[calc(100%-32px)] max-w-sm sm:top-auto sm:bottom-6 sm:left-6 sm:translate-x-0 sm:w-auto sm:max-w-md z-50 bg-[#172033]/95 backdrop-blur-md text-white px-3.5 py-2.5 rounded-2xl shadow-[0_10px_28px_rgba(20,33,61,0.18)] border border-white/12 text-xs font-medium flex items-center gap-2.5 animate-toast-in"
        >
          <span
            className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 ${
              toastDetail.variant === 'saved'
                ? 'bg-[#F2B23A]/18 text-[#F2B23A]'
                : toastDetail.variant === 'removed'
                ? 'bg-white/10 text-slate-300'
                : 'bg-[#F2B23A]/15 text-[#F2B23A]'
            }`}
          >
            {toastDetail.variant === 'saved' ? (
              <Heart className="w-3.5 h-3.5 fill-[#F2B23A] text-[#F2B23A]" />
            ) : toastDetail.variant === 'removed' ? (
              <Heart className="w-3.5 h-3.5 text-slate-300" />
            ) : (
              <Check className="w-3.5 h-3.5 text-white" />
            )}
          </span>

          <span className="flex-1 min-w-0 truncate">{toastDetail.message}</span>

          {toastDetail.actionLabel && toastDetail.onAction && (
            <button
              type="button"
              onClick={() => {
                toastDetail.onAction?.();
                dismissToast();
              }}
              className="text-[#F2B23A] hover:text-amber-300 font-bold text-xs whitespace-nowrap px-1.5 py-0.5 rounded-lg hover:bg-white/10 transition-colors cursor-pointer shrink-0"
            >
              {toastDetail.actionLabel}
            </button>
          )}

          <button
            type="button"
            onClick={dismissToast}
            className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer shrink-0"
            aria-label="Dismiss notification"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {import.meta.env.DEV && <DevRoleSwitcher onNavigate={(view) => setActiveView(view)} />}


      <PilotFeedbackModal
        isOpen={isFeedbackOpen}
        onClose={() => setIsFeedbackOpen(false)}
        currentPageUrl={activeView}
      />

      <PilotMicroSurveyModal
        isOpen={isSurveyOpen}
        onClose={() => setIsSurveyOpen(false)}
        surveyType={activeSurveyKind}
        tutorName={surveyTutorName}
      />

      {isPrivacyOpen && <PrivacyDetailsModal onClose={() => setIsPrivacyOpen(false)} />}
    </div>
  );
}
