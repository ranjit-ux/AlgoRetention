
import { useEffect, useRef } from "react";
import {
  ArrowUpRight,
  Layers3,
  BrainCircuit,
  RefreshCw,
  Target,
} from "lucide-react";

const steps = [
  {
    number: "01",
    title: "Capture",
    description: "Save the problems you solve in one organised library.",
    icon: Layers3,
    detail: "YOUR PROBLEM LIBRARY",
  },
  {
    number: "02",
    title: "Understand",
    description: "Keep your approach, intuition and complexity notes.",
    icon: BrainCircuit,
    detail: "YOUR SOLUTION KNOWLEDGE",
  },
  {
    number: "03",
    title: "Revisit",
    description: "Use spaced repetition to bring problems back at the right time.",
    icon: RefreshCw,
    detail: "YOUR REVISION CYCLE",
  },
  {
    number: "04",
    title: "Improve",
    description: "Use your progress and company preparation to focus your effort.",
    icon: Target,
    detail: "YOUR INTERVIEW PREPARATION",
  },
];

const HowItWorks = () => {
  const sectionRef = useRef(null);

  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;

    const elements = section.querySelectorAll("[data-reveal]");

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.15 }
    );

    elements.forEach((element) => observer.observe(element));

    return () => observer.disconnect();
  }, []);

  return (
    <section
      id="how"
      ref={sectionRef}
      className="relative overflow-hidden bg-[#0e0e10] px-5 py-16 text-white sm:px-8 md:py-20 lg:px-16"
    >
      <style>{`
        [data-reveal] {
          opacity: 0;
          transform: translateY(22px);
          transition:
            opacity 700ms ease,
            transform 700ms cubic-bezier(.2,.7,.2,1);
        }

        [data-reveal].is-visible {
          opacity: 1;
          transform: translateY(0);
        }

        .process-step {
          transition: transform 300ms ease;
        }

        .process-step:hover {
          transform: translateY(-5px);
        }

        .process-line {
          transform-origin: left;
          transform: scaleX(0);
          transition: transform 1.2s cubic-bezier(.2,.7,.2,1);
        }

        .is-visible .process-line {
          transform: scaleX(1);
        }

        @media (prefers-reduced-motion: reduce) {
          [data-reveal],
          .process-step,
          .process-line {
            transition: none !important;
            transform: none !important;
          }
        }
      `}</style>

      <div className="mx-auto max-w-[1240px]">
        <div
          data-reveal
          className="flex flex-col justify-between gap-5 border-b border-white/10 pb-8 md:flex-row md:items-end"
        >
          <div>
            <div className="mb-3 flex items-center gap-2">
              <span className="h-[2px] w-6 bg-[#c6f432]" />
              <span className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#c6f432]">
                The Laddr workflow
              </span>
            </div>

            <h2 className="max-w-[580px] text-[clamp(2rem,4vw,3.6rem)] font-semibold leading-[1.05] tracking-[-0.065em]">
              Solve it once.
              <span className="text-[#c6f432]"> Build on it.</span>
            </h2>
          </div>

          <p className="max-w-[330px] text-[13px] leading-6 text-white/45">
            Turn individual problem-solving sessions into knowledge you can
            revisit, strengthen and use.
          </p>
        </div>

        <div data-reveal className="relative mt-10">
          <div className="absolute left-[7%] right-[7%] top-[21px] hidden h-px bg-white/10 md:block">
            <div className="process-line h-full bg-[#c6f432]/70" />
          </div>

          <div className="grid grid-cols-1 gap-7 sm:grid-cols-2 md:grid-cols-4 md:gap-5">
            {steps.map((step, index) => {
              const Icon = step.icon;

              return (
                <article
                  key={step.number}
                  className="process-step group relative"
                  style={{ transitionDelay: `${index * 70}ms` }}
                >
                  <div className="relative z-10 flex h-[43px] w-[43px] items-center justify-center border border-white/15 bg-[#0e0e10] text-[#c6f432] transition-all duration-300 group-hover:border-[#c6f432] group-hover:bg-[#c6f432] group-hover:text-[#0b0b0c]">
                    <Icon size={18} strokeWidth={1.7} />
                  </div>

                  <div className="mt-5 flex items-center gap-3">
                    <span className="text-[10px] font-semibold tracking-widest text-[#c6f432]/70">
                      {step.number}
                    </span>
                    <span className="h-px flex-1 bg-white/[0.08]" />
                  </div>

                  <h3 className="mt-3 text-[19px] font-semibold tracking-[-0.04em]">
                    {step.title}
                  </h3>

                  <p className="mt-2 max-w-[240px] text-[12px] leading-[1.75] text-white/45">
                    {step.description}
                  </p>
                </article>
              );
            })}
          </div>
        </div>

        <div
          data-reveal
          className="mt-10 flex items-center justify-between border-t border-white/[0.08] pt-5"
        >
          <p className="text-[11px] text-white/35">
            A repeatable system for better recall.
          </p>

          <a
            href="#features"
            className="group inline-flex items-center gap-2 text-[11px] font-medium text-[#c6f432]"
          >
            Explore the product
            <ArrowUpRight
              size={14}
              className="transition-transform duration-300 group-hover:translate-x-1 group-hover:-translate-y-1"
            />
          </a>
        </div>
      </div>
    </section>
  );
};

export default HowItWorks;



// import { useEffect, useRef } from "react";
// import {
//   ArrowUpRight,
//   Layers3,
//   BrainCircuit,
//   RefreshCw,
//   Target,
// } from "lucide-react";

// const steps = [
//   {
//     number: "01",
//     title: "Capture",
//     description: "Save the problems you solve in one organised library.",
//     icon: Layers3,
//     detail: "YOUR PROBLEM LIBRARY",
//   },
//   {
//     number: "02",
//     title: "Understand",
//     description: "Keep your approach, intuition and complexity notes.",
//     icon: BrainCircuit,
//     detail: "YOUR SOLUTION KNOWLEDGE",
//   },
//   {
//     number: "03",
//     title: "Revisit",
//     description: "Use spaced repetition to bring problems back at the right time.",
//     icon: RefreshCw,
//     detail: "YOUR REVISION CYCLE",
//   },
//   {
//     number: "04",
//     title: "Improve",
//     description: "Use your progress and company preparation to focus your effort.",
//     icon: Target,
//     detail: "YOUR INTERVIEW PREPARATION",
//   },
// ];

// const HowItWorks = () => {
//   const sectionRef = useRef(null);

//   useEffect(() => {
//     const section = sectionRef.current;
//     if (!section) return;

//     const elements = section.querySelectorAll("[data-reveal]");

//     const observer = new IntersectionObserver(
//       (entries) => {
//         entries.forEach((entry) => {
//           if (entry.isIntersecting) {
//             entry.target.classList.add("is-visible");
//             observer.unobserve(entry.target);
//           }
//         });
//       },
//       { threshold: 0.15 }
//     );

//     elements.forEach((element) => observer.observe(element));

//     return () => observer.disconnect();
//   }, []);

//   return (
//     <section
//       id="how"
//       ref={sectionRef}
//       className="relative overflow-hidden bg-[#0e0e10] px-5 py-16 text-white sm:px-8 md:py-20 lg:px-16"
//     >
//       <style>{`
//         [data-reveal] {
//           opacity: 0;
//           transform: translateY(22px);
//           transition:
//             opacity 700ms ease,
//             transform 700ms cubic-bezier(.2,.7,.2,1);
//         }

//         [data-reveal].is-visible {
//           opacity: 1;
//           transform: translateY(0);
//         }

//         .process-step {
//           transition: transform 300ms ease;
//         }

//         .process-step:hover {
//           transform: translateY(-5px);
//         }

//         .process-line {
//           transform-origin: left;
//           transform: scaleX(0);
//           transition: transform 1.2s cubic-bezier(.2,.7,.2,1);
//         }

//         .is-visible .process-line {
//           transform: scaleX(1);
//         }

//         @media (prefers-reduced-motion: reduce) {
//           [data-reveal],
//           .process-step,
//           .process-line {
//             transition: none !important;
//             transform: none !important;
//           }
//         }
//       `}</style>

//       <div className="mx-auto max-w-[1240px]">
//         <div
//           data-reveal
//           className="flex flex-col justify-between gap-5 border-b border-white/10 pb-8 md:flex-row md:items-end"
//         >
//           <div>
//             <div className="mb-3 flex items-center gap-2">
//               <span className="h-[2px] w-6 bg-[#c6f432]" />
//               <span className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#c6f432]">
//                 The Laddr workflow
//               </span>
//             </div>

//             <h2 className="max-w-[580px] text-[clamp(2rem,4vw,3.6rem)] font-semibold leading-[1.05] tracking-[-0.065em]">
//               Solve it once.
//               <span className="text-[#c6f432]"> Build on it.</span>
//             </h2>
//           </div>

//           <p className="max-w-[330px] text-[13px] leading-6 text-white/45">
//             Turn individual problem-solving sessions into knowledge you can
//             revisit, strengthen and use.
//           </p>
//         </div>

//         <div data-reveal className="relative mt-10">
//           <div className="absolute left-[7%] right-[7%] top-[21px] hidden h-px bg-white/10 md:block">
//             <div className="process-line h-full bg-[#c6f432]/70" />
//           </div>

//           <div className="grid grid-cols-1 gap-7 sm:grid-cols-2 md:grid-cols-4 md:gap-5">
//             {steps.map((step, index) => {
//               const Icon = step.icon;

//               return (
//                 <article
//                   key={step.number}
//                   className="process-step group relative"
//                   style={{ transitionDelay: `${index * 70}ms` }}
//                 >
//                   <div className="relative z-10 flex h-[43px] w-[43px] items-center justify-center border border-white/15 bg-[#0e0e10] text-[#c6f432] transition-all duration-300 group-hover:border-[#c6f432] group-hover:bg-[#c6f432] group-hover:text-[#0b0b0c]">
//                     <Icon size={18} strokeWidth={1.7} />
//                   </div>

//                   <div className="mt-5 flex items-center gap-3">
//                     <span className="text-[10px] font-semibold tracking-widest text-[#c6f432]/70">
//                       {step.number}
//                     </span>
//                     <span className="h-px flex-1 bg-white/[0.08]" />
//                   </div>

//                   <h3 className="mt-3 text-[19px] font-semibold tracking-[-0.04em]">
//                     {step.title}
//                   </h3>

//                   <p className="mt-2 max-w-[240px] text-[12px] leading-[1.75] text-white/45">
//                     {step.description}
//                   </p>
//                 </article>
//               );
//             })}
//           </div>
//         </div>

//         <div
//           data-reveal
//           className="mt-10 flex items-center justify-between border-t border-white/[0.08] pt-5"
//         >
//           <p className="text-[11px] text-white/35">
//             A repeatable system for better recall.
//           </p>

//           <a
//             href="#features"
//             className="group inline-flex items-center gap-2 text-[11px] font-medium text-[#c6f432]"
//           >
//             Explore the product
//             <ArrowUpRight
//               size={14}
//               className="transition-transform duration-300 group-hover:translate-x-1 group-hover:-translate-y-1"
//             />
//           </a>
//         </div>
//       </div>
//     </section>
//   );
// };

// export default HowItWorks;
