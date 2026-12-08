
import { useState } from "react";
import { ArrowUpRight, ChevronDown } from "lucide-react";

const faqs = [
  {
    question: "What exactly is Laddr?",
    answer:
      "Laddr is a problem-solving memory and revision platform for developers preparing for coding interviews. It helps you organise solved problems, schedule revisions, track your preparation and explore company-wise question mappings.",
  },
  {
    question: "How does spaced repetition work in Laddr?",
    answer:
      "Laddr uses an SM-2-based spaced-repetition workflow. You review a problem, provide recall feedback, and the scheduling system uses that feedback to adjust future review intervals.",
  },
  {
    question: "Do I need to solve problems directly on Laddr?",
    answer:
      "No. You can solve problems on platforms such as LeetCode or Codeforces and use Laddr to organise the problems and revisit them later.",
  },
  {
    question: "Can I save my own approaches and notes?",
    answer:
      "Yes. Laddr's problem library supports storing your problem-solving information so you can return to your own understanding during future revisions.",
  },
  {
    question: "Does Laddr support company-wise preparation?",
    answer:
      "Yes. Laddr includes a Target Companies section with company-wise question mappings to help you explore problems associated with different organisations.",
  },
  {
    question: "Is Laddr free?",
    answer:
      "All Laddr features are available free right now. There is no paid plan being promoted at this stage.",
  },
  {
    question: "Who should use Laddr?",
    answer:
      "Laddr is designed for students, competitive programmers and software engineering candidates who solve coding problems and want a more organised way to revisit and retain what they learn.",
  },
];

const FAQ = () => {
  const [openIndex, setOpenIndex] = useState(0);

  return (
    <section
      id="faq"
      className="bg-[#0b0b0c] px-5 py-24 text-white md:px-10 md:py-32 lg:px-16"
    >
      <div className="mx-auto grid max-w-[1440px] gap-14 md:grid-cols-[0.8fr_1.2fr] md:gap-24">
        {/* Left column */}
        <div>
          <div className="mb-5 flex items-center gap-3">
            <span className="h-[2px] w-7 bg-[#c6f432]" />
            <span className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#c6f432]">
              Frequently asked
            </span>
          </div>

          <h2 className="max-w-[440px] text-[clamp(2.6rem,5vw,4.5rem)] font-semibold leading-[1.04] tracking-[-0.065em]">
            Good questions.
            <br />
            <span className="text-white/35">Clear answers.</span>
          </h2>

          <p className="mt-6 max-w-[340px] text-[13px] leading-[1.9] text-white/40">
            Everything you need to understand how Laddr fits into your
            problem-solving journey.
          </p>

          <a
            href="mailto:ranjitksingh.079@gmail.com"
            className="mt-8 inline-flex items-center gap-2 text-[12px] font-medium text-[#c6f432] transition-all hover:gap-3"
          >
            Still have questions? Contact us
            <ArrowUpRight size={14} />
          </a>
        </div>

        {/* Right column */}
        <div className="border-t border-white/[0.10]">
          {faqs.map((faq, index) => {
            const isOpen = openIndex === index;
            const panelId = `faq-answer-${index}`;

            return (
              <div
                key={faq.question}
                className="border-b border-white/[0.10]"
              >
                <button
                  type="button"
                  aria-expanded={isOpen}
                  aria-controls={panelId}
                  onClick={() => setOpenIndex(isOpen ? null : index)}
                  className="flex w-full items-center justify-between gap-5 py-6 text-left"
                >
                  <span
                    className={`text-[13px] font-medium leading-7 transition-colors duration-200 md:text-[14px] ${
                      isOpen ? "text-white" : "text-white/60 hover:text-white"
                    }`}
                  >
                    {faq.question}
                  </span>

                  <span
                    className={`flex h-7 w-7 shrink-0 items-center justify-center border transition-all duration-300 ${
                      isOpen
                        ? "rotate-180 border-[#c6f432]/40 bg-[#c6f432]/10 text-[#c6f432]"
                        : "border-white/10 text-white/35"
                    }`}
                  >
                    <ChevronDown size={15} />
                  </span>
                </button>

                <div
                  id={panelId}
                  hidden={!isOpen}
                  className="pb-6 pr-10"
                >
                  <p className="max-w-[620px] text-[12px] leading-[1.95] text-white/40 md:text-[13px]">
                    {faq.answer}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};

export default FAQ;
