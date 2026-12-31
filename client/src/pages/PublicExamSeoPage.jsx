import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useSelector } from "react-redux";
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Clock,
  FileText,
  Layers,
  Search,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { ALL_SEO_EXAMS, SEO_EXAMS_MAP } from "../data/seoExamsData";
import { useSeoMeta } from "../hooks/useSeoMeta";
import PublicNavbar from "../components/seo/PublicNavbar";
import MiniQuizDemo from "../components/seo/MiniQuizDemo";
import SeoFooter from "../components/seo/SeoFooter";
import ExamBadgeIcon from "../components/seo/ExamBadgeIcon";

const API_BASE =
  import.meta.env.VITE_API_BASE_URL || "https://student-class-test-system.onrender.com/api";

function PublicExamSeoPage({ slug }) {
  const navigate = useNavigate();
  const { user, isAuthenticated } = useSelector((state) => state.auth);
  const [lang, setLang] = useState("en");
  const [searchTerm, setSearchTerm] = useState("");
  const [openFaq, setOpenFaq] = useState(0);
  const [liveStats, setLiveStats] = useState(null);

  const exam = SEO_EXAMS_MAP[slug] || SEO_EXAMS_MAP["free-mock-test"];

  const ctaPath =
    isAuthenticated && user
      ? user.role === "admin" || user.role === "superAdmin"
        ? "/admin/dashboard"
        : "/student/mock-tests"
      : "/register";

  useSeoMeta({
    title: exam.title,
    description: exam.description,
    keywords: exam.keywords,
    path: exam.path,
    faqs: exam.faqs,
    breadcrumbs: [
      { name: "Home", path: "/" },
      { name: "Free Mock Tests", path: "/free-mock-test" },
      { name: exam.h1.en, path: exam.path },
    ],
  });

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [slug]);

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

  const relatedExams = useMemo(
    () => ALL_SEO_EXAMS.filter((item) => item.slug !== exam.slug).slice(0, 6),
    [exam.slug]
  );

  const formattedQuestionCount = liveStats?.totalQuestions
    ? `${Math.floor(liveStats.totalQuestions / 1000) * 1000}+`.replace(
        /\B(?=(\d{3})+(?!\d))/g,
        ","
      )
    : "1,00,000+";

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#eef3f9] via-[#f4f7fc] to-[#eaf0f8] text-slate-900">
      <PublicNavbar lang={lang} setLang={setLang} />

      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8">
        <nav
          aria-label="Breadcrumb"
          className="mb-4 flex flex-wrap items-center gap-1.5 text-xs font-bold text-slate-600 sm:text-sm"
        >
          <Link to="/" className="hover:text-cyan-700">{lang === "hi" ? "होम" : "Home"}</Link>
          <ChevronRight size={14} />
          <Link to="/free-mock-test" className="hover:text-cyan-700">{lang === "hi" ? "फ्री मॉक टेस्ट" : "Free Mock Tests"}</Link>
          <ChevronRight size={14} />
          <span className="text-slate-900">{exam.category}</span>
        </nav>

        <section className="overflow-hidden rounded-3xl border border-slate-200/80 bg-gradient-to-br from-[#0B162C] via-[#102542] to-[#0E4B68] p-6 text-white shadow-xl sm:p-9">
          <div className="max-w-3xl">
            <div className="flex items-center gap-3.5">
              <ExamBadgeIcon type={exam.iconType} size="lg" />
              <div>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-cyan-400/35 bg-cyan-500/15 px-3 py-1 text-xs font-extrabold text-cyan-200 sm:text-sm">
                  <ShieldCheck size={14} />
                  {exam.badge}
                </span>
              </div>
            </div>

            <h1 className="mt-4 text-3xl font-black leading-tight tracking-tight text-white sm:text-4xl lg:text-[42px]">
              {exam.h1[lang] || exam.h1.en}
            </h1>

            <p className="mt-3 text-base font-medium leading-relaxed text-slate-200 sm:text-lg">
              {exam.subtitle[lang] || exam.subtitle.en}
            </p>

            <div className="relative mt-5 max-w-xl">
              <div className="flex items-center rounded-2xl border border-white/20 bg-white/10 px-4 py-2.5 backdrop-blur">
                <Search size={18} className="mr-2.5 shrink-0 text-cyan-300" />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder={
                    lang === "hi"
                      ? "दूसरी परीक्षा खोजें (UPSC, BPSC, SSC CGL, RRB NTPC, Bihar Board...)"
                      : "Search another exam (UPSC, BPSC, SSC CGL, RRB NTPC, Bihar Board...)"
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

            <div className="mt-6 flex flex-wrap items-center gap-3">
              <Link
                to={ctaPath}
                className="inline-flex items-center gap-2 rounded-xl bg-cyan-500 px-6 py-3 text-sm font-extrabold text-slate-950 shadow-lg transition hover:bg-cyan-400 sm:text-base"
              >
                {lang === "hi" ? "फ्री मॉक टेस्ट शुरू करें" : "Start Free Mock Test"}
                <ArrowRight size={18} />
              </Link>
              <a
                href="#try-demo-quiz"
                className="inline-flex items-center gap-1.5 rounded-xl border border-white/25 bg-white/10 px-5 py-3 text-sm font-bold text-white transition hover:bg-white/20 sm:text-base"
              >
                <Sparkles size={16} />
                {lang === "hi" ? "3 प्रश्न अभी हल करें" : "Try 3 Live Questions"}
              </a>
            </div>

            <div className="mt-5 flex flex-wrap gap-2">
              {exam.subExams.map((sub) => (
                <span key={sub} className="rounded-lg border border-white/20 bg-white/10 px-3 py-1 text-xs font-bold text-slate-100">
                  {sub}
                </span>
              ))}
            </div>
          </div>

          {/* Clean Live Platform Metrics (Bilingual Qs + Live CBT Mocks + Hindi/EN + Zero Ads — NO Test Series Count, NO Student Count) */}
          <div className="mt-7 grid grid-cols-2 gap-3 border-t border-white/15 pt-5 sm:grid-cols-4">
            <div className="rounded-xl bg-white/10 p-3">
              <p className="text-lg font-black text-cyan-300 sm:text-xl">{formattedQuestionCount}</p>
              <p className="text-xs font-semibold text-slate-200">{lang === "hi" ? "द्विभाषी प्रश्न बैंक" : "Bilingual Questions"}</p>
            </div>
            <div className="rounded-xl bg-white/10 p-3">
              <p className="text-lg font-black text-cyan-300 sm:text-xl">
                {liveStats?.totalPublishedTests > 0 ? `${liveStats.totalPublishedTests}+` : "Live CBT"}
              </p>
              <p className="text-xs font-semibold text-slate-200">{lang === "hi" ? "लाइव CBT मॉक टेस्ट्स" : "Live CBT Mock Tests"}</p>
            </div>
            <div className="rounded-xl bg-white/10 p-3">
              <p className="text-lg font-black text-cyan-300 sm:text-xl">Hindi + EN</p>
              <p className="text-xs font-semibold text-slate-200">{lang === "hi" ? "तुरंत भाषा स्विच" : "Instant Bilingual Switch"}</p>
            </div>
            <div className="rounded-xl bg-white/10 p-3">
              <p className="text-lg font-black text-emerald-300 sm:text-xl">Zero Ads</p>
              <p className="text-xs font-semibold text-slate-200">{lang === "hi" ? "क्लीन परीक्षा इंटरफेस" : "Distraction-Free CBT"}</p>
            </div>
          </div>
        </section>

        <section className="mt-7 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-8">
          <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
            <div>
              <span className="text-xs font-extrabold uppercase tracking-wider text-cyan-700">
                {lang === "hi" ? "तुरंत अभ्यास शुरू करें" : "Free Full-Length Mocks"}
              </span>
              <h2 className="mt-1 text-2xl font-black text-slate-950 sm:text-3xl">
                {lang === "hi" ? "उपलब्ध फ्री मॉक टेस्ट्स" : "Available Free Mock Tests"}
              </h2>
            </div>
            <Link to="/free-test-series" className="text-sm font-extrabold text-cyan-700 hover:underline">
              {lang === "hi" ? "सभी टेस्ट सीरीज देखें →" : "Browse All Test Series →"}
            </Link>
          </div>

          <div className="mt-5 divide-y divide-slate-200 rounded-2xl border border-slate-200">
            {exam.freeMocks.map((mock) => (
              <div key={mock.title} className="flex flex-col justify-between gap-3 p-4 transition hover:bg-slate-50 sm:flex-row sm:items-center sm:px-5">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-md bg-emerald-100 px-2 py-0.5 text-[11px] font-extrabold uppercase text-emerald-800">FREE</span>
                    <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-bold text-slate-700">{mock.tag}</span>
                  </div>
                  <h3 className="mt-1.5 text-base font-extrabold text-slate-950">{mock.title}</h3>
                  <p className="mt-1 flex flex-wrap items-center gap-3 text-xs font-semibold text-slate-600 sm:text-sm">
                    <span className="inline-flex items-center gap-1"><FileText size={14} className="text-cyan-700" />{mock.questions} Qs</span>
                    <span className="inline-flex items-center gap-1"><Clock size={14} className="text-cyan-700" />{mock.duration} Mins</span>
                    <span>Hindi &amp; English</span>
                  </p>
                </div>
                <Link to={ctaPath} className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-[#0B162C] px-4 py-2.5 text-sm font-extrabold text-white transition hover:bg-cyan-700">
                  {lang === "hi" ? "फ्री टेस्ट दें" : "Attempt Free"}
                  <ArrowRight size={15} />
                </Link>
              </div>
            ))}
          </div>
        </section>

        <MiniQuizDemo questions={exam.demoQuestions} lang={lang} ctaPath={ctaPath} />

        <section className="mt-7 grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7 lg:col-span-5">
            <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-cyan-700">
              <Layers size={15} />
              {lang === "hi" ? "हाई-यील्ड विषय वेटेज" : "High-Yield Subject Weightage"}
            </div>
            <h2 className="mt-1.5 text-xl font-black text-slate-950 sm:text-2xl">
              {lang === "hi" ? "विषय-वार अंक वितरण" : "Subject-Wise Weightage Split"}
            </h2>
            <div className="mt-5 flex h-5 w-full overflow-hidden rounded-full bg-slate-100">
              {exam.weightage.map((seg) => (
                <div key={seg.label} style={{ width: `${seg.percent}%` }} className={`${seg.color} transition-all`} title={`${seg.label}: ${seg.percent}%`} />
              ))}
            </div>
            <div className="mt-4 space-y-2.5">
              {exam.weightage.map((seg) => (
                <div key={seg.label} className="flex items-center justify-between rounded-xl bg-slate-50 px-3.5 py-2.5 text-sm font-bold text-slate-800">
                  <span className="flex items-center gap-2.5">
                    <span className={`h-3 w-3 rounded-full ${seg.color}`} />
                    {seg.label}
                  </span>
                  <span className="font-black text-slate-950">{seg.percent}%</span>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7 lg:col-span-7">
            <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-cyan-700">
              <BookOpen size={15} />
              {lang === "hi" ? "नवीनतम परीक्षा पैटर्न" : "Latest Exam Pattern"}
            </div>
            <h2 className="mt-1.5 text-xl font-black text-slate-950 sm:text-2xl">
              {lang === "hi" ? "परीक्षा संरचना और मार्किंग स्कीम" : "Exam Pattern & Marking Scheme"}
            </h2>
            <div className="mt-4 overflow-x-auto rounded-2xl border border-slate-200">
              <table className="w-full text-left text-sm">
                <thead className="bg-[#0B162C] text-xs font-extrabold uppercase tracking-wider text-cyan-200">
                  <tr>
                    <th className="px-4 py-3">Stage / Paper</th>
                    <th className="px-4 py-3">Questions</th>
                    <th className="px-4 py-3">Marks</th>
                    <th className="px-4 py-3">Duration</th>
                    <th className="px-4 py-3">Negative</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 bg-white font-semibold text-slate-700">
                  {exam.pattern.map((row) => (
                    <tr key={row.stage} className="hover:bg-slate-50">
                      <td className="px-4 py-3 font-extrabold text-slate-950">{row.stage}</td>
                      <td className="px-4 py-3">{row.questions}</td>
                      <td className="px-4 py-3">{row.marks}</td>
                      <td className="px-4 py-3">{row.duration}</td>
                      <td className="px-4 py-3 text-rose-700">{row.negative}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <h3 className="mt-5 text-base font-black text-slate-950">
              {lang === "hi" ? "प्रमुख सिलेबस हाइलाइट्स" : "Key Syllabus Highlights"}
            </h3>
            <ul className="mt-2.5 space-y-2 text-sm font-medium text-slate-700">
              {exam.syllabusSummary.map((point) => (
                <li key={point} className="flex items-start gap-2">
                  <CheckCircle2 size={16} className="mt-0.5 shrink-0 text-emerald-600" />
                  <span>{point}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {exam.faqs && exam.faqs.length > 0 && (
          <section className="mt-7 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-8">
            <span className="text-xs font-extrabold uppercase tracking-wider text-cyan-700">FAQs</span>
            <h2 className="mt-1 text-2xl font-black text-slate-950 sm:text-3xl">
              {lang === "hi" ? "अक्सर पूछे जाने वाले प्रश्न" : "Frequently Asked Questions"}
            </h2>
            <div className="mt-4 divide-y divide-slate-200 rounded-2xl border border-slate-200">
              {exam.faqs.map((faq, idx) => {
                const isOpen = openFaq === idx;
                return (
                  <div key={faq.q.en} className="p-4 sm:p-5">
                    <button type="button" onClick={() => setOpenFaq(isOpen ? -1 : idx)} className="flex w-full items-center justify-between gap-4 text-left">
                      <span className="text-base font-extrabold text-slate-950">{faq.q[lang] || faq.q.en}</span>
                      <ChevronDown size={18} className={`shrink-0 text-slate-500 transition-transform ${isOpen ? "rotate-180 text-cyan-700" : ""}`} />
                    </button>
                    {isOpen && (
                      <p className="mt-2.5 text-sm font-medium leading-relaxed text-slate-700 sm:text-base">{faq.a[lang] || faq.a.en}</p>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        )}

        <section className="mt-7 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
          <h2 className="text-lg font-black text-slate-950 sm:text-xl">
            {lang === "hi" ? "अन्य लोकप्रिय फ्री मॉक टेस्ट हब" : "Explore More Free Exam Hubs"}
          </h2>
          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {relatedExams.map((rel) => (
              <Link key={rel.slug} to={rel.path} className="flex items-center justify-between rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3.5 text-sm font-extrabold text-slate-900 transition hover:border-cyan-400 hover:bg-cyan-50/50">
                <span className="flex items-center gap-2.5">
                  <ExamBadgeIcon type={rel.iconType} size="md" />
                  <span>{rel.h1[lang] || rel.h1.en}</span>
                </span>
                <ArrowRight size={15} className="shrink-0 text-cyan-700" />
              </Link>
            ))}
          </div>
        </section>
      </main>

      <SeoFooter />
    </div>
  );
}

export default PublicExamSeoPage;
