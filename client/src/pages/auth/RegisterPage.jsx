import { useCallback, useEffect, useRef, useState } from "react";
import { useDispatch } from "react-redux";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  GraduationCap,
  ShieldCheck,
  Smartphone,
  Sparkles,
  User,
} from "lucide-react";
import { toast } from "sonner";

import AuthLayout from "../../layouts/AuthLayout";
import BrandLogo from "../../components/common/BrandLogo";
import GoogleSignInButton from "../../components/auth/GoogleSignInButton";
import authService from "../../services/authService";
import { loginSuccess } from "../../redux/auth/authSlice";
import {
  loadMsg91Widget,
  initializeMsg91Widget,
} from "../../services/msg91Widget";
import { EXAM_PREFERENCE_GROUPS } from "../../constants/examPreferences";

const OTP_LENGTH = 6;
const RESEND_COOLDOWN = 60;

function RegisterPage() {
  const dispatch = useDispatch();
  const navigate = useNavigate();

  // Steps: "phone" | "otp" | "profile"
  const [step, setStep] = useState("phone");
  const [phone, setPhone] = useState("");
  const [otp, setOtp] = useState("");
  const [fullName, setFullName] = useState("");
  const [preferredExam, setPreferredExam] = useState("");

  const [sdkReady, setSdkReady] = useState(false);
  const [sendingOtp, setSendingOtp] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);
  const [resendTimer, setResendTimer] = useState(0);
  const [error, setError] = useState("");

  const reqIdRef = useRef(null);
  const mountedRef = useRef(true);

  // Initialize MSG91 OTP Widget once
  useEffect(() => {
    mountedRef.current = true;

    const setupMsg91 = async () => {
      try {
        await loadMsg91Widget();
        if (!mountedRef.current) return;

        const widgetId = import.meta.env.VITE_MSG91_WIDGET_ID;
        const tokenAuth = import.meta.env.VITE_MSG91_TOKEN_AUTH;

        if (!widgetId || !tokenAuth) {
          throw new Error("MSG91 widget configuration is missing.");
        }

        initializeMsg91Widget({
          widgetId,
          tokenAuth,
          success: () => {},
          failure: (widgetError) => {
            console.error(
              "MSG91 Widget Error:",
              widgetError?.message || "OTP service error"
            );
          },
        });

        const waitForMethods = () =>
          new Promise((resolve, reject) => {
            const startedAt = Date.now();
            const check = () => {
              if (!mountedRef.current) return;
              if (
                typeof window.sendOtp === "function" &&
                typeof window.verifyOtp === "function"
              ) {
                resolve();
                return;
              }
              if (Date.now() - startedAt >= 10000) {
                reject(new Error("OTP service timed out."));
                return;
              }
              window.setTimeout(check, 100);
            };
            check();
          });

        await waitForMethods();
        if (mountedRef.current) setSdkReady(true);
      } catch (err) {
        console.error("MSG91 SDK setup error:", err?.message || err);
      }
    };

    setupMsg91();
    return () => {
      mountedRef.current = false;
    };
  }, []);

  // Resend countdown timer
  useEffect(() => {
    if (resendTimer <= 0) return undefined;
    const id = setInterval(() => {
      setResendTimer((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(id);
  }, [resendTimer]);

  const sendOtpViaMsg91 = useCallback((digits) => {
    return new Promise((resolve, reject) => {
      if (typeof window.sendOtp !== "function") {
        reject(new Error("OTP service is still loading. Please try again."));
        return;
      }
      window.sendOtp(
        `91${digits}`,
        (data) => {
          const requestId =
            data?.reqId || data?.requestId || data?.message || null;
          if (!requestId) {
            reject(new Error("Could not send OTP. Please check your number."));
            return;
          }
          reqIdRef.current = requestId;
          resolve(requestId);
        },
        (err) => {
          reject(
            new Error(err?.message || "Failed to send OTP. Please try again.")
          );
        }
      );
    });
  }, []);

  const handleSendOtp = async (e) => {
    e?.preventDefault();
    setError("");

    const digits = phone.replace(/\D/g, "").slice(-10);
    if (!/^[6-9]\d{9}$/.test(digits)) {
      setError("Please enter a valid 10-digit Indian mobile number.");
      return;
    }

    try {
      setSendingOtp(true);
      await sendOtpViaMsg91(digits);
      setPhone(digits);
      setOtp("");
      setResendTimer(RESEND_COOLDOWN);
      setStep("otp");
      toast.success(`OTP sent to +91 ${digits}`);
    } catch (err) {
      const msg = err?.message || "Could not send OTP right now.";
      setError(msg);
      toast.error(msg);
    } finally {
      setSendingOtp(false);
    }
  };

  const handleResendOtp = async () => {
    if (resendTimer > 0 || sendingOtp) return;
    setError("");
    try {
      setSendingOtp(true);
      await sendOtpViaMsg91(phone);
      setResendTimer(RESEND_COOLDOWN);
      toast.success("Fresh OTP sent!");
    } catch (err) {
      const msg = err?.message || "Could not resend OTP.";
      setError(msg);
      toast.error(msg);
    } finally {
      setSendingOtp(false);
    }
  };

  const handleVerifyOtp = async (e) => {
    e?.preventDefault();
    setError("");

    const cleanOtp = otp.replace(/\D/g, "");
    if (cleanOtp.length !== OTP_LENGTH) {
      setError(`Please enter the ${OTP_LENGTH}-digit OTP.`);
      return;
    }

    if (typeof window.verifyOtp !== "function") {
      setError("OTP verification service is not ready.");
      return;
    }

    try {
      setVerifying(true);

      const accessToken = await new Promise((resolve, reject) => {
        window.verifyOtp(
          cleanOtp,
          (data) => {
            const token =
              data?.message || data?.accessToken || data?.token || null;
            if (!token || typeof token !== "string") {
              reject(new Error("Invalid OTP. Please check and try again."));
              return;
            }
            resolve(token);
          },
          (err) => {
            reject(
              new Error(err?.message || "Invalid or expired OTP. Try again.")
            );
          },
          reqIdRef.current
        );
      });

      const res = await authService.otpAuth({
        phone,
        accessToken,
      });

      const payload = res?.data || {};
      if (!payload.token || !payload.user) {
        throw new Error(res?.message || "Verification failed.");
      }

      dispatch(
        loginSuccess({
          token: payload.token,
          user: payload.user,
        })
      );

      if (payload.needsOnboarding) {
        if (
          payload.user.fullName &&
          payload.user.fullName.toLowerCase() !== "student"
        ) {
          setFullName(payload.user.fullName);
        }
        if (payload.user.preferredExam) {
          setPreferredExam(payload.user.preferredExam);
        }
        setStep("profile");
        toast.success("Mobile verified! Enter your name to start.");
      } else {
        toast.success(`Welcome back, ${payload.user.fullName}!`);
        navigate("/student/dashboard", { replace: true });
      }
    } catch (err) {
      const msg =
        err?.response?.data?.message ||
        err?.message ||
        "OTP verification failed.";
      setError(msg);
      toast.error(msg);
    } finally {
      setVerifying(false);
    }
  };

  const handleCompleteOnboarding = async (e) => {
    e.preventDefault();
    setError("");

    if (fullName.trim().length < 2) {
      setError("Please enter your full name.");
      return;
    }
    if (!preferredExam) {
      setError("Please select your target exam.");
      return;
    }

    try {
      setSavingProfile(true);
      const res = await authService.completeOnboarding({
        fullName: fullName.trim(),
        preferredExam,
      });

      const payload = res?.data || {};
      if (payload.token && payload.user) {
        dispatch(
          loginSuccess({
            token: payload.token,
            user: payload.user,
          })
        );
      }

      toast.success("You're all set! Let's start practicing.");
      navigate("/student/dashboard", { replace: true });
    } catch (err) {
      const msg =
        err?.response?.data?.message ||
        "Could not save your details. Please try again.";
      setError(msg);
      toast.error(msg);
    } finally {
      setSavingProfile(false);
    }
  };

  return (
    <AuthLayout>
      <div className="grid w-full max-w-5xl overflow-hidden rounded-3xl border border-cyan-500/20 bg-white shadow-2xl shadow-cyan-950/15 lg:grid-cols-12">
        {/* Left Midnight Cyan Brand Panel */}
        <div className="relative hidden flex-col justify-between overflow-hidden bg-gradient-to-br from-[#0B162C] via-[#0E4B68] to-[#06B6D4] p-10 text-white lg:col-span-5 lg:flex">
          <div className="pointer-events-none absolute -right-12 -top-12 h-48 w-48 rounded-full bg-cyan-300/25 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-16 -left-10 h-48 w-48 rounded-full bg-teal-400/20 blur-3xl" />

          <div className="relative z-10">
            <div className="inline-flex rounded-2xl bg-white px-3.5 py-2 shadow-sm">
              <BrandLogo size="md" />
            </div>

            <h1 className="mt-8 text-3xl font-extrabold leading-tight tracking-tight">
              Start Practicing in{" "}
              <span className="text-cyan-300">15 Seconds</span>
            </h1>

            <p className="mt-3 text-sm leading-relaxed text-cyan-100/90">
              Sign in in 10 seconds with Google or Mobile OTP — unlock free bilingual mock tests, chapter tests &amp; live rank.
            </p>
          </div>

          <div className="relative z-10 space-y-3.5 text-sm font-medium text-cyan-50">
            <div className="flex items-center gap-3">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-white/15">
                <Smartphone size={16} className="text-cyan-300" />
              </span>
              <span>1-Tap Google or Mobile OTP Sign-In</span>
            </div>
            <div className="flex items-center gap-3">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-white/15">
                <GraduationCap size={16} className="text-cyan-300" />
              </span>
              <span>SSC, Railway, Bihar Board &amp; Daroga Tests</span>
            </div>
            <div className="flex items-center gap-3">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-white/15">
                <Sparkles size={16} className="text-cyan-300" />
              </span>
              <span>Instant Solutions, Rank &amp; Mistake Notebook</span>
            </div>
          </div>
        </div>

        {/* Right Interactive Form Panel */}
        <div className="flex flex-col justify-center p-6 sm:p-10 lg:col-span-7">
          {/* Mobile Brand Header */}
          <div className="mb-6 flex items-center justify-between lg:hidden">
            <BrandLogo size="md" />
            <span className="rounded-full bg-cyan-50 px-3 py-1 text-xs font-bold text-[#0E4B68] ring-1 ring-cyan-200">
              No Password Needed
            </span>
          </div>

          {/* Step Indicator */}
          <div className="mb-6 flex items-center gap-2 text-xs font-bold">
            <span
              className={`rounded-full px-3 py-1 ${
                step === "phone"
                  ? "bg-gradient-to-r from-[#0B162C] to-[#0891B2] text-white"
                  : "bg-emerald-50 text-emerald-700"
              }`}
            >
              1. Mobile
            </span>
            <span className="h-0.5 w-4 rounded-full bg-slate-200" />
            <span
              className={`rounded-full px-3 py-1 ${
                step === "otp"
                  ? "bg-gradient-to-r from-[#0B162C] to-[#0891B2] text-white"
                  : step === "profile"
                  ? "bg-emerald-50 text-emerald-700"
                  : "bg-slate-100 text-slate-400"
              }`}
            >
              2. OTP
            </span>
            <span className="h-0.5 w-4 rounded-full bg-slate-200" />
            <span
              className={`rounded-full px-3 py-1 ${
                step === "profile"
                  ? "bg-gradient-to-r from-[#0B162C] to-[#0891B2] text-white"
                  : "bg-slate-100 text-slate-400"
              }`}
            >
              3. Start
            </span>
          </div>

          {error && (
            <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-xs font-semibold text-red-700">
              {error}
            </div>
          )}

          {/* ================= STEP 1: PHONE ================= */}
          {step === "phone" && (
            <form onSubmit={handleSendOtp} className="space-y-5">
              <div>
                <h2 className="text-2xl font-extrabold tracking-tight text-slate-900">
                  Start Your Free Account
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  New student or returning? Continue with Google or your 10-digit mobile number.
                </p>
              </div>

              {/* 1-Tap Google Sign-In */}
              <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-3.5">
                <div className="flex justify-center">
                  <GoogleSignInButton text="continue_with" />
                </div>
              </div>

              {/* Clean Divider */}
              <div className="relative flex items-center py-0.5">
                <div className="flex-grow border-t border-slate-200" />
                <span className="mx-3 shrink-0 text-[11px] font-extrabold uppercase tracking-wider text-slate-400">
                  or continue with mobile OTP
                </span>
                <div className="flex-grow border-t border-slate-200" />
              </div>

              <div>
                <label
                  htmlFor="mobile-phone"
                  className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-600"
                >
                  Mobile Number
                </label>
                <div className="flex items-center overflow-hidden rounded-2xl border-2 border-slate-200 bg-slate-50/70 transition focus-within:border-cyan-500 focus-within:bg-white focus-within:ring-4 focus-within:ring-cyan-500/15">
                  <span className="border-r border-slate-200 bg-slate-100/80 px-4 py-3.5 text-sm font-extrabold text-slate-700">
                    +91
                  </span>
                  <input
                    id="mobile-phone"
                    type="tel"
                    inputMode="numeric"
                    maxLength={10}
                    autoFocus
                    value={phone}
                    onChange={(e) =>
                      setPhone(e.target.value.replace(/\D/g, "").slice(0, 10))
                    }
                    placeholder="Enter 10-digit mobile number"
                    className="w-full bg-transparent px-4 py-3.5 text-base font-bold tracking-wider text-slate-900 outline-none placeholder:font-normal placeholder:tracking-normal placeholder:text-slate-400"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={sendingOtp || !sdkReady || phone.length !== 10}
                className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#0B162C] via-[#0E4B68] to-[#06B6D4] px-5 py-3.5 text-sm font-extrabold text-white shadow-md shadow-cyan-900/20 transition hover:from-[#0B162C] hover:via-[#0E5A7A] hover:to-[#0891B2] disabled:cursor-not-allowed disabled:opacity-50"
              >
                <span>
                  {sendingOtp
                    ? "Sending OTP..."
                    : !sdkReady
                    ? "Loading OTP Service..."
                    : "Get OTP"}
                </span>
                <ArrowRight size={17} />
              </button>

              <p className="text-center text-xs text-slate-500">
                Already have an account?{" "}
                <Link
                  to="/login"
                  className="font-bold text-[#0E7490] hover:underline"
                >
                  Sign in
                </Link>
              </p>
            </form>
          )}

          {/* ================= STEP 2: OTP ================= */}
          {step === "otp" && (
            <form onSubmit={handleVerifyOtp} className="space-y-5">
              <div>
                <button
                  type="button"
                  onClick={() => {
                    setStep("phone");
                    setOtp("");
                    setError("");
                  }}
                  className="mb-3 inline-flex items-center gap-1 text-xs font-bold text-[#0E7490] hover:underline"
                >
                  <ArrowLeft size={14} />
                  Change Number
                </button>
                <h2 className="text-2xl font-extrabold tracking-tight text-slate-900">
                  Verify Mobile OTP
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  Enter the {OTP_LENGTH}-digit OTP sent to{" "}
                  <span className="font-bold text-slate-900">+91 {phone}</span>
                </p>
              </div>

              <div>
                <label
                  htmlFor="mobile-otp"
                  className="mb-1.5 block text-xs font-bold text-slate-700"
                >
                  Enter 6 Digit OTP
                </label>
                <div className="flex items-center rounded-2xl border-2 border-slate-200 bg-slate-50/70 px-4 transition focus-within:border-cyan-500 focus-within:bg-white focus-within:ring-4 focus-within:ring-cyan-500/15">
                  <ShieldCheck size={20} className="shrink-0 text-cyan-600" />
                  <input
                    id="mobile-otp"
                    type="text"
                    inputMode="numeric"
                    maxLength={OTP_LENGTH}
                    autoFocus
                    value={otp}
                    onChange={(e) =>
                      setOtp(
                        e.target.value.replace(/\D/g, "").slice(0, OTP_LENGTH)
                      )
                    }
                    placeholder="Enter 6 Digit OTP"
                    className="w-full bg-transparent px-4 py-3.5 text-center text-xl font-extrabold tracking-[0.35em] text-slate-900 outline-none placeholder:text-base placeholder:font-semibold placeholder:tracking-normal placeholder:text-slate-400"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={verifying || otp.length !== OTP_LENGTH}
                className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#0B162C] via-[#0E4B68] to-[#06B6D4] px-5 py-3.5 text-sm font-extrabold text-white shadow-md shadow-cyan-900/20 transition hover:from-[#0B162C] hover:via-[#0E5A7A] hover:to-[#0891B2] disabled:cursor-not-allowed disabled:opacity-50"
              >
                <span>{verifying ? "Verifying..." : "Verify & Continue"}</span>
                <ArrowRight size={17} />
              </button>

              <div className="text-center text-xs font-semibold text-slate-500">
                {resendTimer > 0 ? (
                  <span>Resend OTP in {resendTimer}s</span>
                ) : (
                  <button
                    type="button"
                    onClick={handleResendOtp}
                    disabled={sendingOtp}
                    className="font-bold text-[#0E7490] hover:underline"
                  >
                    Didn&apos;t get it? Resend OTP
                  </button>
                )}
              </div>
            </form>
          )}

          {/* ================= STEP 3: QUICK PROFILE (NAME + EXAM) ================= */}
          {step === "profile" && (
            <form onSubmit={handleCompleteOnboarding} className="space-y-5">
              <div>
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700 ring-1 ring-emerald-200">
                  <CheckCircle2 size={13} />
                  +91 {phone} Verified
                </span>
                <h2 className="mt-2.5 text-2xl font-extrabold tracking-tight text-slate-900">
                  Almost Done! Quick Setup
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  Just enter your name and pick your exam to start practicing
                  immediately.
                </p>
              </div>

              {/* Full Name */}
              <div>
                <label
                  htmlFor="student-fullname"
                  className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-600"
                >
                  Your Full Name
                </label>
                <div className="flex items-center rounded-2xl border-2 border-slate-200 bg-slate-50/70 px-4 transition focus-within:border-cyan-500 focus-within:bg-white focus-within:ring-4 focus-within:ring-cyan-500/15">
                  <User size={18} className="shrink-0 text-slate-400" />
                  <input
                    id="student-fullname"
                    type="text"
                    autoFocus
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="e.g. Rahul Kumar"
                    className="w-full bg-transparent px-3 py-3 text-sm font-bold text-slate-900 outline-none placeholder:font-normal placeholder:text-slate-400"
                  />
                </div>
              </div>

              {/* Target Exam Tap Chips */}
              <div>
                <p className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-600">
                  Select Your Target Exam
                </p>
                <div className="max-h-52 space-y-3 overflow-y-auto rounded-2xl border border-slate-200 bg-slate-50/70 p-3">
                  {EXAM_PREFERENCE_GROUPS.map((group) => (
                    <div key={group.label}>
                      <p className="mb-1.5 text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                        {group.label}
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {(group.options || []).map((exam) => {
                          const selected = preferredExam === exam;
                          return (
                            <button
                              key={exam}
                              type="button"
                              onClick={() => setPreferredExam(exam)}
                              className={`cursor-pointer rounded-full px-3 py-1.5 text-xs font-bold transition ${
                                selected
                                  ? "bg-gradient-to-r from-[#0B162C] via-[#0E4B68] to-[#06B6D4] text-white shadow-xs"
                                  : "border border-slate-200 bg-white text-slate-700 hover:border-cyan-400 hover:text-[#0E4B68]"
                              }`}
                            >
                              {exam}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <button
                type="submit"
                disabled={
                  savingProfile || fullName.trim().length < 2 || !preferredExam
                }
                className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#0B162C] via-[#0E4B68] to-[#06B6D4] px-5 py-3.5 text-sm font-extrabold text-white shadow-md shadow-cyan-900/20 transition hover:from-[#0B162C] hover:via-[#0E5A7A] hover:to-[#0891B2] disabled:cursor-not-allowed disabled:opacity-50"
              >
                <span>
                  {savingProfile ? "Setting up..." : "Start Practicing"}
                </span>
                <ArrowRight size={17} />
              </button>
            </form>
          )}
        </div>
      </div>
    </AuthLayout>
  );
}

export default RegisterPage;
