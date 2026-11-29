export interface Tutor {
  id: string;
  name: string;
  avatarBg: string;
  initials: string;
  university: string;
  year: string;
  rating: number;
  reviewsCount: number;
  activeStudents: number;
  lessonsTaught: number;
  hourlyRate: number;
  trialPrice: number;
  languages: { language: string; level: string }[];
  focusAreas: ('Conversational' | 'Business Khmer' | 'Script & Reading' | 'Travel Khmer')[];
  headline: string;
  bio: string;
  teachingExperience: string;
  responseRate: string;
  superTutor: boolean;
  videoUrl?: string;
  videoDuration?: string;
  availability: {
    day: string;
    slots: string[];
  }[];
  /** Start times (ISO) already booked by someone, hidden from the time pickers. */
  booked?: string[];
  reviews: {
    id: string;
    studentName: string;
    studentCountry: string;
    rating: number;
    date: string;
    comment: string;
  }[];
}

export interface CurriculumModule {
  id: string;
  moduleNumber: string;
  title: string;
  objective: string;
  phrases: {
    khmer: string;
    phonetic: string;
    english: string;
    culturalNote?: string;
    audioUrl: string;
  }[];
}

export interface Booking {
  id: string;
  tutorId: string;
  tutorName: string;
  tutorUniversity: string;
  lessonType: 'Trial Lesson (30 min)' | 'Full Lesson (60 min)';
  date: string;
  timeSlot: string;
  price: number;
  paymentMethod: 'ABA Pay' | 'KHQR (Bakong)' | 'Credit / Debit Card';
  meetingLink: string;
  status: 'Confirmed' | 'Completed' | 'Upcoming';
}

export interface MessageThread {
  id: string;
  tutorId: string;
  tutorName: string;
  lastMessage: string;
  lastTimestamp: string;
  unreadCount: number;
  messages: {
    id: string;
    sender: 'user' | 'tutor';
    text: string;
    timestamp: string;
  }[];
}

export const MOCK_TUTORS: Tutor[] = [
  {
    id: 'tutor-1',
    name: 'Bopha Seng',
    avatarBg: 'from-amber-600 to-amber-400',
    initials: 'BS',
    university: 'Royal University of Phnom Penh (RUPP)',
    year: 'Year 3, English Literature',
    rating: 5.0,
    reviewsCount: 48,
    activeStudents: 14,
    lessonsTaught: 182,
    hourlyRate: 8,
    trialPrice: 4,
    languages: [
      { language: 'Khmer', level: 'Native' },
      { language: 'English', level: 'Fluent (IELTS 7.5)' },
    ],
    focusAreas: ['Conversational', 'Travel Khmer', 'Script & Reading'],
    headline: 'Native Khmer tutor · Specialized in practical expat survival phrases & relaxed conversation',
    bio: 'Soursdey! I am Bopha, a 3rd-year student at RUPP. I have helped over 30 foreign expatriates, digital nomads, and NGO workers feel confident speaking daily Khmer on the streets of Phnom Penh. We focus on real-life dialogues: negotiating with tuk-tuk drivers, ordering local market delicacies, and respectful greetings.',
    teachingExperience: '3 years of peer tutoring and language coaching for foreign researchers and volunteers.',
    responseRate: 'Under 15 minutes',
    superTutor: true,
    videoDuration: '1:12',
    availability: [
      { day: 'Mon', slots: ['08:00 AM', '10:00 AM', '02:00 PM', '04:00 PM', '07:00 PM'] },
      { day: 'Tue', slots: ['09:00 AM', '11:00 AM', '03:00 PM', '05:00 PM'] },
      { day: 'Wed', slots: ['08:00 AM', '10:00 AM', '01:00 PM', '04:00 PM', '06:00 PM'] },
      { day: 'Thu', slots: ['10:00 AM', '02:00 PM', '04:00 PM', '07:00 PM'] },
      { day: 'Fri', slots: ['09:00 AM', '01:00 PM', '03:00 PM', '05:00 PM'] },
      { day: 'Sat', slots: ['08:00 AM', '10:00 AM', '01:00 PM', '03:00 PM', '05:00 PM'] },
      { day: 'Sun', slots: ['09:00 AM', '11:00 AM', '02:00 PM'] },
    ],
    reviews: [
      {
        id: 'rev-1',
        studentName: 'Julian Miller',
        studentCountry: 'United States',
        rating: 5,
        date: 'Oct 14, 2026',
        comment: 'Bopha is remarkable. Within 3 lessons I was directing PassApp tuk-tuks and ordering iced coffee with zero hesitation. Her starter module flashcards are super helpful!',
      },
      {
        id: 'rev-2',
        studentName: 'Claire Laurent',
        studentCountry: 'France',
        rating: 5,
        date: 'Oct 02, 2026',
        comment: 'Patient, warm, and very clear pronunciation. She explains the cultural context behind polite pronouns that standard textbooks never teach.',
      },
    ],
  },
  {
    id: 'tutor-2',
    name: 'Sokha Rith',
    avatarBg: 'from-blue-600 to-indigo-500',
    initials: 'SR',
    university: 'Institute of Technology of Cambodia (ITC)',
    year: 'Year 4, Telecommunications',
    rating: 4.9,
    reviewsCount: 36,
    activeStudents: 11,
    lessonsTaught: 145,
    hourlyRate: 9,
    trialPrice: 4,
    languages: [
      { language: 'Khmer', level: 'Native' },
      { language: 'English', level: 'Fluent' },
      { language: 'French', level: 'Intermediate (B1)' },
    ],
    focusAreas: ['Conversational', 'Business Khmer'],
    headline: 'Structured & practical lessons for professionals, diplomats, and NGO directors',
    bio: 'Hello! I am Sokha. I specialize in teaching conversational and professional Khmer for foreign professionals working with local government bodies, community teams, and microfinance institutions. My methodology balances vocabulary with situational listening.',
    teachingExperience: '2.5 years tutoring foreign embassy staff and international development analysts.',
    responseRate: 'Under 30 minutes',
    superTutor: true,
    videoDuration: '1:45',
    availability: [
      { day: 'Mon', slots: ['06:00 PM', '07:00 PM', '08:00 PM'] },
      { day: 'Tue', slots: ['06:00 PM', '07:00 PM'] },
      { day: 'Thu', slots: ['05:00 PM', '07:00 PM', '08:00 PM'] },
      { day: 'Sat', slots: ['09:00 AM', '11:00 AM', '02:00 PM', '04:00 PM'] },
      { day: 'Sun', slots: ['09:00 AM', '10:00 AM', '01:00 PM', '03:00 PM'] },
    ],
    reviews: [
      {
        id: 'rev-3',
        studentName: 'Marcus Bennett',
        studentCountry: 'United Kingdom',
        rating: 5,
        date: 'Sep 28, 2026',
        comment: 'Sokha helped me prepare for community field visits. His structured notes on formal address and provincial dialects made a massive difference.',
      },
    ],
  },
  {
    id: 'tutor-3',
    name: 'Chanthy Keo',
    avatarBg: 'from-emerald-600 to-teal-400',
    initials: 'CK',
    university: 'Paññāsāstra University of Cambodia (PUC)',
    year: 'Year 3, International Relations',
    rating: 4.9,
    reviewsCount: 29,
    activeStudents: 9,
    lessonsTaught: 98,
    hourlyRate: 7,
    trialPrice: 3,
    languages: [
      { language: 'Khmer', level: 'Native' },
      { language: 'English', level: 'Fluent' },
    ],
    focusAreas: ['Conversational', 'Travel Khmer'],
    headline: 'Friendly, zero-pressure speaking practice · Fun cultural immersion for beginners',
    bio: 'Choum reap sour! Learning a new language should feel like chatting with a good friend over coconut water. In our sessions, we simulate market bargaining at Psar Thmei, ordering nom banh chok, and making Khmer friends.',
    teachingExperience: '2 years coaching backpackers, digital nomads, and volunteer teachers.',
    responseRate: 'Under 10 minutes',
    superTutor: false,
    videoDuration: '0:55',
    availability: [
      { day: 'Mon', slots: ['10:00 AM', '01:00 PM', '03:00 PM'] },
      { day: 'Wed', slots: ['10:00 AM', '11:00 AM', '02:00 PM', '04:00 PM'] },
      { day: 'Fri', slots: ['01:00 PM', '03:00 PM', '05:00 PM'] },
      { day: 'Sat', slots: ['08:00 AM', '10:00 AM', '01:00 PM'] },
    ],
    reviews: [
      {
        id: 'rev-4',
        studentName: 'Hannah Krause',
        studentCountry: 'Germany',
        rating: 5,
        date: 'Oct 09, 2026',
        comment: 'Chanthy is so encouraging! As a complete beginner with zero tonal experience, she made me feel comfortable from minute one.',
      },
    ],
  },
  {
    id: 'tutor-4',
    name: 'Vannak Ouk',
    avatarBg: 'from-purple-600 to-indigo-600',
    initials: 'VO',
    university: 'Royal University of Law and Economics (RULE)',
    year: 'Year 4, International Business Law',
    rating: 5.0,
    reviewsCount: 42,
    activeStudents: 15,
    lessonsTaught: 210,
    hourlyRate: 11,
    trialPrice: 5,
    languages: [
      { language: 'Khmer', level: 'Native' },
      { language: 'English', level: 'Fluent' },
      { language: 'Mandarin', level: 'Conversational' },
    ],
    focusAreas: ['Business Khmer', 'Script & Reading'],
    headline: 'High-level business Khmer, formal contractual terminology & reading mastery',
    bio: 'Greetings. I specialize in teaching reading, writing, and formal business Khmer for entrepreneurs, investors, and corporate professionals operating in Phnom Penh. Learn to read street signs, menus, and official correspondence.',
    teachingExperience: '4 years of specialized language training for international business operators.',
    responseRate: 'Under 20 minutes',
    superTutor: true,
    videoDuration: '2:05',
    availability: [
      { day: 'Tue', slots: ['07:00 AM', '08:00 AM', '06:00 PM', '08:00 PM'] },
      { day: 'Thu', slots: ['07:00 AM', '08:00 AM', '06:00 PM'] },
      { day: 'Sat', slots: ['08:00 AM', '10:00 AM', '01:00 PM', '03:00 PM', '05:00 PM'] },
      { day: 'Sun', slots: ['08:00 AM', '10:00 AM', '02:00 PM'] },
    ],
    reviews: [
      {
        id: 'rev-5',
        studentName: 'Kenji Takahashi',
        studentCountry: 'Japan',
        rating: 5,
        date: 'Oct 11, 2026',
        comment: 'Vannak demystified the Khmer script for me. In 6 weeks I can now sound out consonants and read real business cards.',
      },
    ],
  },
  {
    id: 'tutor-5',
    name: 'Dany Meas',
    avatarBg: 'from-rose-600 to-amber-500',
    initials: 'DM',
    university: 'Royal University of Fine Arts (RUFA)',
    year: 'Year 2, Traditional Arts & Heritage',
    rating: 4.8,
    reviewsCount: 19,
    activeStudents: 7,
    lessonsTaught: 64,
    hourlyRate: 6,
    trialPrice: 3,
    languages: [
      { language: 'Khmer', level: 'Native' },
      { language: 'English', level: 'Conversational' },
    ],
    focusAreas: ['Conversational', 'Travel Khmer'],
    headline: 'Passionate about Khmer art, traditional culture & everyday street dialogue',
    bio: 'Hi! I am Dany from RUFA. If you love traditional Khmer culture, Angkor history, and everyday warm conversation, join my class. Great for budget travelers and cultural enthusiasts.',
    teachingExperience: '1.5 years of informal tutoring and cultural workshops.',
    responseRate: 'Under 1 hour',
    superTutor: false,
    videoDuration: '1:10',
    availability: [
      { day: 'Wed', slots: ['01:00 PM', '03:00 PM', '05:00 PM'] },
      { day: 'Fri', slots: ['01:00 PM', '03:00 PM', '05:00 PM'] },
      { day: 'Sat', slots: ['09:00 AM', '11:00 AM', '02:00 PM'] },
      { day: 'Sun', slots: ['09:00 AM', '11:00 AM', '02:00 PM', '04:00 PM'] },
    ],
    reviews: [
      {
        id: 'rev-6',
        studentName: 'Sophie Van Der Meer',
        studentCountry: 'Netherlands',
        rating: 5,
        date: 'Sep 19, 2026',
        comment: 'Dany brings so much joy and cultural depth to every lesson. Outstanding value.',
      },
    ],
  },
  {
    id: 'tutor-6',
    name: 'Visal Chan',
    avatarBg: 'from-cyan-600 to-blue-600',
    initials: 'VC',
    university: 'Norton University Phnom Penh',
    year: 'Year 3, Hospitality & Tourism',
    rating: 4.9,
    reviewsCount: 31,
    activeStudents: 10,
    lessonsTaught: 120,
    hourlyRate: 8,
    trialPrice: 4,
    languages: [
      { language: 'Khmer', level: 'Native' },
      { language: 'English', level: 'Fluent' },
    ],
    focusAreas: ['Travel Khmer', 'Conversational'],
    headline: 'Expat Survival Specialist · Dining out, night markets & provincial travel',
    bio: 'Soursdey everyone! Studying tourism in Cambodia gives me unique insight into the real expressions travelers and expats need. No boring grammar drills—we roleplay real situations with recorded audio snippets.',
    teachingExperience: '2 years hospitality trainer and conversational guide.',
    responseRate: 'Under 15 minutes',
    superTutor: true,
    videoDuration: '1:20',
    availability: [
      { day: 'Mon', slots: ['09:00 AM', '11:00 AM', '04:00 PM', '06:00 PM'] },
      { day: 'Tue', slots: ['09:00 AM', '11:00 AM', '04:00 PM', '06:00 PM'] },
      { day: 'Thu', slots: ['09:00 AM', '02:00 PM', '05:00 PM'] },
      { day: 'Sat', slots: ['10:00 AM', '01:00 PM', '03:00 PM'] },
    ],
    reviews: [
      {
        id: 'rev-7',
        studentName: 'Liam O’Connor',
        studentCountry: 'Australia',
        rating: 5,
        date: 'Oct 04, 2026',
        comment: 'Visal is top-notch! The market shopping roleplay we did saved me 30% on my grocery budget at Russian Market the next day.',
      },
    ],
  },
  {
    id: 'tutor-7',
    name: 'Theary Heng',
    avatarBg: 'from-amber-700 to-rose-600',
    initials: 'TH',
    university: 'Royal University of Phnom Penh (RUPP)',
    year: 'Year 4, Linguistics & Translation',
    rating: 5.0,
    reviewsCount: 54,
    activeStudents: 18,
    lessonsTaught: 240,
    hourlyRate: 10,
    trialPrice: 5,
    languages: [
      { language: 'Khmer', level: 'Native' },
      { language: 'English', level: 'Fluent (IELTS 8.0)' },
    ],
    focusAreas: ['Script & Reading', 'Conversational', 'Business Khmer'],
    headline: 'Master degree candidate in Khmer linguistics · Precision pronunciation & grammar',
    bio: 'Hello! I am Theary. With my linguistics background, I can explain the phonetic mechanics of Khmer vowels, chest-register vs head-register tones, and help you speak with natural Cambodian cadence.',
    teachingExperience: '4 years of professional foreign instruction and translation.',
    responseRate: 'Under 10 minutes',
    superTutor: true,
    videoDuration: '1:50',
    availability: [
      { day: 'Mon', slots: ['07:00 AM', '08:00 AM', '01:00 PM', '05:00 PM'] },
      { day: 'Wed', slots: ['07:00 AM', '08:00 AM', '01:00 PM', '05:00 PM'] },
      { day: 'Fri', slots: ['07:00 AM', '08:00 AM', '01:00 PM', '05:00 PM'] },
      { day: 'Sun', slots: ['08:00 AM', '10:00 AM', '02:00 PM', '04:00 PM'] },
    ],
    reviews: [
      {
        id: 'rev-8',
        studentName: 'David Zhang',
        studentCountry: 'Canada',
        rating: 5,
        date: 'Sep 30, 2026',
        comment: 'If you want to actually master authentic accent and avoid foreign phonetic habits, Theary is the absolute best.',
      },
    ],
  },
  {
    id: 'tutor-8',
    name: 'Piseth Roeun',
    avatarBg: 'from-teal-600 to-emerald-700',
    initials: 'PR',
    university: 'ITC Engineering School',
    year: 'Year 2, Computer Science',
    rating: 4.8,
    reviewsCount: 14,
    activeStudents: 6,
    lessonsTaught: 52,
    hourlyRate: 7,
    trialPrice: 3,
    languages: [
      { language: 'Khmer', level: 'Native' },
      { language: 'English', level: 'Fluent' },
    ],
    focusAreas: ['Conversational', 'Travel Khmer'],
    headline: 'Casual conversational practice for tech expats, remote workers & nomads',
    bio: 'Hi there! I am Piseth. I love meeting remote workers and programmers living in Phnom Penh. We talk about tech, daily life, local food hotspots, and everyday Khmer humor.',
    teachingExperience: '1 year peer coaching in university English/Khmer club.',
    responseRate: 'Under 40 minutes',
    superTutor: false,
    videoDuration: '0:50',
    availability: [
      { day: 'Tue', slots: ['04:00 PM', '06:00 PM', '08:00 PM'] },
      { day: 'Thu', slots: ['04:00 PM', '06:00 PM', '08:00 PM'] },
      { day: 'Sat', slots: ['01:00 PM', '03:00 PM', '06:00 PM'] },
      { day: 'Sun', slots: ['01:00 PM', '03:00 PM', '06:00 PM'] },
    ],
    reviews: [
      {
        id: 'rev-9',
        studentName: 'Alex Thorne',
        studentCountry: 'Ireland',
        rating: 5,
        date: 'Oct 07, 2026',
        comment: 'Super relaxed lessons after a long workday. Great conversational pace and practical tips on Phnom Penh cafes.',
      },
    ],
  },
];

/**
 * Starter curriculum, written in the voice of our Cambodian tutors.
 * Romanization is a simple guide for English speakers; the audio and your tutor are the real reference.
 * Khmer text should be reviewed by a native speaker before each release.
 */
export const STARTER_CURRICULUM: CurriculumModule[] = [
  {
    id: 'mod-1',
    moduleNumber: '01',
    title: 'Saying hello',
    objective: 'Start here. Greetings tell people how much respect you are showing, so we learn the polite one first and the friendly one second.',
    phrases: [
      { khmer: 'ជម្រាបសួរ', phonetic: 'chumreap suor', english: 'Hello (polite)', culturalNote: 'Use this with older people, teachers, your landlord, anyone at work. Put your palms together at chest height and bow a little. We call this the sampeah.', audioUrl: '/assets/audio/khmer/mod1_0.mp3' },
      { khmer: 'សួស្តី', phonetic: 'suosdei', english: 'Hi', culturalNote: 'For friends and people your age. With a tuk-tuk driver or a shop seller, suosdei with a smile is completely fine.', audioUrl: '/assets/audio/khmer/mod1_1.mp3' },
      { khmer: 'សុខសប្បាយជាទេ?', phonetic: 'sok sabay chea te?', english: 'How are you?', culturalNote: 'It really means "Are you well and happy?" People ask it as a warm hello, not because they want a long answer.', audioUrl: '/assets/audio/khmer/mod1_2.mp3' },
      { khmer: 'ខ្ញុំសុខសប្បាយ', phonetic: 'knhom sok sabay', english: 'I\'m fine', culturalNote: 'Add "អរគុណ" (arkun, thank you) at the end and you sound very polite.', audioUrl: '/assets/audio/khmer/mod1_3.mp3' },
      { khmer: 'អរគុណច្រើន', phonetic: 'arkun chraen', english: 'Thank you very much', culturalNote: 'You will use this every day. Say it to the coffee seller and watch them smile.', audioUrl: '/assets/audio/khmer/mod1_4.mp3' },
      { khmer: 'ជម្រាបលា', phonetic: 'chumreap lea', english: 'Goodbye (polite)', culturalNote: 'The polite goodbye. With friends we usually just say "ទៅហើយណា" (tov haey na), "I\'m going now."', audioUrl: '/assets/audio/khmer/mod1_5.mp3' },
    ],
  },
  {
    id: 'mod-2',
    moduleNumber: '02',
    title: 'Getting around',
    objective: 'Tuk-tuk and PassApp drivers are friendly, but most speak little English. With these six phrases you can get home on your own.',
    phrases: [
      { khmer: 'ទៅ... ប៉ុន្មាន?', phonetic: 'tov ... ponmaan?', english: 'How much to go to ...?', culturalNote: 'Say the place in the middle: "tov Psar Thmei ponmaan?" Agree the price before you get in. With the apps, the price is fixed.', audioUrl: '/assets/audio/khmer/mod2_0.mp3' },
      { khmer: 'បត់ឆ្វេង', phonetic: 'bot chhveng', english: 'Turn left', culturalNote: 'Drivers listen for this at every corner, so say it a little early.', audioUrl: '/assets/audio/khmer/mod2_1.mp3' },
      { khmer: 'បត់ស្តាំ', phonetic: 'bot sdam', english: 'Turn right', culturalNote: 'Say it a little early too. Pointing with your hand helps.', audioUrl: '/assets/audio/khmer/mod2_2.mp3' },
      { khmer: 'ទៅត្រង់', phonetic: 'tov trong', english: 'Go straight', culturalNote: 'Simple and very useful. Repeat it with a smile: tov trong, tov trong.', audioUrl: '/assets/audio/khmer/mod2_3.mp3' },
      { khmer: 'ឈប់នៅទីនេះ', phonetic: 'chhup nov tii nih', english: 'Stop here, please', culturalNote: 'Add "បាទ" (baat) if you are a man or "ចាស" (chaa) if you are a woman, to sound polite.', audioUrl: '/assets/audio/khmer/mod2_4.mp3' },
      { khmer: 'ជិតដល់ហើយ', phonetic: 'chit dol haey', english: 'We\'re almost there', culturalNote: 'Useful when the driver looks lost. It tells them to slow down and look.', audioUrl: '/assets/audio/khmer/mod2_5.mp3' },
    ],
  },
  {
    id: 'mod-3',
    moduleNumber: '03',
    title: 'At the market',
    objective: 'At Psar Thmei or Toul Tom Poung, prices are often a conversation. Be friendly, smile, and know when to stop.',
    phrases: [
      { khmer: 'នេះថ្លៃប៉ុន្មាន?', phonetic: 'nih thlai ponmaan?', english: 'How much is this?', culturalNote: 'Point with your whole hand, not one finger. Sellers may answer in dollars or in riel, so listen for both.', audioUrl: '/assets/audio/khmer/mod3_0.mp3' },
      { khmer: 'ថ្លៃបន្តិចហើយ', phonetic: 'thlai bontech haey', english: 'That\'s a bit expensive', culturalNote: 'Say it gently, with a smile. It opens the bargaining without being rude.', audioUrl: '/assets/audio/khmer/mod3_1.mp3' },
      { khmer: 'ចុះថ្លៃបានទេ?', phonetic: 'choh thlai baan te?', english: 'Can you lower the price?', culturalNote: 'Fine at markets, not in shops with price tags. If the seller says no, that is OK, just thank them.', audioUrl: '/assets/audio/khmer/mod3_2.mp3' },
      { khmer: 'មួយម៉ឺនរៀល', phonetic: 'muoy meun riel', english: '10,000 riel (about $2.50)', culturalNote: 'Small prices are often in riel. Notes you will see a lot: 1,000, 5,000, 10,000 and 20,000 riel.', audioUrl: '/assets/audio/khmer/mod3_3.mp3' },
      { khmer: 'បង់តាម ABA បានទេ?', phonetic: 'bong taam ABA baan te?', english: 'Can I pay with ABA?', culturalNote: 'Many sellers in Phnom Penh have a KHQR code you can scan with a banking app. Ask before you pay.', audioUrl: '' },
      { khmer: 'យកមួយនេះ', phonetic: 'yok muoy nih', english: 'I\'ll take this one', culturalNote: 'Point to it with your whole hand as you say it.', audioUrl: '/assets/audio/khmer/mod3_5.mp3' },
    ],
  },
  {
    id: 'mod-4',
    moduleNumber: '04',
    title: 'Eating and drinking',
    objective: 'Food is the easiest place to practise. Everyone is happy when a foreigner orders in Khmer.',
    phrases: [
      { khmer: 'សុំកាហ្វេទឹកដោះគោទឹកកកមួយ', phonetic: 'som kafe tuk dos ko tuk kok muoy', english: 'One iced milk coffee, please', culturalNote: 'Our favourite morning drink. It is strong and sweet, with condensed milk.', audioUrl: '/assets/audio/khmer/mod4_0.mp3' },
      { khmer: 'ផ្អែមតិច', phonetic: 'pa-em tech', english: 'Less sweet, please', culturalNote: 'Khmer drinks are often very sweet. Say this when you order, not after.', audioUrl: '' },
      { khmer: 'អត់ដាក់ស្ករ', phonetic: 'ot dak skor', english: 'No sugar', culturalNote: '"Ot" means "no" or "don\'t." You can say "ot dak" with many things: ot dak tuk kok, no ice.', audioUrl: '/assets/audio/khmer/mod4_2.mp3' },
      { khmer: 'អត់ហឹរ', phonetic: 'ot hel', english: 'Not spicy', culturalNote: 'Many dishes come with chili on the side. If you can\'t eat spicy food, say this clearly.', audioUrl: '' },
      { khmer: 'ឆ្ងាញ់ណាស់!', phonetic: 'chhnganh nah!', english: 'Very delicious!', culturalNote: 'Say it to the cook. It is the quickest way to make a Cambodian friend.', audioUrl: '/assets/audio/khmer/mod4_4.mp3' },
      { khmer: 'គិតលុយ', phonetic: 'kit luy', english: 'The bill, please', culturalNote: 'Raise your hand a little and say "bong, kit luy." "Bong" is a friendly way to call someone a bit older than you.', audioUrl: '/assets/audio/khmer/mod4_5.mp3' },
    ],
  },
  {
    id: 'mod-5',
    moduleNumber: '05',
    title: 'When you need help',
    objective: 'Short phrases for the moments you get stuck. Keep these on your phone.',
    phrases: [
      { khmer: 'បន្ទប់ទឹកនៅឯណា?', phonetic: 'bontup tuk nov ae na?', english: 'Where is the bathroom?', culturalNote: '"Bontup tuk" means "water room." Everybody will understand you.', audioUrl: '/assets/audio/khmer/mod5_0.mp3' },
      { khmer: 'ជួយខ្ញុំផង!', phonetic: 'chuoy knhom phong!', english: 'Please help me!', culturalNote: 'For real emergencies. Say it loud.', audioUrl: '/assets/audio/khmer/mod5_1.mp3' },
      { khmer: 'ខ្ញុំមិនយល់ទេ', phonetic: 'knhom min yul te', english: 'I don\'t understand', culturalNote: 'Nobody minds. People will usually try again, slower or with their hands.', audioUrl: '/assets/audio/khmer/mod5_2.mp3' },
      { khmer: 'សូមនិយាយយឺតៗ', phonetic: 'som niyiay yeut yeut', english: 'Please speak slowly', culturalNote: 'Your tutor will hear this one a lot, and that is good. It is how you learn.', audioUrl: '/assets/audio/khmer/mod5_3.mp3' },
      { khmer: 'សុំទោស', phonetic: 'som toh', english: 'Sorry / Excuse me', culturalNote: 'Use it to say sorry, or to get someone\'s attention politely.', audioUrl: '' },
      { khmer: 'មិនអីទេ', phonetic: 'min ey te', english: 'No problem / It\'s OK', culturalNote: 'You will hear this all the time. It is how Cambodians keep things calm and friendly.', audioUrl: '/assets/audio/khmer/mod5_5.mp3' },
    ],
  },
  {
    id: 'mod-6',
    moduleNumber: '06',
    title: 'Talking like young Phnom Penh',
    objective: 'Words you hear from students and friends, not in textbooks. Use them with friends, not with elders or at work.',
    phrases: [
      { khmer: 'ហត់មេស', phonetic: 'hot mes', english: 'So tired!', culturalNote: 'Students say this after a long day of classes or traffic. Very casual.', audioUrl: '/assets/audio/khmer/mod6_0.mp3' },
      { khmer: 'ធុញមេស', phonetic: 'thunh mes', english: 'So bored! / So fed up!', culturalNote: 'For traffic jams, long queues, or waiting for a late friend.', audioUrl: '/assets/audio/khmer/mod6_1.mp3' },
      { khmer: 'កប់សារី', phonetic: 'kop sarei', english: 'Amazing!', culturalNote: 'When something is really, really good: a song, a meal, a goal in football.', audioUrl: '/assets/audio/khmer/mod6_2.mp3' },
      { khmer: 'អេម', phonetic: 'em', english: 'So good! / Nice!', culturalNote: 'Young people use this for tasty food, a nice shirt, or a good deal.', audioUrl: '/assets/audio/khmer/mod6_3.mp3' },
      { khmer: 'លើសខ្លាំង', phonetic: 'leus klang', english: 'Too much! / So extra!', culturalNote: 'Said with a laugh when a friend is being dramatic.', audioUrl: '/assets/audio/khmer/mod6_4.mp3' },
    ],
  },
];

export const INITIAL_USER_BOOKINGS: Booking[] = [
  {
    id: 'bkg-101',
    tutorId: 'tutor-1',
    tutorName: 'Bopha Seng',
    tutorUniversity: 'Royal University of Phnom Penh (RUPP)',
    lessonType: 'Trial Lesson (30 min)',
    date: 'Tomorrow, Oct 21',
    timeSlot: '02:00 PM (ICT)',
    price: 4,
    paymentMethod: 'Credit / Debit Card',
    meetingLink: 'https://meet.google.com/kto-demo-bopha',
    status: 'Upcoming',
  },
  {
    id: 'bkg-102',
    tutorId: 'tutor-2',
    tutorName: 'Sokha Rith',
    tutorUniversity: 'ITC Cambodia',
    lessonType: 'Full Lesson (60 min)',
    date: 'Friday, Oct 24',
    timeSlot: '06:00 PM (ICT)',
    price: 9,
    paymentMethod: 'ABA Pay',
    meetingLink: 'https://meet.google.com/kto-demo-sokha',
    status: 'Confirmed',
  },
];

export const INITIAL_MESSAGES: MessageThread[] = [
  {
    id: 'thread-1',
    tutorId: 'tutor-1',
    tutorName: 'Bopha Seng',
    lastMessage: 'Soursdey! Looking forward to our trial lesson tomorrow! I prepared some market dialogues for you.',
    lastTimestamp: '10:15 AM',
    unreadCount: 1,
    messages: [
      { id: 'm1', sender: 'user', text: 'Hi Bopha! Excited for our session. I really want to learn how to direct tuk-tuks and order food.', timestamp: '09:40 AM' },
      { id: 'm2', sender: 'tutor', text: 'Soursdey! Looking forward to our trial lesson tomorrow! I prepared some market dialogues for you.', timestamp: '10:15 AM' },
    ],
  },
  {
    id: 'thread-2',
    tutorId: 'tutor-4',
    tutorName: 'Vannak Ouk',
    lastMessage: 'Hello! Yes, we can certainly focus on reading Cambodian street signs and bank apps.',
    lastTimestamp: 'Yesterday',
    unreadCount: 0,
    messages: [
      { id: 'm3', sender: 'user', text: 'Hi Vannak, do you teach reading for beginners?', timestamp: 'Yesterday' },
      { id: 'm4', sender: 'tutor', text: 'Hello! Yes, we can certainly focus on reading Cambodian street signs and bank apps.', timestamp: 'Yesterday' },
    ],
  },
];
