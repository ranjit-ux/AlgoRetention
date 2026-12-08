
import { ArrowUpRight, Mail } from "lucide-react";
import { FaGithub, FaLinkedin } from "react-icons/fa";

const cards = [
  {
    title: "Email",
    description: "Send a question, suggestion or bug report.",
    action: "Send an email",
    icon: Mail,
    href: "mailto:ranjitksingh.079@gmail.com",
    external: false,
  },
  {
    title: "GitHub",
    description: "Explore the project or report an issue.",
    action: "Visit GitHub",
    icon: FaGithub,
    href: "https://github.com/ranjit-ux",
    external: true,
  },
  {
    title: "LinkedIn",
    description: "Connect with the person building Laddr.",
    action: "Connect on LinkedIn",
    icon: FaLinkedin,
    href: "https://www.linkedin.com/in/ranjit-kumar-singh/",
    external: true,
  },
];

const ContactCards = () => {
  return (
    <section className="py-8">
      <div className="mb-8">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#c6f432]">
          Get in touch
        </p>

        <h2 className="mt-3 text-2xl font-semibold text-white sm:text-3xl">
          Choose how to reach us.
        </h2>
      </div>

      <div className="grid gap-8 md:grid-cols-3">
        {cards.map((card) => {
          const Icon = card.icon;

          return (
            <a
              key={card.title}
              href={card.href}
              target={card.external ? "_blank" : undefined}
              rel={card.external ? "noopener noreferrer" : undefined}
              className="group border-t border-white/15 py-6 transition-colors hover:border-[#c6f432] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#c6f432]"
            >
              <div className="flex items-center justify-between">
                <Icon
                  size={21}
                  className="text-[#c6f432]"
                />

                <ArrowUpRight
                  size={18}
                  className="text-white/30 transition-all group-hover:-translate-y-1 group-hover:translate-x-1 group-hover:text-[#c6f432]"
                />
              </div>

              <h3 className="mt-7 text-xl font-semibold text-white">
                {card.title}
              </h3>

              <p className="mt-2 min-h-12 text-sm leading-6 text-white/45">
                {card.description}
              </p>

              <p className="mt-5 text-sm font-medium text-[#c6f432]">
                {card.action}
              </p>
            </a>
          );
        })}
      </div>
    </section>
  );
};

export default ContactCards;
