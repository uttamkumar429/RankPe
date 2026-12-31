export const HOMEPAGE_DEMO_QUESTIONS = [
  {
    id: "home-q1",
    examTag: "Polity • UPSC / BPSC / SSC",
    question: {
      en: "Which Article of the Indian Constitution empowers the Supreme Court to issue writs for the enforcement of Fundamental Rights?",
      hi: "भारतीय संविधान का कौन सा अनुच्छेद सर्वोच्च न्यायालय को मौलिक अधिकारों के प्रवर्तन के लिए रिट जारी करने की शक्ति देता है?",
    },
    options: [
      { key: "A", en: "Article 32", hi: "अनुच्छेद 32" },
      { key: "B", en: "Article 226", hi: "अनुच्छेद 226" },
      { key: "C", en: "Article 136", hi: "अनुच्छेद 136" },
      { key: "D", en: "Article 143", hi: "अनुच्छेद 143" },
    ],
    correctKey: "A",
    explanation: {
      concept: {
        en: "Article 32 guarantees the Right to Constitutional Remedies and empowers the Supreme Court to issue five writs — Habeas Corpus, Mandamus, Prohibition, Certiorari, and Quo Warranto — to protect Fundamental Rights.",
        hi: "अनुच्छेद 32 संवैधानिक उपचारों के अधिकार की गारंटी देता है और सर्वोच्च न्यायालय को मौलिक अधिकारों की रक्षा के लिए 5 प्रकार की रिट (बंदी प्रत्यक्षीकरण, परमादेश, प्रतिषेध, उत्प्रेषण और अधिकार पृच्छा) जारी करने की शक्ति देता है।",
      },
      rankerPoint: {
        en: [
          "Dr. B. R. Ambedkar called Article 32 the 'Heart and Soul of the Indian Constitution' because without it, Fundamental Rights cannot be enforced.",
          "Article 226 (High Court Writ Power): High Courts can issue writs for BOTH Fundamental Rights and ordinary Legal Rights — making High Court writ jurisdiction wider than the Supreme Court's.",
          "Article 136 (Special Leave Petition - SLP): Gives the Supreme Court discretionary power to grant special leave to appeal from any judgment or order passed by any court or tribunal in India.",
          "Article 143 (Advisory Jurisdiction): Allows the President of India to seek the Supreme Court's opinion on any question of law or fact of public importance (this advice is not binding on the President).",
        ],
        hi: [
          "डॉ. बी. आर. अंबेडकर ने अनुच्छेद 32 को 'भारतीय संविधान का हृदय और आत्मा' कहा था क्योंकि इसके बिना मौलिक अधिकार लागू नहीं हो सकते।",
          "अनुच्छेद 226 (उच्च न्यायालय की रिट शक्ति): उच्च न्यायालय मौलिक अधिकारों के साथ-साथ सामान्य कानूनी अधिकारों (Legal Rights) के लिए भी रिट जारी कर सकता है — इसलिए HC का रिट क्षेत्राधिकार SC से अधिक व्यापक है।",
          "अनुच्छेद 136 (विशेष अनुमति याचिका - SLP): यह सर्वोच्च न्यायालय को भारत के किसी भी न्यायालय या न्यायाधिकरण (Tribunal) के निर्णय के विरुद्ध अपील की विशेष अनुमति देने का विवेकाधिकार देता है।",
          "अनुच्छेद 143 (परामर्शदायी क्षेत्राधिकार): इसके तहत राष्ट्रपति किसी सार्वजनिक महत्व के कानूनी या तथ्यात्मक विषय पर सर्वोच्च न्यायालय से सलाह मांग सकते हैं (यह सलाह राष्ट्रपति पर बाध्यकारी नहीं होती)।",
        ],
      },
      optionAnalysis: {
        en: "Article 226 empowers High Courts to issue writs; Article 136 deals with Special Leave to Appeal (SLP); Article 143 covers the President's power to consult the Supreme Court.",
        hi: "अनुच्छेद 226 उच्च न्यायालय की रिट शक्ति से, अनुच्छेद 136 विशेष अनुमति अपील (SLP) से और अनुच्छेद 143 राष्ट्रपति द्वारा सर्वोच्च न्यायालय से परामर्श लेने से संबंधित है।",
      },
    },
  },
  {
    id: "home-q2",
    examTag: "General Science • Railway / Bihar Board",
    question: {
      en: "What is the SI unit of electrical resistance?",
      hi: "विद्युत प्रतिरोध (Electrical Resistance) का SI मात्रक क्या है?",
    },
    options: [
      { key: "A", en: "Ampere", hi: "एम्पियर (Ampere)" },
      { key: "B", en: "Volt", hi: "वोल्ट (Volt)" },
      { key: "C", en: "Ohm", hi: "ओम (Ohm)" },
      { key: "D", en: "Watt", hi: "वाट (Watt)" },
    ],
    correctKey: "C",
    explanation: {
      concept: {
        en: "By Ohm's Law (V = IR), electrical resistance R = V / I. Its SI unit is Ohm (Ω), where 1 Ohm = 1 Volt / 1 Ampere.",
        hi: "ओम के नियम (V = IR) के अनुसार, विद्युत प्रतिरोध R = V / I होता है। इसका SI मात्रक ओम (Ω) है, जहाँ 1 ओम = 1 वोल्ट / 1 एम्पियर होता है।",
      },
      rankerPoint: {
        en: [
          "Ampere (A) is the SI unit of Electric Current (I = Q / t; 1 Ampere = 1 Coulomb/second) — measured by an Ammeter connected in series.",
          "Volt (V) is the SI unit of Electric Potential & Potential Difference (V = W / Q; 1 Volt = 1 Joule/Coulomb) — measured by a Voltmeter connected in parallel.",
          "Watt (W) is the SI unit of Electric Power (P = V × I = I²R = V²/R; 1 Watt = 1 Joule/second; 1 Horsepower = 746 Watts).",
          "Resistivity (Specific Resistance, ρ) has the SI unit Ohm-meter (Ω·m), whereas Electrical Conductance (G = 1/R) is measured in Siemens (S) or Mho.",
        ],
        hi: [
          "एम्पियर (Ampere - A) विद्युत धारा (Electric Current) का SI मात्रक है (1 एम्पियर = 1 कूलॉम/सेकंड) — इसे श्रेणीक्रम (Series) में जुड़े अमीटर से मापा जाता है।",
          "वोल्ट (Volt - V) विद्युत विभव व विभवांतर (Potential Difference) का SI मात्रक है (1 वोल्ट = 1 जूल/कूलॉम) — इसे समानांतर (Parallel) में जुड़े वोल्टमीटर से मापा जाता है।",
          "वाट (Watt - W) विद्युत शक्ति (Electric Power) का SI मात्रक है (P = V × I = I²R; 1 वाट = 1 जूल/सेकंड; 1 अश्वशक्ति = 746 वाट)।",
          "प्रतिरोधकता (Resistivity, ρ) का SI मात्रक ओम-मीटर (Ω·m) होता है, जबकि विद्युत चालकता (Conductance) का SI मात्रक सीमेंस (Siemens / Mho) होता है।",
        ],
      },
      optionAnalysis: {
        en: "Ampere measures electric current; Volt measures electric potential difference; Watt measures electrical power — only Ohm measures electrical resistance.",
        hi: "एम्पियर विद्युत धारा का, वोल्ट विद्युत विभवांतर का और वाट विद्युत शक्ति का मात्रक है — केवल ओम (Ohm) विद्युत प्रतिरोध का SI मात्रक है।",
      },
    },
  },
  {
    id: "home-q3",
    examTag: "Quantitative Aptitude • SSC / RRB",
    question: {
      en: "If a train 180 m long crosses a pole in 9 seconds, what is its speed in km/h?",
      hi: "यदि 180 मीटर लंबी एक ट्रेन एक खंभे को 9 सेकंड में पार करती है, तो उसकी गति किमी/घंटा में क्या है?",
    },
    options: [
      { key: "A", en: "60 km/h", hi: "60 किमी/घंटा" },
      { key: "B", en: "72 km/h", hi: "72 किमी/घंटा" },
      { key: "C", en: "80 km/h", hi: "80 किमी/घंटा" },
      { key: "D", en: "54 km/h", hi: "54 किमी/घंटा" },
    ],
    correctKey: "B",
    explanation: {
      concept: {
        en: "When a train crosses a stationary pole, distance covered equals the train's own length. Speed = 180 / 9 = 20 m/s. Converting to km/h: 20 × (18 / 5) = 72 km/h.",
        hi: "जब ट्रेन किसी खंभे को पार करती है, तो तय की गई दूरी ट्रेन की लंबाई के बराबर होती है। गति = 180 / 9 = 20 मी/से। किमी/घंटा में बदलने पर: 20 × (18 / 5) = 72 किमी/घंटा।",
      },
      rankerPoint: {
        en: [
          "Unit Conversion Rule: Multiply by 18/5 to convert m/s → km/h, and multiply by 5/18 to convert km/h → m/s.",
          "Golden Mental Speed Table: 5 m/s = 18 km/h | 10 m/s = 36 km/h | 15 m/s = 54 km/h | 20 m/s = 72 km/h | 25 m/s = 90 km/h.",
          "Crossing a Pole/Man: Distance = Train Length (L). Crossing a Platform/Bridge: Distance = Train Length (L) + Platform Length (P).",
        ],
        hi: [
          "इकाई रूपांतरण नियम: m/s को km/h में बदलने के लिए 18/5 से गुणा करें, और km/h को m/s में बदलने के लिए 5/18 से गुणा करें।",
          "गोल्डन स्पीड टेबल (सीधा याद रखें): 5 मी/से = 18 किमी/घंटा | 10 मी/से = 36 किमी/घंटा | 15 मी/से = 54 किमी/घंटा | 20 मी/से = 72 किमी/घंटा | 25 मी/से = 90 किमी/घंटा।",
          "खंभे या व्यक्ति को पार करने पर दूरी = ट्रेन की लंबाई; प्लेटफॉर्म या पुल को पार करने पर दूरी = ट्रेन की लंबाई + प्लेटफॉर्म की लंबाई।",
        ],
      },
      optionAnalysis: {
        en: "54 km/h corresponds to 15 m/s; 60 km/h equals 16.67 m/s; 80 km/h equals 22.22 m/s — only 72 km/h equals 20 m/s.",
        hi: "54 किमी/घंटा = 15 मी/से, 60 किमी/घंटा = 16.67 मी/से और 80 किमी/घंटा = 22.22 मी/से होता है — केवल 72 किमी/घंटा ही 20 मी/से के बराबर है।",
      },
    },
  },
];

export const EXAM_HUB_CARDS = [
  {
    id: "upsc",
    iconType: "upsc",
    title: { en: "UPSC Exams", hi: "UPSC परीक्षाएं" },
    subtitle: { en: "CSE Prelims (GS & CSAT), CDS, CAPF AC, NDA & EPFO", hi: "CSE प्रीलिम्स (GS & CSAT), CDS, CAPF AC, NDA व EPFO" },
    path: "/upsc-mock-test",
    accent: "from-indigo-600 to-blue-700",
    links: [{ label: "UPSC CSE / CDS / NDA", path: "/upsc-mock-test" }],
  },
  {
    id: "bpsc",
    iconType: "bpsc",
    title: { en: "BPSC & Bihar State", hi: "BPSC और बिहार राज्य परीक्षाएं" },
    subtitle: { en: "BPSC CCE, TRE Teacher, CDPO, AEDO, Bihar Daroga (SI), Constable & BSSC", hi: "BPSC CCE, TRE शिक्षक, CDPO, AEDO, बिहार दरोगा (SI), पुलिस व BSSC" },
    path: "/bpsc-mock-test",
    accent: "from-cyan-600 to-teal-700",
    links: [
      { label: "BPSC CCE / TRE / CDPO / AEDO", path: "/bpsc-mock-test" },
      { label: "Bihar Police / Daroga / BSSC", path: "/bihar-police-daroga-bssc-mock-test" },
    ],
  },
  {
    id: "ssc",
    iconType: "ssc",
    title: { en: "SSC Exams", hi: "SSC परीक्षाएं" },
    subtitle: { en: "SSC CGL, CHSL, GD Constable, MTS, CPO & Stenographer", hi: "SSC CGL, CHSL, GD कांस्टेबल, MTS, CPO व स्टेनोग्राफर" },
    path: "/ssc-cgl-mock-test",
    accent: "from-amber-600 to-orange-600",
    links: [
      { label: "SSC CGL", path: "/ssc-cgl-mock-test" },
      { label: "SSC CHSL", path: "/ssc-chsl-mock-test" },
      { label: "SSC GD", path: "/ssc-gd-mock-test" },
      { label: "MTS / CPO / Steno", path: "/ssc-mts-cpo-steno-mock-test" },
    ],
  },
  {
    id: "railway",
    iconType: "railway",
    title: { en: "Railway (RRB) Exams", hi: "रेलवे (RRB) परीक्षाएं" },
    subtitle: { en: "RRB NTPC CBT-1/2, Station Master, Group D Level-1, ALP & Technician", hi: "RRB NTPC CBT-1/2, स्टेशन मास्टर, ग्रुप D लेवल-1, ALP व टेक्नीशियन" },
    path: "/rrb-ntpc-mock-test",
    accent: "from-rose-600 to-red-700",
    links: [
      { label: "RRB NTPC", path: "/rrb-ntpc-mock-test" },
      { label: "RRB Group D", path: "/rrb-group-d-mock-test" },
      { label: "ALP & Technician", path: "/rrb-alp-technician-mock-test" },
      { label: "Station Master", path: "/rrb-ntpc-mock-test" },
    ],
  },
  {
    id: "bihar-board",
    iconType: "bihar-board",
    title: { en: "Bihar Board (BSEB)", hi: "बिहार बोर्ड (BSEB)" },
    subtitle: { en: "Class 12th (Science, Arts, Commerce) & Class 10th Matric", hi: "कक्षा 12वीं (साइंस, आर्ट्स, कॉमर्स) और कक्षा 10वीं मैट्रिक" },
    path: "/bihar-board-class-12-mock-test",
    accent: "from-orange-500 to-amber-600",
    links: [
      { label: "Class 12th (Inter)", path: "/bihar-board-class-12-mock-test" },
      { label: "Class 10th (Matric)", path: "/bihar-board-class-10-mock-test" },
    ],
  },
  {
    id: "all-free",
    iconType: "all-free",
    title: { en: "Free Mock & Test Series Hub", hi: "फ्री मॉक और टेस्ट सीरीज हब" },
    subtitle: { en: "All Free Full-Length CBT Mocks, Chapter Tests & PYQs", hi: "सभी फ्री फुल-लेंथ CBT मॉक टेस्ट, चैप्टर टेस्ट और PYQs" },
    path: "/free-mock-test",
    accent: "from-slate-800 to-slate-900",
    links: [
      { label: "Free Mock Tests", path: "/free-mock-test" },
      { label: "Free Test Series", path: "/free-test-series" },
    ],
  },
];

function makeExamEntry(cfg) {
  return { ...cfg, demoQuestions: cfg.demoQuestions || HOMEPAGE_DEMO_QUESTIONS };
}

export const SEO_EXAMS_MAP = {
  "free-mock-test": makeExamEntry({
    slug: "free-mock-test",
    iconType: "all-free",
    path: "/free-mock-test",
    category: "All India Hub",
    badge: "Free Online Mock Tests",
    title: "Free Online Mock Test 2026 — UPSC, BPSC, SSC, Railway & Bihar Board | RankPe",
    description: "Attempt free online mock tests in Hindi & English on RankPe. Practice real CBT exam-interface mocks for UPSC, BPSC, SSC CGL, CHSL, GD, RRB NTPC, Group D, ALP, Bihar Police & Bihar Board 10th/12th.",
    keywords: "free online mock test, online mock test, RankPe mock test, online practice platform, free CBT mock test India, bilingual mock test",
    h1: { en: "Free Online Mock Test & Practice Platform", hi: "फ्री ऑनलाइन मॉक टेस्ट और प्रैक्टिस प्लेटफॉर्म" },
    subtitle: {
      en: "Experience real CBT mock tests in Hindi & English with instant rank analysis, Mistake Notebook, and multi-line Concept & Ranker's Point explanations — zero ads, zero distractions.",
      hi: "हिंदी और अंग्रेजी में रियल CBT मॉक टेस्ट का अनुभव लें — तुरंत रैंक विश्लेषण, मिस्टेक नोटबुक और अलग-अलग लाइन में Concept व Ranker's Point व्याख्या के साथ।",
    },
    subExams: ["UPSC CSE / CDS / NDA", "BPSC CCE & TRE", "SSC CGL / CHSL / GD", "RRB NTPC / Group D / ALP", "Bihar Police & Daroga", "Bihar Board 10th & 12th"],
    weightage: [
      { label: "General Awareness / GS", percent: 35, color: "bg-cyan-500" },
      { label: "Quantitative Aptitude", percent: 25, color: "bg-blue-600" },
      { label: "Reasoning & Logic", percent: 20, color: "bg-indigo-600" },
      { label: "English / Hindi & Core", percent: 20, color: "bg-emerald-500" },
    ],
    pattern: [
      { stage: "Competitive Full Mock", questions: "100–150 Qs", marks: "100–200 Marks", duration: "60–120 Mins", negative: "1/3 or 1/4th" },
      { stage: "Bihar Board Objective Mock", questions: "70–100 Qs", marks: "35–50 Marks", duration: "60 Mins", negative: "No Negative" },
      { stage: "Chapter-Wise Practice", questions: "25–50 Qs", marks: "25–100 Marks", duration: "20–30 Mins", negative: "Exam Specific" },
    ],
    syllabusSummary: [
      "Full-length exam-level CBT mock tests aligned with latest 2026 UPSC, BPSC, SSC, RRB & BSEB patterns",
      "Chapter-wise tests across Maths, Reasoning, General Awareness, Science, English, and Board subjects",
      "Bilingual Hindi + English instant switcher inside every test and solution screen",
      "Automatic Mistake Notebook and Saved Bookmarks for smart revision before exam day",
    ],
    freeMocks: [
      { title: "All-India Free SSC CGL Tier-1 Full Mock #01", questions: 100, duration: 60, tag: "SSC CGL" },
      { title: "RRB NTPC CBT-1 Free Full-Length Mock #01", questions: 100, duration: 90, tag: "Railway" },
      { title: "BPSC CCE Prelims Free GS Full Mock #01", questions: 150, duration: 120, tag: "BPSC" },
      { title: "UPSC CSE Prelims GS Paper-1 Free Mock #01", questions: 100, duration: 120, tag: "UPSC" },
      { title: "Bihar Board Class 12th Science/Arts Free Mock #01", questions: 70, duration: 60, tag: "BSEB 12th" },
    ],
    faqs: [
      {
        q: { en: "Are online mock tests on RankPe really free?", hi: "क्या RankPe पर ऑनलाइन मॉक टेस्ट सच में फ्री हैं?" },
        a: { en: "Yes. RankPe provides full-length free mock tests, chapter-wise quizzes, and PYQs across UPSC, BPSC, SSC, Railway, Bihar Police, and Bihar Board 10th & 12th.", hi: "हाँ। RankPe पर UPSC, BPSC, SSC, Railway, Bihar Police और Bihar Board 10वीं व 12वीं के लिए फुल-लेंथ फ्री मॉक टेस्ट, चैप्टर टेस्ट और PYQs उपलब्ध हैं।" },
      },
      {
        q: { en: "Can I attempt mock tests in both Hindi and English?", hi: "क्या मैं हिंदी और अंग्रेजी दोनों भाषाओं में मॉक टेस्ट दे सकता हूँ?" },
        a: { en: "Yes, every major competitive and board mock test on RankPe supports instant bilingual switching between Hindi and English.", hi: "हाँ, RankPe के सभी प्रमुख मॉक टेस्ट में हिंदी और अंग्रेजी के बीच तुरंत भाषा बदलने की सुविधा है।" },
      },
      {
        q: { en: "What makes RankPe explanations better than other platforms?", hi: "RankPe के उत्तर की व्याख्या (Explanation) अन्य प्लेटफॉर्म से बेहतर क्यों है?" },
        a: { en: "Instead of one-line answer keys, RankPe gives structured multi-line solutions covering Concept, Ranker's Point, and Option Analysis so you learn 3–4 exam facts per question.", hi: "केवल एक लाइन का उत्तर देने के बजाय, RankPe हर प्रश्न में Concept, Ranker's Point और Option Analysis अलग-अलग लाइन में देता है।" },
      },
    ],
  }),

  "free-test-series": makeExamEntry({
    slug: "free-test-series",
    iconType: "all-free",
    path: "/free-test-series",
    category: "Test Series Hub",
    badge: "Structured Free Test Series",
    title: "Free Test Series 2026 — Board, UPSC, BPSC, SSC & Railway | RankPe",
    description: "Explore structured free test series on RankPe for UPSC, BPSC, SSC CGL, CHSL, GD, RRB NTPC, Group D, ALP, Bihar Police Daroga & Bihar Board 10th/12th with real rank & detailed solutions.",
    keywords: "free test series, test series online, RankPe test series, SSC free test series, Railway free test series, BPSC test series, Bihar Board test series",
    h1: { en: "Free Online Test Series for Govt & Board Exams", hi: "सरकारी और बोर्ड परीक्षाओं के लिए फ्री ऑनलाइन टेस्ट सीरीज" },
    subtitle: {
      en: "Practice exam-oriented full-length, sectional, and previous-year test series with detailed accuracy analytics, leaderboard rank, and bilingual solutions.",
      hi: "फुल-लेंथ, सेक्शनल और पिछले वर्षों के प्रश्नों वाली संरचित टेस्ट सीरीज का अभ्यास करें — सटीकता विश्लेषण और द्विभाषी समाधान के साथ।",
    },
    subExams: ["Full-Length Test Series", "Sectional & Chapter Series", "Previous Year Paper Series", "Bihar Board Stream-Wise Series"],
    weightage: [
      { label: "Full-Length Mocks", percent: 45, color: "bg-blue-600" },
      { label: "Chapter-Wise Tests", percent: 25, color: "bg-cyan-500" },
      { label: "Previous Year Papers", percent: 20, color: "bg-indigo-600" },
      { label: "Current Affairs Drills", percent: 10, color: "bg-emerald-500" },
    ],
    pattern: [
      { stage: "SSC & Railway Series", questions: "100–150 Qs/Test", marks: "100–450 Marks", duration: "60–135 Mins", negative: "Yes (Exam Rule)" },
      { stage: "UPSC & BPSC Series", questions: "100–150 Qs/Test", marks: "150–200 Marks", duration: "120 Mins", negative: "1/3rd" },
      { stage: "Bihar Board Series", questions: "70–100 Qs/Test", marks: "35–50 Marks", duration: "60 Mins", negative: "No Negative" },
    ],
    syllabusSummary: [
      "Goal-focused Test Series grouped cleanly by exam so students never face clutter",
      "Free full-length demo mock inside every series to test difficulty before committing",
      "Instant post-test analytics: score, accuracy %, time per question, and weak topic detection",
      "Automatic saving of incorrect questions into your personal Mistake Notebook",
    ],
    freeMocks: [
      { title: "SSC CGL 2026 Tier-1 + Tier-2 Test Series (Free Mock 01)", questions: 100, duration: 60, tag: "SSC" },
      { title: "RRB NTPC CBT-1 & CBT-2 Test Series (Free Mock 01)", questions: 100, duration: 90, tag: "Railway" },
      { title: "RRB ALP & Technician Test Series (Free Mock 01)", questions: 75, duration: 60, tag: "ALP / Tech" },
      { title: "BPSC CCE & TRE Teacher Test Series (Free Mock 01)", questions: 150, duration: 120, tag: "BPSC" },
      { title: "Bihar Board Class 12th Stream-Wise Test Series (Free Mock 01)", questions: 70, duration: 60, tag: "BSEB" },
    ],
    faqs: [
      {
        q: { en: "How is a Test Series different from a single Mock Test?", hi: "टेस्ट सीरीज एक सामान्य मॉक टेस्ट से कैसे अलग है?" },
        a: { en: "A Test Series is a complete step-by-step bundle of Full-Length mocks, Sectional tests, and PYQs designed to cover 100% of the official syllabus progressively.", hi: "टेस्ट सीरीज फुल-लेंथ मॉक, सेक्शनल टेस्ट और PYQs का एक संपूर्ण बंडल है जो पूरे सिलेबस को क्रमबद्ध तरीके से कवर करता है।" },
      },
      {
        q: { en: "Can I review solutions anytime after submitting a test?", hi: "क्या मैं टेस्ट सबमिट करने के बाद कभी भी समाधान देख सकता हूँ?" },
        a: { en: "Yes, you get unlimited solution review with detailed bilingual explanations and automatic Mistake Notebook syncing.", hi: "हाँ, आप टेस्ट के बाद कभी भी पूरे द्विभाषी समाधान देख सकते हैं और गलत प्रश्न अपने आप मिस्टेक नोटबुक में सेव हो जाते हैं।" },
      },
    ],
  }),

  "upsc-mock-test": makeExamEntry({
    slug: "upsc-mock-test",
    iconType: "upsc",
    path: "/upsc-mock-test",
    category: "UPSC Exams",
    badge: "UPSC Prelims, CDS, CAPF, NDA & EPFO",
    title: "UPSC Mock Test 2026 Free Online — CSE Prelims (GS & CSAT), CDS, CAPF & NDA | RankPe",
    description: "Attempt free UPSC mock tests online in Hindi & English on RankPe. Practice statement-based GS Paper-1, CSAT, CDS, CAPF AC, NDA & EPFO tests with conceptual multi-line explanations.",
    keywords: "UPSC mock test, UPSC prelims mock test free, UPSC CSE test series, CDS mock test, CAPF AC mock test, NDA mock test, UPSC EPFO mock test",
    h1: { en: "UPSC Mock Test & Free Prelims Test Series", hi: "UPSC मॉक टेस्ट और फ्री प्रीलिम्स टेस्ट सीरीज" },
    subtitle: {
      en: "Statement-based, assertion-reason, and pair-matching UPSC level questions for CSE Prelims (GS & CSAT), CDS, CAPF AC, NDA, and EPFO — completely bilingual.",
      hi: "UPSC CSE प्रीलिम्स (GS व CSAT), CDS, CAPF AC, NDA और EPFO के लिए कथन-आधारित और युग्म-मिलान प्रश्नों का द्विभाषी अभ्यास।",
    },
    subExams: ["UPSC CSE Prelims (GS Paper-1)", "UPSC CSAT (Paper-2)", "UPSC CDS (IMA/INA/AFA/OTA)", "UPSC CAPF (AC)", "UPSC NDA & NA", "UPSC EPFO (EO/AO & APFC)"],
    weightage: [
      { label: "Polity & Governance", percent: 20, color: "bg-indigo-600" },
      { label: "Economy & Environment", percent: 30, color: "bg-emerald-600" },
      { label: "History & Art Culture", percent: 20, color: "bg-amber-500" },
      { label: "Geography & Sci-Tech", percent: 30, color: "bg-cyan-500" },
    ],
    pattern: [
      { stage: "CSE Prelims GS-I", questions: "100 Qs", marks: "200 Marks", duration: "120 Mins", negative: "1/3rd (-0.66)" },
      { stage: "CSE Prelims CSAT", questions: "80 Qs", marks: "200 Marks (Qualifying 33%)", duration: "120 Mins", negative: "1/3rd (-0.83)" },
      { stage: "CDS / CAPF / NDA", questions: "100–150 Qs", marks: "100–300 Marks", duration: "120–150 Mins", negative: "1/3rd" },
    ],
    syllabusSummary: [
      "Indian Polity, Constitution, Governance, International Relations & Current Events of National Importance",
      "Ancient, Medieval, Modern Indian History, Art & Culture, and Indian National Movement",
      "Indian & World Geography, Biodiversity, Climate Change, Ecology, and General Science & Tech",
      "CSAT Comprehension, Logical Reasoning, Data Interpretation, and Basic Numeracy",
    ],
    freeMocks: [
      { title: "UPSC CSE Prelims 2026 GS Paper-1 Full Mock #01", questions: 100, duration: 120, tag: "CSE GS-I" },
      { title: "UPSC CSE Prelims CSAT Paper-2 Qualifying Mock #01", questions: 80, duration: 120, tag: "CSAT" },
      { title: "UPSC CDS General Knowledge & English Full Mock #01", questions: 120, duration: 120, tag: "CDS" },
      { title: "UPSC CAPF (AC) Paper-1 General Ability Mock #01", questions: 125, duration: 120, tag: "CAPF AC" },
      { title: "UPSC NDA GAT & Mathematics Practice Mock #01", questions: 150, duration: 150, tag: "NDA" },
    ],
    faqs: [
      {
        q: { en: "Which UPSC exams are covered on RankPe?", hi: "RankPe पर कौन-कौन सी UPSC परीक्षाएं कवर की जाती हैं?" },
        a: { en: "RankPe covers UPSC CSE Prelims (GS & CSAT), CDS, CAPF Assistant Commandant, NDA, and UPSC EPFO.", hi: "RankPe पर UPSC CSE प्रीलिम्स (GS व CSAT), CDS, CAPF असिस्टेंट कमांडेंट, NDA और EPFO की तैयारी होती है।" },
      },
      {
        q: { en: "Are UPSC explanations available in Hindi medium?", hi: "क्या UPSC प्रश्नों की व्याख्या हिंदी माध्यम में भी उपलब्ध है?" },
        a: { en: "Yes, all questions and multi-line Concept + Ranker's Point explanations are available in both English and pure Hindi.", hi: "हाँ, सभी प्रश्न और Concept व Ranker's Point की व्याख्या अंग्रेजी और शुद्ध हिंदी दोनों में उपलब्ध है।" },
      },
    ],
  }),

  "bpsc-mock-test": makeExamEntry({
    slug: "bpsc-mock-test",
    iconType: "bpsc",
    path: "/bpsc-mock-test",
    category: "BPSC Exams",
    badge: "BPSC CCE, TRE Teacher, CDPO & AEDO",
    title: "BPSC Mock Test 2026 Free Online — BPSC CCE Prelims, TRE Teacher, CDPO & AEDO | RankPe",
    description: "Attempt free BPSC mock tests online on RankPe. Practice 150Q BPSC CCE Prelims, BPSC TRE 3.0/4.0 Teacher, CDPO & Assistant tests with Bihar Special GK & bilingual explanations.",
    keywords: "BPSC mock test, BPSC prelims mock test free, BPSC TRE mock test, BPSC test series, Bihar Special GK mock test, BPSC CDPO mock test",
    h1: { en: "BPSC Mock Test & Free Bihar PSC Test Series", hi: "BPSC मॉक टेस्ट और फ्री बिहार लोक सेवा आयोग टेस्ट सीरीज" },
    subtitle: {
      en: "Targeted bilingual practice for 71st/72nd BPSC CCE Prelims, BPSC TRE (PRT/TGT/PGT), CDPO, AEDO, and Assistant exams with dedicated Bihar Special GK & History.",
      hi: "BPSC CCE प्रीलिम्स, BPSC TRE शिक्षक भर्ती, CDPO और सहायक परीक्षाओं के लिए बिहार विशेष GK व इतिहास सहित द्विभाषी मॉक टेस्ट।",
    },
    subExams: ["BPSC CCE Prelims (150 Qs)", "BPSC TRE Teacher (PRT / TGT / PGT)", "BPSC CDPO / AEDO", "BPSC Assistant & Auditor", "Bihar Special GK & Current Affairs"],
    weightage: [
      { label: "History + Bihar History", percent: 26, color: "bg-amber-600" },
      { label: "General Science", percent: 20, color: "bg-cyan-500" },
      { label: "Current Affairs & Bihar GK", percent: 24, color: "bg-blue-600" },
      { label: "Polity, Geo, Econ & Maths", percent: 30, color: "bg-emerald-600" },
    ],
    pattern: [
      { stage: "BPSC CCE Prelims", questions: "150 Qs", marks: "150 Marks", duration: "120 Mins", negative: "1/3rd (-0.33)" },
      { stage: "BPSC TRE Teacher", questions: "150 Qs (Lang + GS + Subject)", marks: "150 Marks", duration: "150 Mins", negative: "No Negative" },
      { stage: "BPSC CDPO / AEDO / Assistant", questions: "150 Qs", marks: "150 Marks", duration: "120 Mins", negative: "1/3rd" },
    ],
    syllabusSummary: [
      "Modern Indian History with special focus on Bihar's role in 1857 Revolt, Champaran Satyagraha & National Movement",
      "Bihar Special Geography, River Systems, Census, Budget, Economic Survey, and Welfare Schemes",
      "General Science (Physics, Chemistry, Biology — NCERT Class 6–10 level high-yield MCQs)",
      "Indian Polity, Economy, National/International Current Affairs, and 10 Quantitative Aptitude questions",
    ],
    freeMocks: [
      { title: "BPSC CCE Prelims 150Q Full-Length Free Mock #01", questions: 150, duration: 120, tag: "BPSC CCE" },
      { title: "BPSC TRE Teacher (GS + Subject) Free Mock #01", questions: 150, duration: 150, tag: "BPSC TRE" },
      { title: "Bihar Special GK & History High-Yield Sectional Mock", questions: 50, duration: 40, tag: "Bihar GK" },
      { title: "BPSC General Science NCERT Booster Mock #01", questions: 50, duration: 40, tag: "Science" },
    ],
    faqs: [
      {
        q: { en: "Does the BPSC mock test follow the 4-option and 1/3rd negative marking rule?", hi: "क्या BPSC मॉक टेस्ट 4 विकल्प और 1/3 नेगेटिव मार्किंग के नए नियम पर आधारित है?" },
        a: { en: "Yes, all BPSC CCE Prelims mocks on RankPe follow the latest 4-option format with 1/3rd negative marking and 150 questions in 120 minutes.", hi: "हाँ, RankPe के सभी BPSC CCE प्रीलिम्स मॉक टेस्ट नवीनतम 4-विकल्प और 1/3 नेगेटिव मार्किंग पैटर्न पर आधारित हैं।" },
      },
    ],
  }),

  "bihar-police-daroga-bssc-mock-test": makeExamEntry({
    slug: "bihar-police-daroga-bssc-mock-test",
    iconType: "bihar",
    path: "/bihar-police-daroga-bssc-mock-test",
    category: "Bihar State Exams",
    badge: "CSBC, BPSSC SI & BSSC",
    title: "Bihar Police, Daroga (SI) & BSSC Mock Test 2026 Free Online | RankPe",
    description: "Practice free Bihar Police Constable, BPSSC Bihar Daroga (SI) Prelims/Mains, and BSSC Inter Level & CGL mock tests online in Hindi & English on RankPe.",
    keywords: "Bihar Police mock test, Bihar Daroga mock test, BPSSC SI test series, BSSC Inter Level mock test, BSSC CGL mock test",
    h1: { en: "Bihar Police, Daroga (SI) & BSSC Free Mock Tests", hi: "बिहार पुलिस, दरोगा (SI) और BSSC फ्री मॉक टेस्ट" },
    subtitle: {
      en: "Strictly separated, exam-authentic mock tests for CSBC Bihar Police Constable, BPSSC Sub-Inspector (Daroga), and BSSC Inter & Graduate Level exams.",
      hi: "बिहार पुलिस कांस्टेबल (CSBC), बिहार दरोगा (BPSSC SI) और BSSC इंटर व स्नातक स्तरीय परीक्षाओं के लिए अलग-अलग सटीक मॉक टेस्ट।",
    },
    subExams: ["BPSSC Bihar Daroga (SI) Prelims & Mains", "CSBC Bihar Police Constable", "BSSC Inter Level (10+2)", "BSSC CGL (Graduate Level)", "Bihar Prohibition / Fireman"],
    weightage: [
      { label: "GK & Bihar GS", percent: 40, color: "bg-blue-600" },
      { label: "General Science", percent: 25, color: "bg-cyan-500" },
      { label: "Maths & Reasoning", percent: 25, color: "bg-indigo-600" },
      { label: "Hindi / Current Affairs", percent: 10, color: "bg-emerald-500" },
    ],
    pattern: [
      { stage: "Bihar Daroga (SI) Prelims", questions: "100 Qs", marks: "200 Marks", duration: "120 Mins", negative: "0.2 Marks" },
      { stage: "Bihar Police Constable", questions: "100 Qs", marks: "100 Marks", duration: "120 Mins", negative: "No Negative" },
      { stage: "BSSC Inter / CGL Prelims", questions: "150 Qs", marks: "600 Marks", duration: "135 Mins", negative: "-1 Mark" },
    ],
    syllabusSummary: [
      "Indian History, Polity, Geography, Economy, and Bihar State Special GK",
      "General Science (Physics, Chemistry, Biology) — high weightage in both BSSC and Daroga",
      "Arithmetic Maths & Mental Ability / Reasoning (50 Qs Reasoning + 25 Qs Maths in BSSC)",
      "Current Affairs & General Hindi (Qualifying paper for Daroga Mains & Constable)",
    ],
    freeMocks: [
      { title: "BPSSC Bihar Daroga (SI) Prelims Full Mock #01", questions: 100, duration: 120, tag: "Daroga SI" },
      { title: "CSBC Bihar Police Constable Full-Length Mock #01", questions: 100, duration: 120, tag: "Constable" },
      { title: "BSSC Inter Level (10+2) 150Q Full Mock #01", questions: 150, duration: 135, tag: "BSSC Inter" },
      { title: "BSSC CGL Graduate Level Full Mock #01", questions: 150, duration: 135, tag: "BSSC CGL" },
    ],
    faqs: [
      {
        q: { en: "Are Bihar Police Constable and Bihar Daroga (SI) tests kept separate?", hi: "क्या बिहार पुलिस कांस्टेबल और बिहार दरोगा (SI) के टेस्ट अलग-अलग हैं?" },
        a: { en: "Yes, RankPe keeps Bihar Police Constable, BPSSC Daroga (SI), and BSSC strictly isolated with their exact exam patterns and difficulty levels.", hi: "हाँ, RankPe पर बिहार पुलिस कांस्टेबल, दरोगा (SI) और BSSC के मॉक टेस्ट उनके सटीक पैटर्न के साथ बिल्कुल अलग रखे गए हैं।" },
      },
    ],
  }),

  "ssc-cgl-mock-test": makeExamEntry({
    slug: "ssc-cgl-mock-test",
    iconType: "ssc",
    path: "/ssc-cgl-mock-test",
    category: "SSC Exams",
    badge: "SSC CGL Tier-1 & Tier-2",
    title: "SSC CGL Mock Test 2026 Free Online — Tier 1 & Tier 2 Test Series | RankPe",
    description: "Attempt free SSC CGL Tier-1 (100Q) & Tier-2 Paper-I (150Q) mock tests online in Hindi & English on RankPe. Includes 21 Maths, 15 Reasoning, 13 English & 22 GK chapter banks.",
    keywords: "SSC CGL mock test, SSC CGL free mock test, SSC CGL Tier 1 mock test, SSC CGL Tier 2 test series, SSC CGL online practice",
    h1: { en: "SSC CGL 2026 Free Mock Tests (Tier-1 & Tier-2)", hi: "SSC CGL 2026 फ्री मॉक टेस्ट (टियर-1 और टियर-2)" },
    subtitle: {
      en: "Latest TCS/SSC pattern Tier-1 (100 Qs) and Tier-2 Paper-I (150 Qs with Sectional Timer) bilingual mock tests plus complete chapter-wise mastery banks.",
      hi: "नवीनतम SSC पैटर्न पर आधारित टियर-1 (100 प्रश्न) और टियर-2 पेपर-I (150 प्रश्न, सेक्शनल टाइमर सहित) द्विभाषी मॉक टेस्ट व चैप्टर-वाइज प्रैक्टिस।",
    },
    subExams: ["SSC CGL Tier-1 (100 Qs)", "SSC CGL Tier-2 Paper-I (150 Qs)", "Maths (21 Chapters)", "Reasoning (15 Chapters)", "English (13 Chapters)", "GK / GA (22 Chapters)"],
    weightage: [
      { label: "Quantitative Aptitude", percent: 25, color: "bg-blue-600" },
      { label: "General Intelligence & Reasoning", percent: 25, color: "bg-indigo-600" },
      { label: "English Comprehension", percent: 25, color: "bg-cyan-500" },
      { label: "General Awareness", percent: 25, color: "bg-emerald-500" },
    ],
    pattern: [
      { stage: "SSC CGL Tier-1", questions: "100 Qs (4 × 25)", marks: "200 Marks", duration: "60 Mins", negative: "-0.50 Marks" },
      { stage: "SSC CGL Tier-2 Sec-I", questions: "60 Qs (Maths 30 + Reas 30)", marks: "180 Marks", duration: "60 Mins", negative: "-1.00 Mark" },
      { stage: "SSC CGL Tier-2 Sec-II", questions: "70 Qs (Eng 45 + GA 25)", marks: "210 Marks", duration: "60 Mins", negative: "-1.00 Mark" },
      { stage: "SSC CGL Tier-2 Sec-III", questions: "20 Qs (Computer)", marks: "60 Marks (Qualifying)", duration: "15 Mins", negative: "-1.00 Mark" },
    ],
    syllabusSummary: [
      "Maths: Arithmetic (Percentage, Ratio, SI/CI, Time & Work, TSD) + Advanced (Algebra, Geometry, Trigonometry, Mensuration)",
      "Reasoning: Analogy, Coding-Decoding, Series, Syllogism, Blood Relations, Mirror/Paper Folding, Non-Verbal",
      "English: Error Spotting, Cloze Test, Reading Comprehension, Idioms, One-Word Substitution, Voice & Narration",
      "General Awareness: Static GK, History, Polity, Geography, Economy, General Science & 2025–2026 Current Affairs",
    ],
    freeMocks: [
      { title: "SSC CGL 2026 Tier-1 Free Full Mock #01", questions: 100, duration: 60, tag: "Tier-1" },
      { title: "SSC CGL 2026 Tier-1 Free Full Mock #02", questions: 100, duration: 60, tag: "Tier-1" },
      { title: "SSC CGL 2026 Tier-2 Paper-I Sectional Timer Mock #01", questions: 150, duration: 135, tag: "Tier-2" },
    ],
    faqs: [
      {
        q: { en: "Does RankPe support SSC CGL Tier-2 sectional timing?", hi: "क्या RankPe पर SSC CGL टियर-2 का सेक्शनल टाइमर मिलता है?" },
        a: { en: "Yes, RankPe's CBT engine supports real sectional timing for Tier-2 Section-I, Section-II, and Computer Module just like the official exam.", hi: "हाँ, RankPe का CBT इंजन असली परीक्षा की तरह टियर-2 के हर सेक्शन के लिए अलग टाइमर सपोर्ट करता है।" },
      },
    ],
  }),

  "ssc-chsl-mock-test": makeExamEntry({
    slug: "ssc-chsl-mock-test",
    iconType: "ssc",
    path: "/ssc-chsl-mock-test",
    category: "SSC Exams",
    badge: "SSC CHSL (10+2) Tier-1 & Tier-2",
    title: "SSC CHSL Mock Test 2026 Free Online — Tier 1 & Tier 2 Test Series | RankPe",
    description: "Attempt free SSC CHSL (10+2) Tier-1 (100Q) & Tier-2 (135Q) online mock tests on RankPe in Hindi & English with instant solutions, rank analysis & chapter-wise drills.",
    keywords: "SSC CHSL mock test, SSC CHSL free test series, SSC 10+2 mock test, SSC CHSL Tier 1 Tier 2 online test",
    h1: { en: "SSC CHSL (10+2) 2026 Free Mock Tests", hi: "SSC CHSL (10+2) 2026 फ्री मॉक टेस्ट" },
    subtitle: {
      en: "Practice exam-level SSC CHSL Tier-1 (100 Qs) and Tier-2 (135 Qs) full-length CBT mocks with bilingual explanations and chapter-wise practice sets.",
      hi: "SSC CHSL टियर-1 (100 प्रश्न) और टियर-2 (135 प्रश्न) के फुल-लेंथ CBT मॉक टेस्ट और चैप्टर-वाइज प्रैक्टिस सेट्स का अभ्यास करें।",
    },
    subExams: ["SSC CHSL Tier-1 (100 Qs)", "SSC CHSL Tier-2 (135 Qs)", "LDC / JSA / DEO Pattern"],
    weightage: [
      { label: "English Language", percent: 25, color: "bg-cyan-500" },
      { label: "General Intelligence", percent: 25, color: "bg-indigo-600" },
      { label: "Quantitative Aptitude", percent: 25, color: "bg-blue-600" },
      { label: "General Awareness", percent: 25, color: "bg-emerald-500" },
    ],
    pattern: [
      { stage: "SSC CHSL Tier-1", questions: "100 Qs (4 × 25)", marks: "200 Marks", duration: "60 Mins", negative: "-0.50 Marks" },
      { stage: "SSC CHSL Tier-2 Sec-I", questions: "60 Qs (Maths 30 + Reas 30)", marks: "180 Marks", duration: "60 Mins", negative: "-1.00 Mark" },
      { stage: "SSC CHSL Tier-2 Sec-II", questions: "60 Qs (Eng 40 + GA 20)", marks: "180 Marks", duration: "60 Mins", negative: "-1.00 Mark" },
      { stage: "SSC CHSL Tier-2 Sec-III", questions: "15 Qs (Computer)", marks: "45 Marks (Qualifying)", duration: "15 Mins", negative: "-1.00 Mark" },
    ],
    syllabusSummary: [
      "Complete 10+2 level Quantitative Aptitude & Reasoning with shortcut methods",
      "English Grammar, Vocabulary, Cloze Passages, Active/Passive & Direct/Indirect Speech",
      "Static GK, Dance/Festivals, Polity, History, General Science & latest Current Affairs",
      "Computer Knowledge module tailored for Tier-2 qualifying cutoff",
    ],
    freeMocks: [
      { title: "SSC CHSL 2026 Tier-1 Free Full Mock #01", questions: 100, duration: 60, tag: "Tier-1" },
      { title: "SSC CHSL 2026 Tier-2 Full Mock #01 (135 Qs)", questions: 135, duration: 135, tag: "Tier-2" },
    ],
    faqs: [
      {
        q: { en: "How many questions are in SSC CHSL Tier-2 on RankPe?", hi: "RankPe पर SSC CHSL टियर-2 में कितने प्रश्न होते हैं?" },
        a: { en: "SSC CHSL Tier-2 mocks have 135 questions (60 in Sec-I, 60 in Sec-II, and 15 in Computer Knowledge) matching the official SSC notification.", hi: "SSC CHSL टियर-2 मॉक में आधिकारिक पैटर्न के अनुसार कुल 135 प्रश्न होते हैं।" },
      },
    ],
  }),

  "ssc-gd-mock-test": makeExamEntry({
    slug: "ssc-gd-mock-test",
    iconType: "ssc",
    path: "/ssc-gd-mock-test",
    category: "SSC Exams",
    badge: "SSC GD Constable (80 Qs)",
    title: "SSC GD Mock Test 2026 Free Online — Hindi & English CBT Test Series | RankPe",
    description: "Practice free SSC GD Constable 80-question 60-minute CBT mock tests in Hindi & English on RankPe. Covers Reasoning, GK/GS, Elementary Maths, and Hindi/English.",
    keywords: "SSC GD mock test, SSC GD free mock test in Hindi, SSC GD constable test series, SSC GD 80 question mock test",
    h1: { en: "SSC GD Constable 2026 Free Mock Tests", hi: "SSC GD कांस्टेबल 2026 फ्री मॉक टेस्ट" },
    subtitle: {
      en: "Exact 80-question, 60-minute CBT speed mocks with Hindi & English options, negative marking, and instant chapter-wise accuracy tracking.",
      hi: "सटीक 80 प्रश्न और 60 मिनट के CBT स्पीड मॉक टेस्ट — हिंदी व अंग्रेजी विकल्प, नेगेटिव मार्किंग और तुरंत एक्यूरेसी विश्लेषण के साथ।",
    },
    subExams: ["BSF / CISF / CRPF / SSB", "ITBP / Assam Rifles / SSF", "Hindi & English Both Supported"],
    weightage: [
      { label: "Reasoning (20 Qs)", percent: 25, color: "bg-indigo-600" },
      { label: "GK & GA (20 Qs)", percent: 25, color: "bg-emerald-500" },
      { label: "Elementary Maths (20 Qs)", percent: 25, color: "bg-blue-600" },
      { label: "Hindi / English (20 Qs)", percent: 25, color: "bg-cyan-500" },
    ],
    pattern: [
      { stage: "SSC GD CBT Exam", questions: "80 Qs (4 × 20)", marks: "160 Marks", duration: "60 Mins", negative: "-0.25 Marks" },
    ],
    syllabusSummary: [
      "General Intelligence & Reasoning: Series, Coding, Seating Arrangement, Mirror Image, Dice",
      "General Knowledge: Static GK, Indian Polity, History, Geography, Sports & Current Affairs",
      "Elementary Mathematics: Number System, Percentage, Profit-Loss, Ratio, Mensuration, Average",
      "General Hindi / English: मुहावरे, पर्यायवाची, विलोम, शुद्ध वर्तनी, गद्यांश / Grammar & Cloze Test",
    ],
    freeMocks: [
      { title: "SSC GD Constable 2026 Free Full Mock #01 (80 Qs)", questions: 80, duration: 60, tag: "Full Mock" },
      { title: "SSC GD Constable 2026 Free Full Mock #02 (80 Qs)", questions: 80, duration: 60, tag: "Full Mock" },
    ],
    faqs: [
      {
        q: { en: "What is the time limit and negative marking in SSC GD mocks?", hi: "SSC GD मॉक टेस्ट में समय सीमा और नेगेटिव मार्किंग क्या है?" },
        a: { en: "Each SSC GD full mock has 80 questions to be solved in 60 minutes for 160 marks, with 0.25 negative marking per wrong answer.", hi: "हर SSC GD फुल मॉक में 80 प्रश्न (160 अंक) के लिए 60 मिनट मिलते हैं और गलत उत्तर पर 0.25 अंक की नेगेटिव मार्किंग होती है।" },
      },
    ],
  }),

  "ssc-mts-cpo-steno-mock-test": makeExamEntry({
    slug: "ssc-mts-cpo-steno-mock-test",
    iconType: "ssc",
    path: "/ssc-mts-cpo-steno-mock-test",
    category: "SSC Exams",
    badge: "SSC MTS, CPO SI & Stenographer",
    title: "SSC MTS, CPO & Stenographer Mock Test 2026 Free Online | RankPe",
    description: "Attempt free SSC MTS & Havaldar, SSC CPO SI Paper-1 (200Q), and SSC Stenographer Grade C & D mock tests online in Hindi & English on RankPe.",
    keywords: "SSC MTS mock test, SSC CPO mock test, SSC Stenographer mock test, SSC Havaldar free test series",
    h1: { en: "SSC MTS, CPO (SI) & Stenographer Free Mock Tests", hi: "SSC MTS, CPO (SI) और स्टेनोग्राफर फ्री मॉक टेस्ट" },
    subtitle: {
      en: "Dedicated bilingual CBT mock tests for SSC MTS Session-I & II, SSC CPO Sub-Inspector (Delhi Police & CAPF), and SSC Stenographer Grade C & D.",
      hi: "SSC MTS (सेशन-I व II), SSC CPO सब-इंस्पेक्टर और SSC स्टेनोग्राफर ग्रेड C व D के लिए अलग-अलग द्विभाषी CBT मॉक टेस्ट।",
    },
    subExams: ["SSC MTS & Havaldar", "SSC CPO SI (Paper-1 & 2)", "SSC Stenographer Grade C & D", "SSC Selection Post"],
    weightage: [
      { label: "General Awareness", percent: 30, color: "bg-emerald-500" },
      { label: "English Language", percent: 35, color: "bg-cyan-500" },
      { label: "Reasoning", percent: 20, color: "bg-indigo-600" },
      { label: "Maths (MTS / CPO)", percent: 15, color: "bg-blue-600" },
    ],
    pattern: [
      { stage: "SSC MTS Session-I", questions: "40 Qs (Maths 20 + Reas 20)", marks: "120 Marks (Qualifying)", duration: "45 Mins", negative: "No Negative" },
      { stage: "SSC MTS Session-II", questions: "50 Qs (GA 25 + Eng 25)", marks: "150 Marks (Merit)", duration: "45 Mins", negative: "-1 Mark" },
      { stage: "SSC CPO Paper-1", questions: "200 Qs (4 × 50)", marks: "200 Marks", duration: "120 Mins", negative: "-0.25 Marks" },
      { stage: "SSC Stenographer", questions: "200 Qs (Eng 100 + Reas 50 + GA 50)", marks: "200 Marks", duration: "120 Mins", negative: "-0.25 Marks" },
    ],
    syllabusSummary: [
      "SSC MTS Merit Focus: High-scoring General Awareness & English Session-II practice",
      "SSC CPO Paper-1 & Paper-2: Full 200Q speed drills + 200Q English Mains preparation",
      "SSC Stenographer: 100Q intensive English comprehension + 50Q Reasoning + 50Q GK",
    ],
    freeMocks: [
      { title: "SSC MTS & Havaldar Session-I + II Full Mock #01", questions: 90, duration: 90, tag: "SSC MTS" },
      { title: "SSC CPO SI Paper-1 200Q Full Mock #01", questions: 200, duration: 120, tag: "SSC CPO" },
      { title: "SSC Stenographer Grade C & D Full Mock #01", questions: 200, duration: 120, tag: "Steno" },
    ],
    faqs: [
      {
        q: { en: "Does SSC MTS Session-I have negative marking?", hi: "क्या SSC MTS सेशन-I में नेगेटिव मार्किंग होती है?" },
        a: { en: "No, SSC MTS Session-I is qualifying with no negative marking, whereas Session-II (GA & English) carries -1 negative marking and decides merit.", hi: "नहीं, SSC MTS सेशन-I केवल क्वालीफाइंग है और इसमें नेगेटिव मार्किंग नहीं है; मेरिट सेशन-II से बनती है।" },
      },
    ],
  }),

  "rrb-ntpc-mock-test": makeExamEntry({
    slug: "rrb-ntpc-mock-test",
    iconType: "railway",
    path: "/rrb-ntpc-mock-test",
    category: "Railway (RRB)",
    badge: "RRB NTPC CBT-1 & CBT-2",
    title: "RRB NTPC Mock Test 2026 Free Online — CBT 1 & CBT 2 Test Series | RankPe",
    description: "Attempt free RRB NTPC CBT-1 (100Q) & CBT-2 (120Q) online mock tests in Hindi & English on RankPe. Covers 43 chapter banks, 20 free full mocks & 20 paid test series.",
    keywords: "RRB NTPC mock test, RRB NTPC free mock test, Railway NTPC test series, RRB NTPC CBT 1 CBT 2 online test",
    h1: { en: "RRB NTPC 2026 Free Mock Tests (CBT-1 & CBT-2)", hi: "RRB NTPC 2026 फ्री मॉक टेस्ट (CBT-1 और CBT-2)" },
    subtitle: {
      en: "Exam-authentic Railway NTPC Graduate & Undergraduate CBT-1 (100 Qs) and CBT-2 (120 Qs) mock tests with 1/3rd negative marking and rich bilingual explanations.",
      hi: "रेलवे NTPC स्नातक और इंटर स्तरीय CBT-1 (100 प्रश्न) व CBT-2 (120 प्रश्न) मॉक टेस्ट — 1/3 नेगेटिव मार्किंग और विस्तृत द्विभाषी समाधान के साथ।",
    },
    subExams: ["RRB NTPC CBT-1 (100 Qs)", "RRB NTPC CBT-2 (120 Qs)", "Station Master / Goods Train Manager", "NTPC Undergraduate (12th Level)"],
    weightage: [
      { label: "General Awareness (40/50 Qs)", percent: 40, color: "bg-emerald-600" },
      { label: "Mathematics (30/35 Qs)", percent: 30, color: "bg-blue-600" },
      { label: "General Intelligence & Reasoning (30/35 Qs)", percent: 30, color: "bg-indigo-600" },
    ],
    pattern: [
      { stage: "RRB NTPC CBT-1", questions: "100 Qs (GA 40 + Maths 30 + Reas 30)", marks: "100 Marks", duration: "90 Mins", negative: "1/3rd (-0.33)" },
      { stage: "RRB NTPC CBT-2", questions: "120 Qs (GA 50 + Maths 35 + Reas 35)", marks: "120 Marks", duration: "90 Mins", negative: "1/3rd (-0.33)" },
    ],
    syllabusSummary: [
      "General Awareness (40% weightage): Indian Railways facts, History, Polity, Geography, General Science & 2025–2026 Current Affairs",
      "Mathematics: Number System, Decimals, LCM/HCF, Ratio, Percentage, Mensuration, Time & Work, Trigonometry, Elementary Statistics",
      "Reasoning: Analogies, Number & Alphabetical Series, Coding-Decoding, Mathematical Operations, Syllogism, Venn Diagrams, Puzzles",
    ],
    freeMocks: [
      { title: "RRB NTPC 2026 CBT-1 Free Full Mock #01 (100 Qs)", questions: 100, duration: 90, tag: "CBT-1" },
      { title: "RRB NTPC 2026 CBT-2 Free Full Mock #01 (120 Qs)", questions: 120, duration: 90, tag: "CBT-2" },
    ],
    faqs: [
      {
        q: { en: "What is the negative marking in RRB NTPC CBT-1 and CBT-2?", hi: "RRB NTPC CBT-1 और CBT-2 में कितनी नेगेटिव मार्किंग है?" },
        a: { en: "Both RRB NTPC CBT-1 and CBT-2 carry 1/3rd negative marking for every wrong answer.", hi: "RRB NTPC CBT-1 और CBT-2 दोनों में प्रत्येक गलत उत्तर पर 1/3 अंक की नेगेटिव मार्किंग होती है।" },
      },
    ],
  }),

  "rrb-group-d-mock-test": makeExamEntry({
    slug: "rrb-group-d-mock-test",
    iconType: "railway",
    path: "/rrb-group-d-mock-test",
    category: "Railway (RRB)",
    badge: "RRB Group D Level-1 (100 Qs)",
    title: "RRB Group D Mock Test 2026 Free Online — Railway Level 1 Test Series | RankPe",
    description: "Attempt free RRB Group D Level-1 (100Q, 90 Mins) online mock tests in Hindi & English on RankPe. Strong focus on NCERT Class 10 General Science, Reasoning & Maths.",
    keywords: "RRB Group D mock test, Railway Group D free mock test, RRC Level 1 test series, RRB Group D science mock test",
    h1: { en: "RRB Group D (Level-1) 2026 Free Mock Tests", hi: "RRB ग्रुप D (लेवल-1) 2026 फ्री मॉक टेस्ट" },
    subtitle: {
      en: "100-question, 90-minute Railway Group D CBT mocks with high-weightage NCERT General Science (25 Qs), Reasoning (30 Qs), Maths (25 Qs), and GA (20 Qs).",
      hi: "100 प्रश्न और 90 मिनट के रेलवे ग्रुप D CBT मॉक टेस्ट — NCERT सामान्य विज्ञान (25 प्रश्न), रीजनिंग (30 प्रश्न), गणित (25 प्रश्न) और GA (20 प्रश्न) के साथ।",
    },
    subExams: ["RRC Group D Level-1 CBT", "NCERT Class 10 Science Special", "Maths & Reasoning Drills"],
    weightage: [
      { label: "Reasoning (30 Qs)", percent: 30, color: "bg-indigo-600" },
      { label: "General Science (25 Qs)", percent: 25, color: "bg-cyan-500" },
      { label: "Mathematics (25 Qs)", percent: 25, color: "bg-blue-600" },
      { label: "GA & Current Affairs (20 Qs)", percent: 20, color: "bg-emerald-500" },
    ],
    pattern: [
      { stage: "RRB Group D CBT", questions: "100 Qs", marks: "100 Marks", duration: "90 Mins", negative: "1/3rd (-0.33)" },
    ],
    syllabusSummary: [
      "General Science (25 Qs): Physics numericals (Light, Electricity, Motion), Chemistry reactions & Periodic Table, Human Biology",
      "General Intelligence & Reasoning (30 Qs): Syllogism, Statement-Conclusion, Seating Arrangement, Coding, Series",
      "Mathematics (25 Qs): BODMAS, Ratio, Percentage, SI/CI, Pipes & Cisterns, Mensuration, Elementary Algebra",
      "General Awareness & Current Affairs (20 Qs): Sports, Awards, Science-Tech, Polity & Government Schemes",
    ],
    freeMocks: [
      { title: "RRB Group D 2026 Free Full-Length Mock #01", questions: 100, duration: 90, tag: "Full Mock" },
      { title: "RRB Group D NCERT Science Numericals Booster", questions: 50, duration: 35, tag: "Science" },
    ],
    faqs: [
      {
        q: { en: "Which subject has the highest weightage in RRB Group D?", hi: "RRB ग्रुप D में सबसे ज्यादा प्रश्न किस विषय से आते हैं?" },
        a: { en: "Reasoning carries 30 questions, followed by General Science (25 Qs) and Mathematics (25 Qs).", hi: "रीजनिंग से 30 प्रश्न, सामान्य विज्ञान से 25 प्रश्न और गणित से 25 प्रश्न आते हैं।" },
      },
    ],
  }),

  "rrb-alp-technician-mock-test": makeExamEntry({
    slug: "rrb-alp-technician-mock-test",
    iconType: "railway",
    path: "/rrb-alp-technician-mock-test",
    category: "Railway (RRB)",
    badge: "ALP, Tech Gr. I Signal & Tech Gr. III",
    title: "RRB ALP & Technician Mock Test 2026 Free Online — Grade I Signal & Grade III | RankPe",
    description: "Attempt free RRB ALP CBT-1/2, RRB Technician Grade-I (Signal) & Technician Grade-III online mock tests on RankPe with strictly separated exam tracks and Basic Science & Engineering.",
    keywords: "RRB ALP mock test, RRB Technician mock test, RRB Technician Grade 1 Signal mock test, RRB Technician Grade 3 test series",
    h1: { en: "RRB ALP & Technician 2026 Free Mock Tests", hi: "RRB ALP और टेक्नीशियन 2026 फ्री मॉक टेस्ट" },
    subtitle: {
      en: "Strictly separated bilingual mock tests for RRB ALP (CBT-1 & CBT-2), Technician Grade-I Signal (Computer + Basic Science & Engg), and Technician Grade-III (40Q Science).",
      hi: "RRB ALP (CBT-1 व 2), टेक्नीशियन ग्रेड-I सिग्नल और टेक्नीशियन ग्रेड-III (40 प्रश्न विज्ञान) के लिए पूरी तरह अलग और सटीक द्विभाषी मॉक टेस्ट।",
    },
    subExams: ["RRB ALP CBT-1 (75 Qs)", "RRB ALP CBT-2 Part A (100 Qs)", "Technician Grade-I Signal (100 Qs)", "Technician Grade-III (100 Qs)"],
    weightage: [
      { label: "Basic Science / General Science", percent: 40, color: "bg-cyan-500" },
      { label: "Mathematics", percent: 25, color: "bg-blue-600" },
      { label: "Reasoning", percent: 25, color: "bg-indigo-600" },
      { label: "GA / Computers", percent: 10, color: "bg-emerald-500" },
    ],
    pattern: [
      { stage: "RRB ALP CBT-1", questions: "75 Qs", marks: "75 Marks", duration: "60 Mins", negative: "1/3rd" },
      { stage: "Technician Grade-I Signal", questions: "100 Qs (BSE 35 + Comp 20 + Maths 20 + Reas 15 + GA 10)", marks: "100 Marks", duration: "90 Mins", negative: "1/3rd" },
      { stage: "Technician Grade-III", questions: "100 Qs (Sci 40 + Maths 25 + Reas 25 + GA 10)", marks: "100 Marks", duration: "90 Mins", negative: "1/3rd" },
    ],
    syllabusSummary: [
      "Technician Grade-I Signal: 35Q Basic Science & Engineering (Physics, Electronics, Measurements) + 20Q Computer Fundamentals",
      "Technician Grade-III: 40Q high-yield NCERT Class 10 General Science (Physics, Chemistry, Biology)",
      "RRB ALP CBT-1 & CBT-2 Part A: Maths, Reasoning, General Science, Basic Science & Engineering Drawing",
    ],
    freeMocks: [
      { title: "RRB ALP CBT-1 2026 Free Full Mock #01 (75 Qs)", questions: 75, duration: 60, tag: "ALP CBT-1" },
      { title: "RRB Technician Grade-I (Signal) Free Full Mock #01 (100 Qs)", questions: 100, duration: 90, tag: "Tech Gr. I" },
      { title: "RRB Technician Grade-III Free Full Mock #01 (100 Qs)", questions: 100, duration: 90, tag: "Tech Gr. III" },
    ],
    faqs: [
      {
        q: { en: "Are Technician Grade-I Signal and Grade-III tests kept separate on RankPe?", hi: "क्या RankPe पर टेक्नीशियन ग्रेड-I सिग्नल और ग्रेड-III के टेस्ट अलग-अलग हैं?" },
        a: { en: "Yes! RankPe provides dedicated, strictly isolated tabs and test series for ALP, Technician Grade-I Signal, and Technician Grade-III.", hi: "हाँ! RankPe पर ALP, टेक्नीशियन ग्रेड-I सिग्नल और ग्रेड-III के लिए अलग-अलग समर्पित टैब और टेस्ट सीरीज हैं।" },
      },
    ],
  }),

  "bihar-board-class-12-mock-test": makeExamEntry({
    slug: "bihar-board-class-12-mock-test",
    iconType: "bihar-board",
    path: "/bihar-board-class-12-mock-test",
    category: "Bihar Board (BSEB)",
    badge: "BSEB Inter — Science, Arts & Commerce",
    title: "Bihar Board Class 12th Mock Test 2026 Free Online — Science, Arts & Commerce | RankPe",
    description: "Attempt free Bihar Board (BSEB) Class 12th Inter objective mock tests online on RankPe. Strict stream-wise Science (PCM/PCB), Arts & Commerce tests with 70Q/100Q double-objective pattern.",
    keywords: "Bihar Board Class 12 mock test, BSEB 12th objective test online, Bihar Board Inter Science Arts Commerce mock test, Class 12th free test series",
    h1: { en: "Bihar Board Class 12th (Inter) Free Mock Tests", hi: "बिहार बोर्ड कक्षा 12वीं (इंटर) फ्री मॉक टेस्ट" },
    subtitle: {
      en: "Stream-wise Science, Arts, and Commerce objective mock tests & chapter-wise quizzes following the exact BSEB double-objective (70Q/100Q) board pattern.",
      hi: "बिहार बोर्ड के सटीक डबल-ऑब्जेक्टिव (70Q/100Q) पैटर्न पर आधारित साइंस, आर्ट्स और कॉमर्स के अलग-अलग मॉक टेस्ट और चैप्टर-वाइज क्विज।",
    },
    subExams: ["Science (Physics, Chemistry, Maths, Biology)", "Arts (History, Geography, Pol. Science, Economics, Psychology)", "Commerce (Accountancy, BST, Entrepreneurship, Economics)", "Compulsory Hindi & English"],
    weightage: [
      { label: "Science (PCM / PCB)", percent: 40, color: "bg-blue-600" },
      { label: "Arts (Humanities)", percent: 30, color: "bg-amber-500" },
      { label: "Commerce", percent: 15, color: "bg-emerald-600" },
      { label: "Hindi & English", percent: 15, color: "bg-cyan-500" },
    ],
    pattern: [
      { stage: "Practical Subjects (Phy/Chem/Bio/Geo/Psy)", questions: "70 Objective Qs (Attempt 35)", marks: "35 Objective + 35 Subjective + 30 Practical", duration: "60 Mins (Obj)", negative: "No Negative" },
      { stage: "Non-Practical Subjects (Math/Hist/Pol/Acc/Hin/Eng)", questions: "100 Objective Qs (Attempt 50)", marks: "50 Objective + 50 Subjective", duration: "60 Mins (Obj)", negative: "No Negative" },
    ],
    syllabusSummary: [
      "Science Stream: Physics, Chemistry, Biology (70Q sets) & Mathematics (100Q sets) strictly NCERT + BSEB based",
      "Arts Stream: History, Political Science, Geography, Economics, Sociology, Psychology & Home Science",
      "Commerce Stream: Accountancy, Business Studies (BST), Entrepreneurship (EPS) & Economics",
      "Compulsory Languages: 100-marks Hindi (दिगंत भाग-2) & English (Rainbow Part-2 + Grammar) across all streams",
    ],
    freeMocks: [
      { title: "BSEB Class 12th Physics Full Objective Mock #01 (70 Qs)", questions: 70, duration: 60, tag: "Science" },
      { title: "BSEB Class 12th History Full Objective Mock #01 (100 Qs)", questions: 100, duration: 60, tag: "Arts" },
      { title: "BSEB Class 12th Accountancy Full Objective Mock #01 (100 Qs)", questions: 100, duration: 60, tag: "Commerce" },
    ],
    faqs: [
      {
        q: { en: "Can Science, Arts, and Commerce students filter only their own stream subjects?", hi: "क्या साइंस, आर्ट्स और कॉमर्स के छात्र केवल अपनी स्ट्रीम के विषय देख सकते हैं?" },
        a: { en: "Yes! Inside RankPe, Class 12th students have clean Science, Arts, and Commerce tabs so you only see your stream subjects plus compulsory Hindi & English.", hi: "हाँ! RankPe में कक्षा 12वीं के लिए साइंस, आर्ट्स और कॉमर्स के अलग-अलग टैब हैं।" },
      },
    ],
  }),

  "bihar-board-class-10-mock-test": makeExamEntry({
    slug: "bihar-board-class-10-mock-test",
    iconType: "bihar-board",
    path: "/bihar-board-class-10-mock-test",
    category: "Bihar Board (BSEB)",
    badge: "BSEB Class 10th Matric",
    title: "Bihar Board Class 10th Mock Test 2026 Free Online — Matric Objective Test Series | RankPe",
    description: "Attempt free Bihar Board (BSEB) Class 10th Matric online objective mock tests in Hindi & English on RankPe. Covers Maths, Science, Social Science, Hindi, Sanskrit & English.",
    keywords: "Bihar Board Class 10 mock test, BSEB 10th objective test, Matric online mock test Bihar Board, Class 10th science maths mock test",
    h1: { en: "Bihar Board Class 10th (Matric) Free Mock Tests", hi: "बिहार बोर्ड कक्षा 10वीं (मैट्रिक) फ्री मॉक टेस्ट" },
    subtitle: {
      en: "Chapter-wise and full-syllabus Matric objective mock tests & PYQs for Maths, Science, Social Science, Hindi, Sanskrit, and English — 100% BSEB pattern.",
      hi: "गणित, विज्ञान, सामाजिक विज्ञान, हिंदी, संस्कृत और अंग्रेजी के चैप्टर-वाइज व फुल-सिलेबस मैट्रिक ऑब्जेक्टिव मॉक टेस्ट और PYQs।",
    },
    subExams: ["Mathematics (100 Qs)", "Science (80 Qs)", "Social Science (80 Qs)", "Hindi (गोधूलि + वर्णिका)", "Sanskrit (पीयूषम्)", "English (Panorama)"],
    weightage: [
      { label: "Mathematics", percent: 25, color: "bg-blue-600" },
      { label: "Science (Phy/Chem/Bio)", percent: 25, color: "bg-cyan-500" },
      { label: "Social Science", percent: 25, color: "bg-amber-500" },
      { label: "Hindi, Sanskrit & English", percent: 25, color: "bg-emerald-500" },
    ],
    pattern: [
      { stage: "Maths / Hindi / Sanskrit / English", questions: "100 Objective Qs (Attempt 50)", marks: "100 Marks Total", duration: "60 Mins (Obj)", negative: "No Negative" },
      { stage: "Science & Social Science", questions: "80 Objective Qs (Attempt 40)", marks: "80 Theory + 20 Internal", duration: "60 Mins (Obj)", negative: "No Negative" },
    ],
    syllabusSummary: [
      "Science: Light, Electricity, Magnetic Effects, Chemical Reactions, Metals & Non-Metals, Life Processes",
      "Social Science: History, Geography, Civics, Economics & Disaster Management",
      "Mathematics: Real Numbers, Polynomials, Quadratic Equations, AP, Triangles, Trigonometry, Mensuration & Statistics",
      "Languages: Complete Hindi (गोधूलि भाग-2, वर्णिका व व्याकरण), Sanskrit (पीयूषम् भाग-2) & English Objective Bank",
    ],
    freeMocks: [
      { title: "BSEB Class 10th Science Full Objective Mock #01 (80 Qs)", questions: 80, duration: 60, tag: "Science" },
      { title: "BSEB Class 10th Maths Full Objective Mock #01 (100 Qs)", questions: 100, duration: 60, tag: "Maths" },
      { title: "BSEB Class 10th Social Science Full Mock #01 (80 Qs)", questions: 80, duration: 60, tag: "Social Sci" },
    ],
    faqs: [
      {
        q: { en: "Are previous year Bihar Board Class 10th question papers available?", hi: "क्या बिहार बोर्ड कक्षा 10वीं के पिछले वर्षों के प्रश्नपत्र उपलब्ध हैं?" },
        a: { en: "Yes! RankPe has interactive PYQs from past Bihar Board Matric exams with detailed Concept & Ranker's Point explanations.", hi: "हाँ! RankPe पर बिहार बोर्ड मैट्रिक के पिछले वर्षों के प्रश्नपत्र विस्तृत व्याख्या के साथ उपलब्ध हैं।" },
      },
    ],
  }),
};

export const ALL_SEO_EXAMS = Object.values(SEO_EXAMS_MAP);
