import React from 'react';
import { useLanguage } from '../../context/LanguageContext';

interface TeachLandingViewProps {
  onApplyToTeach: () => void;
  onBrowseTutors: () => void;
}

/**
 * "Teach Khmer": the page for Cambodian university students who want to tutor.
 * Plain, honest and bilingual, because most readers are Khmer speakers.
 * Nothing here promises income, speed or payouts the pilot does not provide yet.
 */
export const TeachLandingView: React.FC<TeachLandingViewProps> = ({ onApplyToTeach, onBrowseTutors }) => {
  const { language } = useLanguage();
  const km = language === 'km';
  const T = (en: string, kh: string) => (km ? kh : en);

  const facts = [
    {
      term: T('Your hours', 'ម៉ោងរបស់អ្នក'),
      detail: T(
        'Open the times that fit around your classes, evenings or weekends. Close them during exam weeks.',
        'បើកម៉ោងដែលអ្នកទំនេរ ក្រៅម៉ោងរៀន ពេលល្ងាច ឬចុងសប្ដាហ៍។ បិទវិញពេលប្រឡង។'
      ),
    },
    {
      term: T('Your price', 'តម្លៃរបស់អ្នក'),
      detail: T(
        'You set it. Tutors in the pilot charge $3 to $5 for a 30-minute trial and $7 to $11 for an hour.',
        'អ្នកកំណត់ខ្លួនឯង។ គ្រូក្នុងកម្មវិធីសាកល្បងយក $3 ដល់ $5 សម្រាប់មេរៀនសាកល្បង ៣០ នាទី និង $7 ដល់ $11 សម្រាប់មួយម៉ោង។'
      ),
    },
    {
      term: T('Your learners', 'អ្នករៀនរបស់អ្នក'),
      detail: T(
        'Foreigners who live in Cambodia or plan to, and people abroad with Cambodian family. Most are beginners.',
        'ជនបរទេសដែលរស់នៅ ឬនឹងមករស់នៅកម្ពុជា និងអ្នកនៅបរទេសដែលមានគ្រួសារខ្មែរ។ ភាគច្រើនទើបចាប់ផ្ដើម។'
      ),
    },
    {
      term: T('Your lesson plan', 'ផែនការមេរៀន'),
      detail: T(
        'You can use our six starter lessons (greetings, getting around, the market, food, getting help, slang) or teach your own way.',
        'អ្នកអាចប្រើមេរៀនចាប់ផ្ដើមទាំងប្រាំមួយរបស់យើង ឬបង្រៀនតាមរបៀបរបស់អ្នកផ្ទាល់។'
      ),
    },
  ];

  const steps = [
    {
      title: T('Apply', 'ដាក់ពាក្យ'),
      detail: T(
        'Create an account and fill in a short form: your university, a photo of your student ID, and a few lines about you.',
        'បង្កើតគណនី ហើយបំពេញទម្រង់ខ្លី៖ សាកលវិទ្យាល័យ រូបថតកាតនិស្សិត និងការណែនាំខ្លួនខ្លីៗ។'
      ),
    },
    {
      title: T('We review it', 'យើងពិនិត្យ'),
      detail: T(
        'We check your student ID and talk with you briefly in English. We reply by email.',
        'យើងពិនិត្យកាតនិស្សិត ហើយនិយាយជាមួយអ្នកបន្តិចជាភាសាអង់គ្លេស។ យើងឆ្លើយតបតាមអ៊ីមែល។'
      ),
    },
    {
      title: T('Set your price and hours', 'កំណត់តម្លៃ និងម៉ោង'),
      detail: T('Choose your trial and hourly price, and open your first time slots.', 'ជ្រើសតម្លៃមេរៀនសាកល្បង តម្លៃមួយម៉ោង ហើយបើកម៉ោងដំបូងរបស់អ្នក។'),
    },
    {
      title: T('Teach', 'បង្រៀន'),
      detail: T(
        'When someone books, you meet them on Google Meet. A phone or laptop with a camera is enough.',
        'ពេលមានអ្នកកក់ អ្នកជួបគាត់តាម Google Meet។ ទូរស័ព្ទ ឬកុំព្យូទ័រដែលមានកាមេរ៉ាគឺគ្រប់គ្រាន់។'
      ),
    },
  ];

  const faqs = [
    {
      q: T('Do I need teaching experience?', 'តើត្រូវការបទពិសោធន៍បង្រៀនទេ?'),
      a: T(
        'No. You need to be a native Khmer speaker, enrolled at a Cambodian university, and able to hold a simple conversation in English. Patience helps more than experience.',
        'មិនត្រូវការទេ។ អ្នកត្រូវជាអ្នកនិយាយភាសាខ្មែរពីកំណើត កំពុងសិក្សានៅសាកលវិទ្យាល័យក្នុងកម្ពុជា និងអាចនិយាយភាសាអង់គ្លេសបានធម្មតា។'
      ),
    },
    {
      q: T('How do I get paid?', 'តើទទួលប្រាក់ដោយរបៀបណា?'),
      a: T(
        'This is a pilot, so payments are simulated and no real money moves yet. Before real payments start, we will tell every tutor how payouts work (ABA or Bakong) and what fee KTO keeps, if any.',
        'នេះជាកម្មវិធីសាកល្បង ដូច្នេះការបង់ប្រាក់គ្រាន់តែជាការសាកល្បង មិនទាន់មានប្រាក់ពិតទេ។ មុនពេលចាប់ផ្ដើមបង់ប្រាក់ពិត យើងនឹងប្រាប់គ្រូគ្រប់គ្នាពីរបៀបទទួលប្រាក់ (ABA ឬ Bakong) និងថ្លៃសេវារបស់ KTO។'
      ),
    },
    {
      q: T('How many hours do I have to teach?', 'តើត្រូវបង្រៀនប៉ុន្មានម៉ោង?'),
      a: T(
        'There is no minimum. Some tutors open two hours a week, others more. Only open times you are sure you can keep.',
        'គ្មានអប្បបរមាទេ។ បើកតែម៉ោងដែលអ្នកប្រាកដថាអាចបង្រៀនបាន។'
      ),
    },
    {
      q: T('What do I need?', 'តើត្រូវការអ្វីខ្លះ?'),
      a: T(
        'A phone or laptop with a front camera, a stable internet connection, and a quiet place for 30 to 60 minutes.',
        'ទូរស័ព្ទ ឬកុំព្យូទ័រដែលមានកាមេរ៉ាមុខ អ៊ីនធឺណិតល្អ និងកន្លែងស្ងាត់សម្រាប់ ៣០ ទៅ ៦០ នាទី។'
      ),
    },
  ];

  return (
    <div className="bg-white text-[#172033] pb-20">
      {/* Opening */}
      <section className="max-w-[1200px] mx-auto px-5 sm:px-8 pt-10 sm:pt-16 pb-12 sm:pb-16 grid lg:grid-cols-12 gap-10 lg:gap-16 items-start">
        <div className="lg:col-span-7">
          <p lang="km" className="font-moul text-[56px] sm:text-[80px] leading-[1.45] -ml-1">
            បង្រៀន
          </p>
          <h1 className="mt-4 text-[32px] sm:text-[44px] leading-[1.12] font-bold max-w-[18ch] text-balance">
            {T('Teach Khmer to people who want to learn it', 'បង្រៀនភាសាខ្មែរ ដល់អ្នកដែលចង់រៀន')}
          </h1>
          <p className="mt-5 text-lg leading-relaxed text-[#545B70] max-w-[52ch]">
            {T(
              'Give one-on-one lessons online to foreigners, between your university classes. You choose your hours and your price.',
              'បង្រៀនផ្ទាល់ខ្លួនតាមអនឡាញដល់ជនបរទេស ក្រៅម៉ោងរៀនរបស់អ្នក។ អ្នកជ្រើសម៉ោង និងតម្លៃខ្លួនឯង។'
            )}
          </p>
          <div className="mt-8 flex flex-col sm:flex-row sm:items-center gap-4 sm:gap-6">
            <button
              onClick={onApplyToTeach}
              className="h-12 px-6 rounded-[10px] bg-[#2445C8] hover:bg-[#1C37A3] text-white text-base font-semibold transition-colors cursor-pointer"
            >
              {T('Apply to teach', 'ដាក់ពាក្យបង្រៀន')}
            </button>
            <button
              onClick={onBrowseTutors}
              className="text-left text-[15px] font-medium underline decoration-[#2445C8]/40 underline-offset-4 hover:decoration-[#2445C8] cursor-pointer"
            >
              {T('See the tutors already teaching', 'មើលគ្រូដែលកំពុងបង្រៀន')}
            </button>
          </div>
        </div>

        <aside className="lg:col-span-5 lg:mt-8 rounded-[14px] bg-[#EEF2F7] px-6 sm:px-7 py-6">
          <h2 className="text-lg font-semibold">{T('Who can apply', 'អ្នកដែលអាចដាក់ពាក្យ')}</h2>
          <ul className="ruled mt-2 text-[15px] leading-relaxed">
            <li className="py-3">{T('You are a native Khmer speaker.', 'អ្នកនិយាយភាសាខ្មែរពីកំណើត។')}</li>
            <li className="py-3">
              {T(
                'You study at a Cambodian university, for example RUPP, ITC, NUM or PUC.',
                'អ្នកកំពុងសិក្សានៅសាកលវិទ្យាល័យក្នុងកម្ពុជា ដូចជា RUPP, ITC, NUM ឬ PUC។'
              )}
            </li>
            <li className="py-3">{T('You can hold a simple conversation in English.', 'អ្នកអាចនិយាយភាសាអង់គ្លេសបានធម្មតា។')}</li>
            <li className="py-3">{T('You have a phone or laptop with a camera.', 'អ្នកមានទូរស័ព្ទ ឬកុំព្យូទ័រដែលមានកាមេរ៉ា។')}</li>
          </ul>
        </aside>
      </section>

      {/* What it's like */}
      <section className="border-t border-[#E6EBF3]">
        <div className="max-w-[1200px] mx-auto px-5 sm:px-8 py-12 sm:py-16">
          <h2 className="text-2xl sm:text-[28px] font-bold">{T('What teaching here is like', 'ការបង្រៀននៅទីនេះ')}</h2>
          <dl className="mt-8 grid sm:grid-cols-2 gap-x-12 gap-y-8 max-w-[960px]">
            {facts.map((f) => (
              <div key={f.term}>
                <dt className="text-lg font-semibold">{f.term}</dt>
                <dd className="mt-1.5 text-[16px] leading-relaxed text-[#545B70] max-w-[46ch]">{f.detail}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* How to start: a real sequence, so it is numbered */}
      <section className="bg-[#F3F5F9]">
        <div className="max-w-[1200px] mx-auto px-5 sm:px-8 py-12 sm:py-16">
          <h2 className="text-2xl sm:text-[28px] font-bold">{T('How to start', 'របៀបចាប់ផ្ដើម')}</h2>
          <ol className="mt-8 grid sm:grid-cols-2 lg:grid-cols-4 gap-8">
            {steps.map((s, i) => (
              <li key={s.title}>
                <span className="block text-[15px] font-semibold text-[#2445C8] tabular-nums">
                  {T(`Step ${i + 1}`, `ជំហានទី ${i + 1}`)}
                </span>
                <h3 className="mt-1 text-lg font-semibold">{s.title}</h3>
                <p className="mt-1.5 text-[15px] leading-relaxed text-[#545B70]">{s.detail}</p>
              </li>
            ))}
          </ol>
          <p className="mt-10 max-w-[70ch] text-[15px] leading-relaxed text-[#172033] border-l-2 border-[#2445C8] pl-4">
            {T(
              'This is a pilot with a small group of tutors and learners. Payments are simulated for now, and we are still shaping how things work. Your feedback will decide a lot of it.',
              'នេះជាកម្មវិធីសាកល្បងជាមួយក្រុមគ្រូ និងអ្នករៀនតូចមួយ។ ការបង់ប្រាក់នៅតែជាការសាកល្បង ហើយយើងកំពុងរៀបចំដំណើរការ។ មតិរបស់អ្នកសំខាន់ណាស់។'
            )}
          </p>
        </div>
      </section>

      {/* Questions: native disclosure, keyboard and screen-reader friendly */}
      <section className="max-w-[820px] mx-auto px-5 sm:px-8 py-12 sm:py-16">
        <h2 className="text-2xl sm:text-[28px] font-bold">{T('Questions tutors ask us', 'សំណួរដែលគ្រូតែងសួរ')}</h2>
        <div className="mt-6 divide-y divide-[#E6EBF3] border-y border-[#E6EBF3]">
          {faqs.map((f) => (
            <details key={f.q} className="group py-1">
              <summary className="flex items-center justify-between gap-4 py-4 cursor-pointer list-none text-[17px] font-semibold">
                {f.q}
                <span aria-hidden="true" className="text-2xl leading-none text-[#545B70] group-open:rotate-45 transition-transform">
                  +
                </span>
              </summary>
              <p className="pb-5 text-[16px] leading-relaxed text-[#545B70] max-w-[64ch]">{f.a}</p>
            </details>
          ))}
        </div>

        <div className="mt-10 flex flex-col sm:flex-row sm:items-center gap-4 sm:gap-6">
          <button
            onClick={onApplyToTeach}
            className="h-12 px-6 rounded-[10px] bg-[#2445C8] hover:bg-[#1C37A3] text-white text-base font-semibold transition-colors cursor-pointer"
          >
            {T('Apply to teach', 'ដាក់ពាក្យបង្រៀន')}
          </button>
          <p className="text-[15px] text-[#545B70]">
            {T('Questions first? Email ', 'មានសំណួរ? សូមផ្ញើអ៊ីមែលទៅ ')}
            <a href="mailto:support@khmertutors.com" className="text-[#2445C8] underline underline-offset-2">
              support@khmertutors.com
            </a>
          </p>
        </div>
      </section>
    </div>
  );
};
