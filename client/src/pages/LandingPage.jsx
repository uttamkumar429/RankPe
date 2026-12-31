import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useSelector } from "react-redux";
import {
  ArrowRight,
  Award,
  BarChart3,
  BookmarkCheck,
  BookOpen,
  FileText,
  Globe,
  Heart,
  MessageCircle,
  Newspaper,
  NotebookPen,
  Search,
  ShieldCheck,
  Sparkles,
  Timer,
  Trophy,
} from "lucide-react";
import { LEGAL_CONFIG } from "../constants/legalConfig";
import {
  ALL_SEO_EXAMS,
  EXAM_HUB_CARDS,
  HOMEPAGE_DEMO_QUESTIONS,
} from "../data/seoExamsData";
import { useSeoMeta } from "../hooks/useSeoMeta";
import PublicNavbar from "../components/seo/PublicNavbar";
import MiniQuizDemo from "../components/seo/MiniQuizDemo";
import SeoFooter from "../components/seo/SeoFooter";
import ExamBadgeIcon from "../components/seo/ExamBadgeIcon";

const API_BASE =
  import.meta.env.VITE_API_BASE_URL || "https://student-class-test-system.onrender.com/api";

const SPECIAL_FEATURES = [
  {
    icon: NotebookPen,
    title: "Mistake Notebook",
    description: "Every wrong answer is saved automatically so you can revise weak questions directly before exam day.",
    tone: "bg-rose-500/10 text-rose-700 border-rose-200",
  },
  {
    icon: BookmarkCheck,
    title: "Saved Questions",
    description: "Bookmark tricky or important questions during practice and review them anytime in one place.",
    tone: "bg-amber-500/10 text-amber-700 border-amber-200",
  },
  {
    icon: Newspaper,
    title: "Daily Current Affairs",
    description: "Stay updated with concise, exam-focused daily current affairs right inside your student portal.",
    tone: "bg-sky-500/10 text-sky-700 border-sky-200",
  },
  {
    icon: Trophy,
    title: "Live Leaderboard",
    description: "Compare your score, accuracy, and speed with other serious students after every test attempt.",
    tone: "bg-emerald-500/10 text-emerald-700 border-emerald-200",
  },
];

const PLATFORM_FEATURES = [
  {
    icon: Timer,
    title: "Real CBT Mock Tests",
    description: "Timed online tests with Hindi & English switch, question palette, and negative marking just like real exams.",
    tone: "bg-blue-500/10 text-blue-700 border-blue-200",
  },
  {
    icon: FileText,
    title: "PYQs & Study Notes",
    description: "Attempt Previous Year Questions as interactive quizzes or read clean PDF papers and chapter notes.",
    tone: "bg-indigo-500/10 text-indigo-700 border-indigo-200",
  },
  {
    icon: BookOpen,
    title: "Chapter-Wise Tests",
    description: "Build concepts topic-by-topic with chapter tests and structured Test Series tailored to your exam.",
    tone: "bg-violet-500/10 text-violet-700 border-violet-200",
  },
  {
    icon: Award,
    title: "Anti-Cheat Exam Mode",
    description: "Fullscreen lock, tab-switch alerts, and instant automated evaluation built for fair serious practice.",
    tone: "bg-teal-500/10 text-teal-700 border-teal-200",
  },
];

function LandingPage() {
  const navigate = useNavigate();
  const { user, isAuthenticated } = useSelector((state) => state.auth);
  const [lang, setLang] = useState("en");
  const [searchTerm, setSearchTerm] = useState("");
  const [liveStats, setLiveStats] = useState(null);

  const dashboardPath =
    user?.role === "admin" || user?.role === "superAdmin"
      ? "/admin/dashboard"
      : "/student/dashboard";

  useSeoMeta({
    title: "RankPe — Free Online Mock Test, Test Series & Exam Practice Platform",
    description:
      "RankPe (rankpe.in) is India's distraction-free online mock test and free test series platform for UPSC, BPSC, SSC CGL, CHSL, GD, RRB NTPC, Group D, ALP, Bihar Police Daroga & Bihar Board (10th & 12th).",
    keywords:
      "RankPe, rankpe.in, online mock test, free mock test, free test series, online practice platform, UPSC mock test, BPSC mock test, SSC CGL mock test, RRB NTPC mock test, Bihar Board mock test",
    path: "/",
  });

  useEffect(() => {
    let active = true;
    fetch(`${API_BASE}/public/seo-stats`)
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        if (active && json?.success && json.data) {
          setLiveStats(json.data);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const searchMatches = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return [];
    return ALL_SEO_EXAMS.filter(
      (item) =>
        item.h1.en.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        item.keywords.toLowerCase().includes(q) ||
        item.subExams.some((s) => s.toLowerCase().includes(q))
    ).slice(0, 6);
  }, [searchTerm]);

  const formattedQuestionCount = liveStats?.totalQuestions
    ? `${Math.floor(liveStats.totalQuestions / 1000) * 1000}+`.replace(
        /\B(?=(\d{3})+(?!\d))/g,
        ","
      )
    : "1,00,000+";

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#e9eef6] via-[#f1f5fb] to-[#e7ecf8] text-slate-900">
      <PublicNavbar lang={lang} setLang={setLang} />

      <main className="mx-auto max-w-6xl px-4 py-7 sm:px-6 sm:py-9">
        <section className="overflow-hidden rounded-3xl border border-slate-200/80 bg-gradient-to-br from-[#0B162C] via-[#102542] to-[#0E4B68] p-6 text-white shadow-xl shadow-slate-900/15 sm:p-9 lg:p-10">
          <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-cyan-400/35 bg-cyan-500/15 px-3.5 py-1.5 text-xs font-extrabold text-cyan-200 sm:text-sm">
                <ShieldCheck size={15} />
                {lang === "hi"
                  ? "RankPe • फ्री ऑनलाइन मॉक टेस्ट और प्रैक्टिस प्लेटफॉर्म"
                  : "RankPe • Free Online Mock Test & Practice Platform"}
              </span>

              <h1 className="mt-4 text-3xl font-black leading-tight tracking-tight text-white sm:text-4xl lg:text-5xl">
                {lang === "hi" ? (
                  <>
                    स्मार्ट, फोकस्ड ऑनलाइन{" "}
                    <span className="bg-gradient-to-r from-cyan-300 to-sky-200 bg-clip-text text-transparent">
                      मॉक टेस्ट और फ्री टेस्ट सीरीज
                    </span>
                  </>
                ) : (
                  <>
                    Simple, Focused Online{" "}
                    <span className="bg-gradient-to-r from-cyan-300 to-sky-200 bg-clip-text text-transparent">
                      Mock Tests &amp; Free Test Series
                    </span>
                  </>
                )}
              </h1>

              <p className="mt-4 max-w-xl text-base font-medium leading-relaxed text-slate-100 sm:text-lg">
                {lang === "hi"
                  ? "UPSC, BPSC, SSC, Railway, Bihar Police, Bihar Daroga और Bihar Board (10th & 12th) के लिए असली द्विभाषी CBT मॉक टेस्ट, स्ट्रक्चर्ड टेस्ट सीरीज और PYQs का अभ्यास करें।"
                  : "Practice real bilingual CBT mock tests, structured test series, and PYQs for UPSC, BPSC, SSC, Railway, Bihar Police, Bihar Daroga & Bihar Board (10th & 12th)."}
              </p>

              <div className="relative mt-5 max-w-xl">
                <div className="flex items-center rounded-2xl border border-white/25 bg-white/10 px-4 py-3 backdrop-blur">
                  <Search size={19} className="mr-2.5 shrink-0 text-cyan-300" />
                  <input
                    type="text"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder={
                      lang === "hi"
                        ? "अपनी परीक्षा खोजें (UPSC, BPSC, SSC CGL, RRB NTPC, Bihar Board...)"
                        : "Search your exam (UPSC, BPSC, SSC CGL, RRB NTPC, Bihar Board...)"
                    }
                    className="w-full bg-transparent text-sm font-semibold text-white placeholder-slate-300 focus:outline-none sm:text-base"
                  />
                </div>

                {searchMatches.length > 0 && (
                  <div className="absolute left-0 right-0 top-full z-30 mt-2 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl">
                    {searchMatches.map((m) => (
                      <button
                        key={m.slug}
                        type="button"
                        onClick={() => {
                          setSearchTerm("");
                          navigate(m.path);
                        }}
                        className="flex w-full items-center justify-between border-b border-slate-100 px-4 py-3 text-left text-sm font-bold text-slate-800 last:border-0 hover:bg-cyan-50"
                      >
                        <span>{m.h1[lang] || m.h1.en}</span>
                        <span className="text-xs font-extrabold text-cyan-700">{m.category}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
                {isAuthenticated && user ? (
                  <Link
                    to={dashboardPath}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-cyan-500 px-6 py-3.5 text-base font-extrabold text-slate-950 shadow-lg transition hover:bg-cyan-400 sm:w-auto"
                  >
                    Go to Dashboard
                    <ArrowRight size={18} />
                  </Link>
                ) : (
                  <Link
                    to="/register"
                    className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-cyan-500 px-6 py-3.5 text-base font-extrabold text-slate-950 shadow-lg transition hover:bg-cyan-400 sm:w-auto"
                  >
                    {lang === "hi" ? "फ्री प्रैक्टिस शुरू करें" : "Start Practicing Free"}
                    <ArrowRight size={18} />
                  </Link>
                )}

                <a
                  href="#try-demo-quiz"
                  className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-white/25 bg-white/10 px-5 py-3.5 text-base font-bold text-white transition hover:bg-white/20 sm:w-auto"
                >
                  <Sparkles size={17} />
                  {lang === "hi" ? "3 प्रश्न अभी हल करें" : "Try 3 Live Questions"}
                </a>
              </div>
            </div>

            <div className="lg:col-span-5 space-y-4">
              {/* Heartfelt Student-Connecting Note */}
              <div className="rounded-2xl border border-amber-300/30 bg-gradient-to-r from-amber-500/15 via-cyan-500/10 to-transparent px-4 py-3.5 backdrop-blur-sm">
                <p className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-amber-200">
                  <Heart size={13} className="fill-rose-400 text-rose-400" />
                  {lang === "hi" ? "हर मेहनती छात्र के नाम" : "For Every Serious Aspirant"}
                </p>
                <p className="mt-1 text-sm font-semibold leading-relaxed text-white/95">
                  {lang === "hi"
                    ? "देर रात की हर पढ़ाई के पीछे आपका एक सपना और परिवार की उम्मीद जुड़ी है। यहाँ हल किया गया हर सवाल आपको उस पल के एक कदम और करीब ले जाता है।"
                    : "Behind every late-night study session is a quiet dream and a family's hope. Every question you practice here brings you one honest step closer to that moment."}
                </p>
              </div>

              <div className="rounded-2xl border border-slate-200/80 bg-white p-5 text-slate-900 shadow-2xl shadow-slate-950/30 sm:p-6">
                <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-3.5">
                  <h2 className="text-sm font-black uppercase tracking-wider text-slate-950 sm:text-base">
                    {lang === "hi" ? "RankPe पर क्या मिलता है" : "What RankPe Provides"}
                  </h2>
                  <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-emerald-200/80 bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700">
                    <Globe size={13} /> Hindi &bull; EN
                  </span>
                </div>

                {/* Live Asset Metrics Grid */}
                <div className="mt-4 grid grid-cols-2 gap-3">
                  <div className="rounded-xl border border-slate-100 bg-slate-50/90 px-3.5 py-3">
                    <p className="text-xl font-extrabold tracking-tight text-slate-950">
                      {formattedQuestionCount}
                    </p>
                    <p className="mt-0.5 text-xs font-medium text-slate-500">
                      {lang === "hi" ? "द्विभाषी प्रश्न" : "Bilingual Questions"}
                    </p>
                  </div>
                  <div className="rounded-xl border border-slate-100 bg-slate-50/90 px-3.5 py-3">
                    <p className="text-xl font-extrabold tracking-tight text-slate-950">
                      {liveStats?.totalPublishedTests > 0
                        ? `${liveStats.totalPublishedTests}+`
                        : "100% Free"}
                    </p>
                    <p className="mt-0.5 text-xs font-medium text-slate-500">
                      {lang === "hi" ? "लाइव मॉक टेस्ट्स" : "Live CBT Mocks"}
                    </p>
                  </div>
                </div>

                <ul className="mt-4 space-y-3.5 border-t border-slate-100 pt-4">
                  <li className="flex items-start gap-3">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-sky-50 text-sky-600">
                      <Timer size={18} />
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-900">
                        {lang === "hi" ? "टाइम्ड CBT मॉक टेस्ट" : "Timed CBT Tests"}
                      </p>
                      <p className="mt-0.5 text-xs leading-relaxed text-slate-500">
                        {lang === "hi"
                          ? "ऑटो-स्कोरिंग, एक्यूरेसी और लाइव लीडरबोर्ड रैंक"
                          : "Auto-scoring, accuracy & leaderboard rank"}
                      </p>
                    </div>
                  </li>
                  <li className="flex items-start gap-3">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
                      <BookOpen size={18} />
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-900">
                        {lang === "hi" ? "मल्टी-लाइन एक्सप्लेनेशन" : "Multi-Line Explanations"}
                      </p>
                      <p className="mt-0.5 text-xs leading-relaxed text-slate-500">
                        {lang === "hi"
                          ? "अलग-अलग Concept, Ranker's Point और Option Analysis"
                          : "Separate Concept, Ranker's Point & Option Analysis"}
                      </p>
                    </div>
                  </li>
                  <li className="flex items-start gap-3">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                      <NotebookPen size={18} />
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-900">
                        {lang === "hi" ? "मिस्टेक नोटबुक और PYQs" : "Mistake Notebook & PYQs"}
                      </p>
                      <p className="mt-0.5 text-xs leading-relaxed text-slate-500">
                        {lang === "hi"
                          ? "अंतिम समय के फोकस्ड रिवीज़न के लिए"
                          : "Focused last-minute revision"}
                      </p>
                    </div>
                  </li>
                </ul>
              </div>
            </div>
          </div>
        </section>

        {/* 3x2 Exam Hub Grid with Proper Exam Emblems/Logos */}
        <section id="exam-hubs" className="mt-7">
          <div className="rounded-3xl border border-slate-200 bg-white/95 p-6 shadow-sm sm:p-8">
            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
              <div>
                <p className="text-xs font-extrabold uppercase tracking-widest text-cyan-700 sm:text-sm">
                  {lang === "hi" ? "अपनी परीक्षा चुनें" : "Choose Your Exam Goal"}
                </p>
                <h2 className="mt-1 text-2xl font-black tracking-tight text-slate-950 sm:text-3xl">
                  {lang === "hi"
                    ? "सभी प्रमुख सरकारी और बोर्ड परीक्षाओं के फ्री मॉक टेस्ट"
                    : "Free Mock Tests & Test Series by Exam"}
                </h2>
              </div>
              <Link to="/free-mock-test" className="inline-flex items-center gap-1 text-sm font-extrabold text-cyan-700 hover:underline">
                {lang === "hi" ? "सभी फ्री मॉक टेस्ट देखें" : "View All Free Mocks"}
                <ArrowRight size={15} />
              </Link>
            </div>

            <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {EXAM_HUB_CARDS.map((hub) => (
                <div key={hub.id} className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-slate-50/80 p-5 transition hover:-translate-y-0.5 hover:border-cyan-400 hover:bg-white hover:shadow-md">
                  <div>
                    <div className="flex items-start gap-3.5">
                      <ExamBadgeIcon type={hub.iconType} size="md" />
                      <div>
                        <span className={`inline-block rounded-lg bg-gradient-to-r ${hub.accent} px-2.5 py-0.5 text-xs font-extrabold text-white`}>
                          {hub.title[lang] || hub.title.en}
                        </span>
                        <p className="mt-2 text-sm font-semibold leading-relaxed text-slate-700">
                          {hub.subtitle[lang] || hub.subtitle.en}
                        </p>
                      </div>
                    </div>
                  </div>
                  <div className="mt-4 flex flex-wrap gap-2 border-t border-slate-200/80 pt-3.5">
                    {hub.links.map((lnk) => (
                      <Link key={lnk.path} to={lnk.path} className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-extrabold text-slate-800 shadow-2xs transition hover:border-cyan-500 hover:bg-cyan-50 hover:text-cyan-900 sm:text-[13px]">
                        {lnk.label}
                        <ArrowRight size={12} />
                      </Link>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        <MiniQuizDemo
          questions={HOMEPAGE_DEMO_QUESTIONS}
          lang={lang}
          ctaPath={isAuthenticated && user ? dashboardPath : "/register"}
        />

        <section id="special" className="mt-7">
          <div className="rounded-3xl border border-slate-200 bg-white/95 p-6 shadow-sm sm:p-8">
            <div className="max-w-2xl">
              <p className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-widest text-cyan-700 sm:text-sm">
                <Sparkles size={15} /> Extra Inside RankPe
              </p>
              <h2 className="mt-1.5 text-2xl font-black tracking-tight text-slate-950 sm:text-3xl">
                What Makes RankPe Special for Students
              </h2>
              <p className="mt-1.5 text-base font-semibold leading-relaxed text-slate-700 sm:text-lg">
                Beyond regular mock tests, built-in tools help you fix weak topics and stay exam-ready every day.
              </p>
            </div>

            <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {SPECIAL_FEATURES.map((item) => {
                const Icon = item.icon;
                return (
                  <div key={item.title} className="rounded-2xl border border-slate-200/90 bg-slate-50/90 p-5 transition hover:-translate-y-0.5 hover:border-cyan-400 hover:bg-white hover:shadow-md sm:p-6">
                    <div className={`inline-flex h-12 w-12 items-center justify-center rounded-xl border ${item.tone}`}>
                      <Icon size={24} />
                    </div>
                    <h3 className="mt-4 text-lg font-extrabold tracking-tight text-slate-950 sm:text-[19px]">{item.title}</h3>
                    <p className="mt-2 text-[15px] font-semibold leading-relaxed text-slate-700 sm:text-base">{item.description}</p>
                  </div>
                );
              })}
            </div>

            <div id="telegram" className="mt-6 grid grid-cols-1 gap-3.5 border-t border-slate-200/80 pt-6 sm:grid-cols-2">
              <a href={LEGAL_CONFIG.telegramBoard} target="_blank" rel="noopener noreferrer" className="flex items-center justify-between gap-3 rounded-2xl border border-sky-200 bg-sky-50 px-4 py-4 text-sky-950 transition hover:bg-sky-100 sm:px-5">
                <span className="flex items-center gap-3">
                  <MessageCircle size={22} className="shrink-0 text-sky-600" />
                  <span>
                    <span className="block text-base font-extrabold sm:text-lg">Bihar Board Telegram</span>
                    <span className="mt-0.5 block text-sm font-semibold text-sky-800">Daily Class 10th &amp; 12th tests &amp; updates</span>
                  </span>
                </span>
                <span className="shrink-0 rounded-lg bg-white/90 px-3 py-1.5 text-xs font-extrabold text-sky-800 shadow-xs sm:text-sm">@RankPeBoard</span>
              </a>

              <a href={LEGAL_CONFIG.telegramGovt} target="_blank" rel="noopener noreferrer" className="flex items-center justify-between gap-3 rounded-2xl border border-indigo-200 bg-indigo-50 px-4 py-4 text-indigo-950 transition hover:bg-indigo-100 sm:px-5">
                <span className="flex items-center gap-3">
                  <MessageCircle size={22} className="shrink-0 text-indigo-600" />
                  <span>
                    <span className="block text-base font-extrabold sm:text-lg">Govt Exams Telegram</span>
                    <span className="mt-0.5 block text-sm font-semibold text-indigo-800">Daily UPSC, BPSC, SSC, Railway &amp; Daroga practice</span>
                  </span>
                </span>
                <span className="shrink-0 rounded-lg bg-white/90 px-3 py-1.5 text-xs font-extrabold text-indigo-800 shadow-xs sm:text-sm">@RankPeIn</span>
              </a>
            </div>
          </div>
        </section>

        <section id="about" className="mt-7">
          <div className="rounded-3xl border border-slate-200 bg-white/95 p-6 shadow-sm sm:p-8">
            <div className="max-w-2xl">
              <p className="text-xs font-extrabold uppercase tracking-widest text-cyan-700 sm:text-sm">Core Platform Features</p>
              <h2 className="mt-1.5 text-2xl font-black tracking-tight text-slate-950 sm:text-3xl">Built Strictly for Exam Practice — Nothing Extra</h2>
              <p className="mt-1.5 text-base font-semibold leading-relaxed text-slate-700 sm:text-lg">
                Every section inside RankPe is organized around one goal: help students practice consistently and track improvement clearly.
              </p>
            </div>
            <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {PLATFORM_FEATURES.map((item) => {
                const Icon = item.icon;
                return (
                  <div key={item.title} className="rounded-2xl border border-slate-200/90 bg-slate-50/90 p-5 transition hover:-translate-y-0.5 hover:border-cyan-400 hover:bg-white hover:shadow-md sm:p-6">
                    <div className={`inline-flex h-12 w-12 items-center justify-center rounded-xl border ${item.tone}`}>
                      <Icon size={24} />
                    </div>
                    <h3 className="mt-4 text-lg font-extrabold tracking-tight text-slate-950 sm:text-[19px]">{item.title}</h3>
                    <p className="mt-2 text-[15px] font-semibold leading-relaxed text-slate-700 sm:text-base">{item.description}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      </main>

      <SeoFooter />
    </div>
  );
}

export default LandingPage;
