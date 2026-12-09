
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";

const faqs = [
  {
    q: "How do I add a problem to my library?",
    a: "Open your Problem Library and select the option to add a problem. Enter the available problem details, add your notes if needed, and save it. You can add problems you've already solved on other platforms so you can organise and revisit them through Laddr.",
  },
  {
    q: "Can I add problems that I solved before joining Laddr?",
    a: "Absolutely. You don't need to solve a problem again to add it. You can add previously solved problems to your library and start building your revision history from your reviews in Laddr.",
  },
  {
    q: "How does the revision system decide when I should review a problem?",
    a: "Laddr uses an SM-2-based spaced-repetition workflow. When you review a problem, you select Again, Hard, Good or Easy depending on how well you recalled its solution. The scheduler uses your feedback to calculate the next review interval. Your revision queue helps you keep track of problems that need attention.",
  },
  {
    q: "What do Again, Hard, Good and Easy mean?",
    a: "Again means you couldn't recall the solution and need to revisit it soon. Hard means you remembered it but struggled. Good means you recalled it successfully, while Easy means you remembered it comfortably. Choose honestly based on your actual recall because your selection influences the next revision schedule.",
  },
  {
    q: "Why is a problem showing as due?",
    a: "A problem becomes due when its scheduled next revision date arrives or passes. You can find these problems in your Revision Queue. Open the problem, revisit its solution and record your recall feedback to update its future schedule.",
  },
  {
    q: "What happens if I miss my scheduled revisions?",
    a: "Missing a revision doesn't mean your progress is lost. The problem remains due or overdue until you review it. You can return to your Revision Queue and work through pending problems. Try to stay consistent rather than attempting to revise everything in one sitting.",
  },
  {
    q: "Why am I seeing the same problem multiple times?",
    a: "That's how spaced repetition is supposed to work. Revisiting a problem helps you practise recalling its solution instead of depending on short-term memory. The time between reviews is adjusted based on your recorded feedback.",
  },
  {
    q: "What does the Intelligence section tell me?",
    a: "The Intelligence section helps you understand your preparation using available problem and revision data. It provides insights into your performance and revision patterns so you can identify areas that may need more attention. These insights become more useful as you build a consistent review history.",
  },
  {
    q: "Can I edit my problem details and notes later?",
    a: "Yes. You can update the editable details and notes of your saved problems. Use this to improve your solution explanations, record important observations or add reminders that will help you during future revisions.",
  },
  {
    q: "What happens when I delete a problem?",
    a: "The problem is removed from your current problem inventory. However, historical revision records may still contribute to historical activity and review analytics. Deleting a problem should not be treated as erasing its entire revision history.",
  },
  {
    q: "Why can't I find a particular problem in the question catalog?",
    a: "The question catalog contains problems for which matching catalog data is available. A problem may not appear if it is not included in the catalog or if its details don't match the available entry. You can still use the problem library to manage supported manually added problems.",
  },
  {
    q: "Will my problems and revision history be available when I sign in again?",
    a: "Your saved problems and recorded revision activity are associated with your Laddr account. Sign in using the same account you originally used. If you sign in with a different Google account, you may see a different workspace.",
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
          Find answers about your problems, revisions, analytics and account.
        </p>
      </div>

      <Accordion
        type="single"
        collapsible
        className="w-full"
      >
        {faqs.map((faq, index) => (
          <AccordionItem
            key={faq.q}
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
