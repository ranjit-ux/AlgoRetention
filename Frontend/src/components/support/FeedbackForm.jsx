
import { useState } from "react";
import { ArrowUpRight, Send } from "lucide-react";

const SUPPORT_EMAIL = "ranjitksingh.079@gmail.com";

const FeedbackForm = () => {
  const [feedback, setFeedback] = useState("");
  const [error, setError] = useState("");

  const handleSubmit = (event) => {
    event.preventDefault();

    const message = feedback.trim();

    if (!message) {
      setError("Please enter your feedback before submitting.");
      return;
    }

    const subject = encodeURIComponent("Laddr Product Feedback");
    const body = encodeURIComponent(message);

    const mailtoUrl =
      `mailto:${SUPPORT_EMAIL}?subject=${subject}&body=${body}`;

    window.location.href = mailtoUrl;
  };

  return (
    <section className="border-t border-white/10 py-12">
      <div className="grid gap-10 lg:grid-cols-[0.8fr_1.2fr]">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#c6f432]">
            Your voice matters
          </p>

          <h2 className="mt-4 text-3xl font-semibold tracking-tight text-white">
            Help us build Laddr better.
          </h2>

          <p className="mt-4 max-w-sm text-sm leading-7 text-white/45">
            Share a bug, suggest a feature, or tell us about
            your experience using Laddr.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <label
            htmlFor="support-feedback"
            className="block text-sm font-medium text-white/75"
          >
            Your feedback
          </label>

          <textarea
            id="support-feedback"
            rows={6}
            value={feedback}
            onChange={(event) => {
              setFeedback(event.target.value);
              setError("");
            }}
            maxLength={5000}
            placeholder="Tell us what you think..."
            className="w-full resize-y border border-white/15 bg-white/[0.03] p-4 text-sm leading-6 text-white outline-none transition placeholder:text-white/25 focus:border-[#c6f432]/60"
          />

          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs text-white/35">
              {feedback.length}/5000 characters
            </span>

            <button
              type="submit"
              className="inline-flex items-center gap-3 bg-[#c6f432] px-5 py-3 text-sm font-semibold text-[#0b0b0c] transition hover:bg-[#d4ff45] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#c6f432]"
            >
              <Send size={15} />
              Continue to email
              <ArrowUpRight size={15} />
            </button>
          </div>

          {error && (
            <p role="alert" className="text-sm text-red-400">
              {error}
            </p>
          )}

          <p className="text-xs leading-5 text-white/30">
            Your email application will open with your feedback
            pre-filled. You can review and send it there.
          </p>
        </form>
      </div>
    </section>
  );
};

export default FeedbackForm;
