
import { useState } from "react";
import { GoogleLogin } from "@react-oauth/google";
import { useNavigate } from "react-router-dom";
import {
  ArrowDownRight,
  ArrowUpRight,
  BrainCircuit,
  ChartNoAxesCombined,
  Check,
  Clock3,
  Layers3,
  RefreshCw,
  Target,
  Workflow,
} from "lucide-react";

import { googleLogin } from "@/services/authApi";
import { useAuth } from "@/context/AuthContext";

const Hero = () => {
  const navigate = useNavigate();
  const { login } = useAuth();
  const [loginError, setLoginError] = useState("");

  const handleSuccess = async (credentialResponse) => {
    try {
      setLoginError("");
      const data = await googleLogin(credentialResponse.credential);
      login(data.token, data.user);
      navigate("/dashboard");
    } catch (error) {
      console.error("Google Login Error:", error);
      setLoginError("Sign in couldn't be completed. Please try again.");
    }
  };

  const handleError = () => {
    setLoginError("Google sign in was unsuccessful. Please try again.");
  };

  return (
    <section
      id="hero"
      className="laddr-hero relative isolate overflow-hidden bg-[#0b0b0c] px-5 pb-16 pt-32 text-white sm:px-8 md:pt-36 lg:px-16"
    >
      <style>{`
        .laddr-hero {
          --lime: #c6f432;
        }

        .hero-grid {
          background-image:
            linear-gradient(rgba(255,255,255,.025) 1px, transparent 1px),
            linear-gradient(90deg, rgba(255,255,255,.025) 1px, transparent 1px);
          background-size: 44px 44px;
          mask-image: linear-gradient(to bottom, black, transparent 90%);
        }

        @keyframes hero-enter {
          from { opacity: 0; transform: translateY(18px); }
          to { opacity: 1; transform: translateY(0); }
        }

        @keyframes signal-flow {
          to { stroke-dashoffset: -42; }
        }

        @keyframes node-pulse {
          0%, 100% { opacity: .45; transform: scale(.9); }
          50% { opacity: 1; transform: scale(1.12); }
        }

        @keyframes hero-drift {
          0%, 100% { transform: translateY(0); }
          50% { transform: translateY(-7px); }
        }

        @keyframes scan-line {
          0% { transform: translateY(-100%); }
          100% { transform: translateY(400%); }
        }

        .hero-enter {
          animation: hero-enter .8s cubic-bezier(.2,.7,.2,1) both;
        }

        .signal-path {
          stroke-dasharray: 5 8;
          animation: signal-flow 5s linear infinite;
        }

        .node-pulse {
          animation: node-pulse 3s ease-in-out infinite;
        }

        .hero-drift {
          animation: hero-drift 6s ease-in-out infinite;
        }

        .hero-scan {
          animation: scan-line 7s ease-in-out infinite;
        }

        @media (prefers-reduced-motion: reduce) {
          .hero-enter,
          .signal-path,
          .node-pulse,
          .hero-drift,
          .hero-scan {
            animation: none !important;
          }
        }
      `}</style>

      {/* Technical background */}
      <div
        aria-hidden="true"
        className="hero-grid pointer-events-none absolute inset-x-0 top-0 -z-10 h-[650px]"
      />

      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-40 top-24 -z-10 h-[420px] w-[420px] rounded-full bg-[#c6f432]/[0.035] blur-[110px]"
      />

      <div className="mx-auto max-w-[1320px]">
        {/* Small product identifier */}
        <div className="hero-enter mb-8 flex items-center gap-3">
          <span className="flex h-7 w-7 items-center justify-center bg-[#c6f432] text-[13px] font-black text-[#0b0b0c]">
            L
          </span>
          <span className="text-[10px] font-semibold uppercase tracking-[0.2em] text-white/45">
            The problem-solving memory system
          </span>
          <span className="h-px w-12 bg-white/15" />
          <span className="text-[9px] tracking-widest text-[#c6f432]/70">
            LADDR / 01
          </span>
        </div>

        {/* Asymmetric hero */}
        <div className="grid items-center gap-12 lg:grid-cols-[0.88fr_1.12fr] lg:gap-8">
          {/* Left: Message and sign in */}
          <div className="relative z-10 max-w-[590px]">
            <h1 className="hero-enter text-[clamp(3.3rem,6.8vw,6.2rem)] font-semibold leading-[0.98] tracking-[-0.075em]">
              Solve.
              <br />
              <span className="text-white/35">Remember.</span>
              <br />
              <span className="text-[#c6f432]">Get better.</span>
            </h1>

            <div
              className="hero-enter mt-7 flex gap-4"
              style={{ animationDelay: "120ms" }}
            >
              <span className="mt-1 h-12 w-[2px] shrink-0 bg-[#c6f432]" />
              <p className="max-w-[410px] text-[13px] leading-[1.9] text-white/50 sm:text-[14px]">
                The problems you solve should become knowledge you keep.
                Organise your practice, revisit solutions with spaced
                repetition, and build interview readiness over time.
              </p>
            </div>

            <div
              id="get-started"
              className="hero-enter mt-8 scroll-mt-28"
              style={{ animationDelay: "240ms" }}
            >
              <div className="inline-flex rounded-full bg-white p-[2px]">
                <GoogleLogin
                  onSuccess={handleSuccess}
                  onError={handleError}
                  text="continue_with"
                  shape="pill"
                  theme="filled_black"
                  size="large"
                />
              </div>

              {loginError && (
                <p role="alert" className="mt-3 text-sm text-red-400">
                  {loginError}
                </p>
              )}

              <p className="mt-3 text-[10px] text-white/30">
                Start organising your problem-solving journey.
              </p>
            </div>

            <a
              href="#how"
              className="hero-enter mt-8 inline-flex items-center gap-2 text-[11px] text-white/40 transition-colors hover:text-[#c6f432]"
              style={{ animationDelay: "320ms" }}
            >
              Explore the workflow
              <ArrowDownRight size={14} />
            </a>
          </div>

          {/* Right: Custom knowledge-flow illustration */}
          <div
            className="hero-enter relative mx-auto w-full max-w-[620px]"
            style={{ animationDelay: "180ms" }}
          >
            <div className="relative overflow-hidden border border-white/[0.10] bg-[#101012]">
              {/* Illustration header */}
              <div className="flex items-center justify-between border-b border-white/[0.08] px-4 py-3 sm:px-5">
                <div className="flex items-center gap-2">
                  <Workflow size={14} className="text-[#c6f432]" />
                  <span className="text-[9px] font-semibold uppercase tracking-[0.17em] text-white/55">
                    The memory engine
                  </span>
                </div>
                <span className="text-[9px] tracking-wider text-white/25">
                  SYSTEM / 001
                </span>
              </div>

              {/* Main diagram */}
              <div className="relative px-3 py-4 sm:px-5 sm:py-5">
                <div className="pointer-events-none absolute inset-0 opacity-30">
                  <svg
                    viewBox="0 0 600 420"
                    preserveAspectRatio="none"
                    className="h-full w-full"
                    aria-hidden="true"
                  >
                    <defs>
                      <pattern
                        id="hero-dot-grid"
                        width="22"
                        height="22"
                        patternUnits="userSpaceOnUse"
                      >
                        <circle
                          cx="1"
                          cy="1"
                          r="1"
                          fill="#ffffff"
                          opacity=".22"
                        />
                      </pattern>
                    </defs>
                    <rect width="600" height="420" fill="url(#hero-dot-grid)" />
                  </svg>
                </div>

                <div className="relative z-10">
                  {/* Top label */}
                  <div className="mb-5 flex items-center justify-between">
                    <span className="text-[9px] uppercase tracking-widest text-white/30">
                      From practice to recall
                    </span>
                    <span className="flex items-center gap-2 text-[9px] text-[#c6f432]/75">
                      <span className="node-pulse h-1.5 w-1.5 rounded-full bg-[#c6f432]" />
                      Learning loop
                    </span>
                  </div>

                  {/* Main flow nodes */}
                  <div className="relative">
                    <svg
                      viewBox="0 0 600 240"
                      className="absolute inset-0 h-full w-full overflow-visible"
                      fill="none"
                      aria-hidden="true"
                    >
                      <path
                        d="M110 65 C180 65 180 65 250 65 S390 65 490 65"
                        stroke="#c6f432"
                        strokeOpacity=".35"
                        strokeWidth="1.5"
                      />
                      <path
                        d="M110 65 C180 65 180 65 250 65 S390 65 490 65"
                        stroke="#c6f432"
                        strokeWidth="2"
                        className="signal-path"
                      />
                      <path
                        d="M490 65 C545 65 545 175 490 175 S180 175 110 175"
                        stroke="white"
                        strokeOpacity=".18"
                        strokeWidth="1.5"
                        strokeDasharray="4 7"
                      />
                    </svg>

                    <div className="relative grid grid-cols-3 gap-2 sm:gap-5">
                      {[
                        {
                          icon: Layers3,
                          number: "01",
                          title: "Capture",
                          sub: "Problem solved",
                        },
                        {
                          icon: BrainCircuit,
                          number: "02",
                          title: "Understand",
                          sub: "Knowledge saved",
                        },
                        {
                          icon: RefreshCw,
                          number: "03",
                          title: "Revisit",
                          sub: "Recall reinforced",
                        },
                      ].map(({ icon: Icon, number, title, sub }, index) => (
                        <div
                          key={number}
                          className="hero-drift relative flex min-w-0 flex-col items-center"
                          style={{ animationDelay: `${index * 450}ms` }}
                        >
                          <div className="flex h-11 w-11 items-center justify-center border border-[#c6f432]/30 bg-[#151a0e] text-[#c6f432] shadow-[0_0_24px_rgba(198,244,50,0.06)] sm:h-14 sm:w-14">
                            <Icon size={20} strokeWidth={1.5} />
                          </div>
                          <span className="mt-3 text-[11px] font-semibold text-white/85">
                            {title}
                          </span>
                          <span className="mt-1 text-center text-[9px] text-white/35">
                            {sub}
                          </span>
                        </div>
                      ))}
                    </div>

                    {/* Connecting lower loop */}
                    <div className="relative mt-7 flex justify-center">
                      <div className="flex items-center gap-2 border border-white/10 bg-[#151517] px-4 py-2.5">
                        <Target size={13} className="text-[#c6f432]" />
                        <span className="text-[10px] text-white/60">
                          Stronger interview readiness
                        </span>
                        <ArrowUpRight size={12} className="text-[#c6f432]" />
                      </div>
                    </div>
                  </div>

                  {/* Revision preview strip */}
                  <div className="mt-5 border-t border-white/[0.08] pt-4">
                    <div className="mb-3 flex items-center justify-between">
                      <span className="text-[9px] font-semibold uppercase tracking-widest text-white/35">
                        A problem's journey
                      </span>
                      <span className="text-[9px] text-[#c6f432]">
                        Illustrative example
                      </span>
                    </div>

                    <div className="grid grid-cols-[1fr_auto_1fr_auto_1fr] items-center gap-2">
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <Check size={11} className="text-[#c6f432]" />
                          <span className="truncate text-[10px] text-white/75">
                            Two Sum
                          </span>
                        </div>
                        <p className="mt-1 pl-[18px] text-[9px] text-white/30">
                          Captured
                        </p>
                      </div>

                      <ArrowUpRight size={12} className="text-white/20" />

                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <BrainCircuit size={11} className="text-[#c6f432]" />
                          <span className="truncate text-[10px] text-white/75">
                            Recall
                          </span>
                        </div>
                        <p className="mt-1 pl-[18px] text-[9px] text-white/30">
                          Revisited
                        </p>
                      </div>

                      <ArrowUpRight size={12} className="text-white/20" />

                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <Clock3 size={11} className="text-[#c6f432]" />
                          <span className="truncate text-[10px] text-white/75">
                            Schedule
                          </span>
                        </div>
                        <p className="mt-1 pl-[18px] text-[9px] text-white/30">
                          Next review
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Bottom technical footer */}
              <div className="flex items-center justify-between border-t border-white/[0.08] px-4 py-3 sm:px-5">
                <span className="text-[8px] tracking-[0.18em] text-white/25">
                  ORGANISE / RETAIN / REVISIT
                </span>
                <span className="text-[8px] tracking-[0.15em] text-[#c6f432]/65">
                  LADDR MEMORY SYSTEM
                </span>
              </div>
            </div>

            {/* Small floating annotation */}
            <div className="hero-drift absolute -bottom-5 -right-2 hidden items-center gap-2 border border-white/10 bg-[#171719] px-3 py-2.5 shadow-xl sm:flex">
              <div className="flex h-7 w-7 items-center justify-center bg-[#c6f432]/10 text-[#c6f432]">
                <BrainCircuit size={14} />
              </div>
              <div>
                <p className="text-[9px] font-medium text-white/80">
                  Don't lose the pattern
                </p>
                <p className="mt-0.5 text-[8px] text-white/35">
                  Keep learning connected
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Compact product capabilities */}
        <div className="mt-16 border-t border-white/[0.10] pt-5">
          <div className="flex flex-wrap items-center justify-between gap-x-8 gap-y-4">
            <span className="text-[9px] font-semibold uppercase tracking-[0.18em] text-white/30">
              One connected workspace
            </span>

            <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
              {[
                [Layers3, "Problem library"],
                [RefreshCw, "Spaced repetition"],
                [ChartNoAxesCombined, "Learning analytics"],
                [Target, "Company preparation"],
              ].map(([Icon, label]) => (
                <span
                  key={label}
                  className="flex items-center gap-2 text-[10px] text-white/45"
                >
                  <Icon size={13} className="text-[#c6f432]/70" />
                  {label}
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default Hero;
