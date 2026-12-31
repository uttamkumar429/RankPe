const express = require("express");
const router = express.Router();
const Question = require("../models/Question");
const Test = require("../models/Test");
const TestSeries = require("../models/TestSeries");

const SITE_URL = "https://rankpe.in";

const STATIC_PUBLIC_PATHS = [
  { path: "/", changefreq: "daily", priority: "1.0" },
  { path: "/free-mock-test", changefreq: "daily", priority: "0.95" },
  { path: "/free-test-series", changefreq: "daily", priority: "0.95" },
  { path: "/upsc-mock-test", changefreq: "weekly", priority: "0.9" },
  { path: "/bpsc-mock-test", changefreq: "weekly", priority: "0.9" },
  { path: "/bihar-police-daroga-bssc-mock-test", changefreq: "weekly", priority: "0.9" },
  { path: "/ssc-cgl-mock-test", changefreq: "weekly", priority: "0.9" },
  { path: "/ssc-chsl-mock-test", changefreq: "weekly", priority: "0.9" },
  { path: "/ssc-gd-mock-test", changefreq: "weekly", priority: "0.9" },
  { path: "/ssc-mts-cpo-steno-mock-test", changefreq: "weekly", priority: "0.85" },
  { path: "/rrb-ntpc-mock-test", changefreq: "weekly", priority: "0.9" },
  { path: "/rrb-group-d-mock-test", changefreq: "weekly", priority: "0.9" },
  { path: "/rrb-alp-technician-mock-test", changefreq: "weekly", priority: "0.9" },
  { path: "/bihar-board-class-12-mock-test", changefreq: "weekly", priority: "0.9" },
  { path: "/bihar-board-class-10-mock-test", changefreq: "weekly", priority: "0.9" },
  { path: "/register", changefreq: "monthly", priority: "0.7" },
  { path: "/login", changefreq: "monthly", priority: "0.6" },
  { path: "/contact", changefreq: "yearly", priority: "0.5" },
  { path: "/privacy-policy", changefreq: "yearly", priority: "0.4" },
  { path: "/terms", changefreq: "yearly", priority: "0.4" },
  { path: "/refund-policy", changefreq: "yearly", priority: "0.4" },
];

let statsCache = { data: null, expiresAt: 0 };

router.get("/api/public/seo-stats", async (req, res) => {
  try {
    const now = Date.now();
    if (statsCache.data && statsCache.expiresAt > now) {
      return res.status(200).json({ success: true, cached: true, data: statsCache.data });
    }

    const [totalQuestions, totalPublishedTests, totalFreeTests, totalTestSeries] =
      await Promise.all([
        Question.countDocuments({}),
        Test.countDocuments({ status: "published" }),
        Test.countDocuments({ status: "published", isPaid: { $ne: true } }),
        TestSeries.countDocuments({ isPublished: true }),
      ]);

    const data = {
      totalQuestions,
      totalPublishedTests,
      totalFreeTests,
      totalTestSeries,
      languages: ["English", "Hindi"],
      updatedAt: new Date().toISOString(),
    };

    statsCache = { data, expiresAt: now + 10 * 60 * 1000 };
    return res.status(200).json({ success: true, cached: false, data });
  } catch (err) {
    return res.status(200).json({
      success: true,
      fallback: true,
      data: {
        totalQuestions: 100000,
        totalPublishedTests: 0,
        totalFreeTests: 0,
        totalTestSeries: 0,
        languages: ["English", "Hindi"],
        updatedAt: new Date().toISOString(),
      },
    });
  }
});

router.get("/sitemap.xml", async (req, res) => {
  try {
    const today = new Date().toISOString().split("T")[0];
    const urlEntries = STATIC_PUBLIC_PATHS.map(
      (item) => `  <url>
    <loc>${SITE_URL}${item.path}</loc>
    <lastmod>${today}</lastmod>
    <changefreq>${item.changefreq}</changefreq>
    <priority>${item.priority}</priority>
  </url>`
    );

    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urlEntries.join("\n")}
</urlset>`;

    res.set("Content-Type", "application/xml; charset=utf-8");
    res.set("Cache-Control", "public, max-age=3600");
    return res.status(200).send(xml);
  } catch (err) {
    return res.status(500).send("Unable to generate sitemap");
  }
});

module.exports = router;
