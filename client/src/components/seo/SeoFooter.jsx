import { Link } from "react-router-dom";
import { Heart, Sparkles } from "lucide-react";
import BrandLogo from "../common/BrandLogo";
import { LEGAL_CONFIG } from "../../constants/legalConfig";

function SeoFooter() {
  const year = new Date().getFullYear();

  return (
    <footer className="mt-10 border-t border-slate-800 bg-[#0B162C] text-slate-300">
      {/* Student-First Promise Strip */}
      <div className="border-b border-slate-800/80 bg-[#0E203C]/80">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-3 px-4 py-5 sm:flex-row sm:items-center sm:px-6">
          <div className="flex items-start gap-3">
            <span className="mt-0.5 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-cyan-500/15 text-cyan-300">
              <Sparkles size={18} />
            </span>
            <div>
              <p className="text-sm font-extrabold text-white sm:text-base">
                Built for Serious Students — Village to City, Equal Exam Preparation
              </p>
              <p className="mt-0.5 text-xs font-medium text-slate-300 sm:text-sm">
                No ad popups, no time waste — just exam-level bilingual mock tests, deep
                Concept &amp; Ranker&apos;s Point explanations, and your personal Mistake Notebook.
              </p>
            </div>
          </div>
          <Link
            to="/register"
            className="shrink-0 rounded-xl bg-cyan-500 px-4 py-2 text-xs font-extrabold text-slate-950 transition hover:bg-cyan-400 sm:text-sm"
          >
            Join Free Today →
          </Link>
        </div>
      </div>

      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-3">
            <Link to="/" className="inline-block" aria-label="RankPe Home">
              <BrandLogo size="sidebar" theme="dark" subtitle="Online Mock Test Platform" />
            </Link>
            <p className="text-sm leading-relaxed text-slate-400">
              Distraction-free bilingual CBT mock tests, structured test series, chapter-wise
              drills, and PYQs for UPSC, BPSC, SSC, Railway, Bihar Police &amp; Bihar Board
              (10th &amp; 12th).
            </p>
            <p className="text-xs font-semibold text-slate-400">
              Support:{" "}
              <a href={`mailto:${LEGAL_CONFIG.supportEmail}`} className="text-cyan-300 hover:underline">
                {LEGAL_CONFIG.supportEmail}
              </a>
            </p>
          </div>

          <div>
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-cyan-300">
              UPSC, BPSC &amp; SSC Mock Tests
            </h3>
            <ul className="mt-3 space-y-2 text-sm font-medium">
              <li><Link to="/upsc-mock-test" className="hover:text-white">UPSC CSE, CDS, CAPF &amp; NDA Mock Test</Link></li>
              <li><Link to="/bpsc-mock-test" className="hover:text-white">BPSC CCE Prelims &amp; TRE Teacher</Link></li>
              <li><Link to="/bihar-police-daroga-bssc-mock-test" className="hover:text-white">Bihar Police, Daroga (SI) &amp; BSSC</Link></li>
              <li><Link to="/ssc-cgl-mock-test" className="hover:text-white">SSC CGL Tier-1 &amp; Tier-2 Mock Test</Link></li>
              <li><Link to="/ssc-chsl-mock-test" className="hover:text-white">SSC CHSL (10+2) Mock Test</Link></li>
              <li><Link to="/ssc-gd-mock-test" className="hover:text-white">SSC GD Constable Mock Test</Link></li>
              <li><Link to="/ssc-mts-cpo-steno-mock-test" className="hover:text-white">SSC MTS, CPO &amp; Stenographer</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-cyan-300">
              Railway, Bihar Board &amp; Free Hubs
            </h3>
            <ul className="mt-3 space-y-2 text-sm font-medium">
              <li><Link to="/free-mock-test" className="hover:text-white">Free Online Mock Test Hub</Link></li>
              <li><Link to="/free-test-series" className="hover:text-white">Free Test Series (All Exams)</Link></li>
              <li><Link to="/rrb-ntpc-mock-test" className="hover:text-white">RRB NTPC CBT-1 &amp; CBT-2 Mock Test</Link></li>
              <li><Link to="/rrb-group-d-mock-test" className="hover:text-white">RRB Group D Level-1 Mock Test</Link></li>
              <li><Link to="/rrb-alp-technician-mock-test" className="hover:text-white">RRB ALP &amp; Technician Mock Test</Link></li>
              <li><Link to="/bihar-board-class-12-mock-test" className="hover:text-white">Bihar Board Class 12th Mock Test</Link></li>
              <li><Link to="/bihar-board-class-10-mock-test" className="hover:text-white">Bihar Board Class 10th Mock Test</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-cyan-300">
              Official Channels &amp; Legal
            </h3>
            <ul className="mt-3 space-y-2 text-sm font-medium">
              <li><a href={LEGAL_CONFIG.telegramBoard} target="_blank" rel="noopener noreferrer" className="hover:text-white">Bihar Board Telegram (@RankPeBoard)</a></li>
              <li><a href={LEGAL_CONFIG.telegramGovt} target="_blank" rel="noopener noreferrer" className="hover:text-white">Govt Exams Telegram (@RankPeIn)</a></li>
              <li><Link to="/privacy-policy" className="hover:text-white">Privacy Policy</Link></li>
              <li><Link to="/terms" className="hover:text-white">Terms &amp; Conditions</Link></li>
              <li><Link to="/refund-policy" className="hover:text-white">Refund &amp; Cancellation Policy</Link></li>
              <li><Link to="/contact" className="hover:text-white">Contact &amp; Student Support</Link></li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-2 border-t border-slate-800 pt-6 text-xs text-slate-400 sm:flex-row">
          <p className="font-semibold text-slate-300">
            © {year} {LEGAL_CONFIG.brandName}. All Rights Reserved.
          </p>
          <p className="inline-flex items-center gap-1.5 font-semibold text-slate-300">
            Made with <Heart size={13} className="fill-rose-500 text-rose-500" /> for Indian Students &amp; Aspirants
          </p>
        </div>
      </div>
    </footer>
  );
}

export default SeoFooter;
