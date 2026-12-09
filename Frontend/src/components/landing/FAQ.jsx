
import { useState } from "react";
import { ArrowUpRight, ChevronDown } from "lucide-react";

const faqs = [
  {
    question: "What is Laddr, and why should I use it?",
    answer:
      "Laddr is a coding problem revision workspace built for developers preparing for technical interviews. It helps you organise problems you've solved, revisit them through spaced repetition, track your recall and understand your preparation. The goal is simple: help you remember what you've already learned instead of constantly solving problems and forgetting them.",
  },
  {
    question: "I already use LeetCode. Why do I need Laddr?",
    answer:
      "LeetCode and similar platforms are great for practising new problems. But solving a problem once doesn't mean you'll remember its approach weeks later or during an interview. Laddr complements your existing practice by helping you organise previously solved problems, schedule revisions and track how well you recall their solutions.",
  },
  {
    question: "How does Laddr help me remember coding problems?",
    answer:
      "Laddr uses an SM-2-based spaced-repetition workflow. When you review a saved problem, you rate your recall using Again, Hard, Good or Easy. Based on your feedback, the scheduler adjusts the next review interval. This helps you revisit problems at planned intervals instead of relying entirely on memory or manual tracking.",
  },
  {
    question: "Do I have to solve problems directly on Laddr?",
    answer:
      "Not at all. Continue solving problems on LeetCode, Codeforces or wherever you prefer. Once you've solved a problem, add it to Laddr to organise your notes, track your revision history and revisit it later. Laddr focuses on what happens after you solve a problem.",
  },
  {
    question: "Can I prepare for specific company interviews with Laddr?",
    answer:
      "Yes. Laddr includes company-wise question mappings that help you explore coding problems associated with different organisations. You can use these mappings to organise your preparation around target companies. Availability depends on the company-question data present in the catalog.",
  },
  {
    question: "Will Laddr help me identify my weak areas?",
    answer:
      "Laddr provides revision and performance insights based on your saved problems and recorded review activity. You can use these insights to understand your recall patterns, monitor your preparation and identify areas that may need more revision. The usefulness of these insights grows as you build your review history.",
  },
  {
    question: "Is Laddr free to use?",
    answer:
      "Yes. Currently, all Laddr features are available free of charge. There is no paid plan being promoted at this stage. You can explore the platform and build your personal problem revision workflow without a subscription.",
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
            Everything you need to know before making Laddr part of your
            problem-solving journey.
          </p>

          <a
            href="mailto:getladdr@gmail.com"
            className="mt-8 inline-flex items-center gap-2 text-[12px] font-medium text-[#c6f432] transition-all hover:gap-3"
          >
            Still have questions? Contact us
            <ArrowUpRight size={14} />
          </a>
        </div>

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
