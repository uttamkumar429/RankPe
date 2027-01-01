/**
 * RankPe v14 Patch — Explanation Auto-Healer + Server Stability & Auto-Retry
 *
 * Fixes TWO root causes in one surgical, zero-regression pass:
 * 1. client/src/components/common/RichQuestionContent.jsx:
 *    - Adds healCharSplitBullets() so any character-by-character bullet corruption
 *      ("- स\n- ं\n- व\n- ै...") is automatically reconstructed into clean Hindi/English text.
 * 2. client/src/services/api.js:
 *    - Adds 30s timeout + automatic silent retry (up to 2 retries with backoff) on
 *      transient network errors or Render 502/503/504 wake-up errors so students
 *      don't see random "Failed to load" / "Internal Server Error" popups.
 * 3. server/config/db.js & server/server.js:
 *    - Raises MongoDB serverSelectionTimeoutMS from 5s -> 20s with socketTimeoutMS 45s,
 *      retryReads/retryWrites, and ensures MongoDB connects BEFORE app.listen() accepts traffic.
 *
 * USAGE (Run from C:\Users\HP\student-class-test-system):
 *   node apply_rankpe_solution_and_stability_v14.js
 */

const fs = require("fs");
const path = require("path");

const ROOT = process.cwd();

function patchRichQuestionContent() {
  const filePath = path.join(ROOT, "client", "src", "components", "common", "RichQuestionContent.jsx");
  if (!fs.existsSync(filePath)) {
    throw new Error(`File not found: ${filePath}`);
  }
  let code = fs.readFileSync(filePath, "utf8");

  if (code.includes("healCharSplitBullets")) {
    console.log("[SKIP] RichQuestionContent.jsx already patched with healCharSplitBullets.");
    return;
  }

  const helperCode = `
// Auto-heal explanations corrupted into 1-char-per-bullet lines ("- स\\n- ं\\n- व...")
const isSingleCharBulletLine = (line = "") => {
  const s = String(line).replace(/\\r$/, "");
  if (/^-\\s?$/.test(s)) return true;
  if (/^-\\s[^\\s]$/.test(s)) return true;
  return false;
};

const healCharSplitBullets = (rawText = "") => {
  if (!rawText || typeof rawText !== "string") return rawText;
  if (!rawText.includes("\\n-")) return rawText;

  const lines = rawText.split(/\\r?\\n/);
  const out = [];
  let i = 0;

  while (i < lines.length) {
    if (isSingleCharBulletLine(lines[i])) {
      let j = i;
      while (j < lines.length && isSingleCharBulletLine(lines[j])) {
        j += 1;
      }
      const runLen = j - i;
      if (runLen >= 6) {
        let joined = "";
        for (let k = i; k < j; k += 1) {
          const s = lines[k].replace(/\\r$/, "");
          if (/^-\\s?$/.test(s)) {
            joined += " ";
          } else {
            joined += s.slice(2);
          }
        }
        out.push(joined.replace(/\\s{2,}/g, " ").trim());
      } else {
        for (let k = i; k < j; k += 1) out.push(lines[k]);
      }
      i = j;
    } else {
      out.push(lines[i]);
      i += 1;
    }
  }

  return out.join("\\n");
};

`;

  const anchor = "function RichQuestionContent({";
  if (!code.includes(anchor)) {
    throw new Error("Could not find RichQuestionContent function declaration.");
  }
  code = code.replace(anchor, helperCode + anchor);

  const entryPattern = /const text = typeof content === "string" \? content : String\(content \?\? ""\);/;
  if (!entryPattern.test(code)) {
    throw new Error("Could not find text initialization inside RichQuestionContent.");
  }
  code = code.replace(
    entryPattern,
    'const rawText = typeof content === "string" ? content : String(content ?? "");\n  const text = healCharSplitBullets(rawText);'
  );

  fs.writeFileSync(filePath, code, "utf8");
  console.log("[OK] Patched client/src/components/common/RichQuestionContent.jsx");
}

function patchClientApi() {
  const filePath = path.join(ROOT, "client", "src", "services", "api.js");
  if (!fs.existsSync(filePath)) {
    throw new Error(`File not found: ${filePath}`);
  }
  let code = fs.readFileSync(filePath, "utf8");

  if (code.includes("__retryCount")) {
    console.log("[SKIP] client/src/services/api.js already patched with auto-retry.");
    return;
  }

  const newApiCode = `import axios from "axios";

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL ||
  "http://localhost:5000/api";

const PUBLIC_AUTH_PATHS = [
  "/auth/login",
  "/auth/admin/login",
  "/auth/register",
  "/auth/verify-otp",
  "/auth/forgot-password/check",
  "/auth/reset-password",
];

const RETRYABLE_STATUSES = new Set([502, 503, 504]);
const MAX_GET_RETRIES = 2;

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 30000,
  withCredentials: true,
  headers: {
    "Content-Type": "application/json",
  },
});

// Request Interceptor
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem("token");

    if (token) {
      config.headers.Authorization = \`Bearer \${token}\`;
    }

    return config;
  },
  (error) => Promise.reject(error)
);

// Response Interceptor with silent auto-retry on transient Render wake-up / network blips
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const config = error.config || {};
    const status = error.response?.status;
    const method = String(config.method || "get").toLowerCase();
    const isTransient = !error.response || RETRYABLE_STATUSES.has(status);

    if (method === "get" && isTransient) {
      config.__retryCount = config.__retryCount || 0;
      if (config.__retryCount < MAX_GET_RETRIES) {
        config.__retryCount += 1;
        await sleep(1200 * config.__retryCount);
        return api(config);
      }
    }

    const requestUrl = config.url || "";
    const isPublicAuthRequest = PUBLIC_AUTH_PATHS.some((path) =>
      requestUrl.includes(path)
    );

    if (
      status === 401 &&
      !isPublicAuthRequest &&
      window.location.pathname !== "/login"
    ) {
      localStorage.removeItem("token");
      window.location.href = "/login";
    }

    return Promise.reject(error);
  }
);

export default api;
`;

  fs.writeFileSync(filePath, newApiCode, "utf8");
  console.log("[OK] Patched client/src/services/api.js (30s timeout + silent GET auto-retry)");
}

function patchServerDb() {
  const filePath = path.join(ROOT, "server", "config", "db.js");
  if (!fs.existsSync(filePath)) {
    throw new Error(`File not found: ${filePath}`);
  }

  const newDbCode = `const mongoose = require("mongoose");

const connectDB = async () => {
  const uri = process.env.MONGODB_URI || process.env.MONGO_URI;
  if (!uri) {
    console.error("Database Connection Failed: MONGODB_URI is not set");
    process.exit(1);
  }

  mongoose.connection.on("disconnected", () => {
    console.warn("MongoDB disconnected. Waiting for automatic reconnect...");
  });

  mongoose.connection.on("reconnected", () => {
    console.log("MongoDB reconnected successfully.");
  });

  mongoose.connection.on("error", (err) => {
    console.error("MongoDB connection error:", err?.message || err);
  });

  try {
    const conn = await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 20000,
      socketTimeoutMS: 45000,
      maxPoolSize: 20,
      minPoolSize: 2,
      retryWrites: true,
      retryReads: true,
    });
    console.log(\`MongoDB Connected: \${conn.connection.host}\`);
    return conn;
  } catch (error) {
    console.error("Database Connection Failed");
    console.error(error.message);
    process.exit(1);
  }
};

module.exports = connectDB;
`;

  fs.writeFileSync(filePath, newDbCode, "utf8");
  console.log("[OK] Patched server/config/db.js (20s selection timeout + stable pool)");
}

function patchServerStartup() {
  const filePath = path.join(ROOT, "server", "server.js");
  if (!fs.existsSync(filePath)) {
    throw new Error(`File not found: ${filePath}`);
  }

  const newServerCode = `require("dotenv").config();

const mongoose = require("mongoose");

const app = require("./app");
const connectDB = require("./config/db");

const PORT = process.env.PORT || 5000;
let server = null;

const gracefulShutdown = async (signal) => {
  console.log(\`\\n\${signal} received. Shutting down gracefully...\`);

  try {
    await mongoose.connection.close();
    console.log("MongoDB connection closed.");

    if (server) {
      server.close(() => {
        console.log("Server closed.");
        process.exit(0);
      });
    } else {
      process.exit(0);
    }
  } catch (error) {
    console.error(
      "Error during graceful shutdown:",
      error?.message || error
    );
    process.exit(1);
  }
};

process.on("SIGINT", () => gracefulShutdown("SIGINT"));
process.on("SIGTERM", () => gracefulShutdown("SIGTERM"));

connectDB()
  .then(() => {
    server = app.listen(PORT, () => {
      console.log(\`Server is running on port \${PORT}\`);
    });
  })
  .catch((error) => {
    console.error("Database connection failed:", error?.message || error);
    process.exit(1);
  });
`;

  fs.writeFileSync(filePath, newServerCode, "utf8");
  console.log("[OK] Patched server/server.js (waits for MongoDB before serving traffic)");
}

try {
  patchRichQuestionContent();
  patchClientApi();
  patchServerDb();
  patchServerStartup();
  console.log("\nALL v14 PATCHES APPLIED SUCCESSFULLY!");
} catch (err) {
  console.error("Patch failed:", err.message);
  process.exit(1);
}