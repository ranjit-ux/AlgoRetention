
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";

const faqs = [
  {
    q: "How does the revision system work?",
    a: "Laddr schedules future reviews based on your revision performance using spaced-repetition principles.",
  },
  {
    q: "What is recall strength?",
    a: "Recall strength represents the share of recorded review events in which you successfully recalled a problem. It reflects review history, not a guaranteed measure of long-term memory.",
  },
  {
    q: "Why is a problem showing as due?",
    a: "Its scheduled next revision date has arrived or passed. Completing the revision updates its future schedule.",
  },
  {
    q: "How often should I revise?",
    a: "Try to complete your due revisions regularly. Consistent review helps maintain your learning schedule.",
  },
  {
    q: "Can I edit my problem notes later?",
    a: "Yes. You can update the notes and editable details of your saved problems.",
  },
  {
    q: "What happens to analytics when I delete a problem?",
    a: "Deleted problems leave your current problem inventory. Historical revision records may still contribute to historical activity and review analytics.",
  },
  {
    q: "What do Again, Hard, Good and Easy mean?",
    a: "They represent how well you recalled a problem during a review. Your selection is used by the revision scheduler to determine the next interval.",
  },
  {
    q: "Why can recall strength decrease?",
    a: "Forgotten review events affect the recall-strength calculation. The score reflects recorded review outcomes rather than just the number of problems solved.",
  },
  {
    q: "Are company tags automatically fetched?",
    a: "Company-question mappings are used when matching catalog questions are available. Not every question necessarily has company mapping data.",
  },
  {
    q: "How are topic labels determined?",
    a: "Laddr uses the official question catalog's topic metadata for topic-based intelligence where catalog information is available.",
  },
];

const FAQSection = () => {
  return (
    <section className="border-t border-white/10 py-12">
      <div className="mb-8">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#c6f432]">
          Need clarity?
        </p>

        <h2 className="mt-3 text-3xl font-semibold tracking-tight text-white">
          Frequently asked questions.
        </h2>

        <p className="mt-3 text-sm text-white/45">
          Answers to common questions about using Laddr.
        </p>
      </div>

      <Accordion
        type="single"
        collapsible
        className="w-full"
      >
        {faqs.map((faq, index) => (
          <AccordionItem
            key={index}
            value={`faq-${index}`}
            className="border-b border-white/10"
          >
            <AccordionTrigger className="py-5 text-left text-sm font-medium text-white hover:text-[#c6f432] hover:no-underline">
              {faq.q}
            </AccordionTrigger>

            <AccordionContent className="max-w-3xl pb-5 text-sm leading-7 text-white/50">
              {faq.a}
            </AccordionContent>
          </AccordionItem>
        ))}
      </Accordion>
    </section>
  );
};

export default FAQSection;
