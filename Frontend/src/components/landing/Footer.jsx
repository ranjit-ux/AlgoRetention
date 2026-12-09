import {
  ArrowUpRight,
  Code2,
  BriefcaseBusiness,
  Mail,
} from "lucide-react";

const Footer = () => {
  const productLinks = [
    ["How it works", "#how"],
    ["Features", "#features"],
    ["Comparison", "#comparison"],
    ["FAQ", "#faq"],
  ];

  const appLinks = [
    ["Overview", "/dashboard"],
    ["Problems", "/problems"],
    ["Revisions", "/revisions"],
    ["Intelligence", "/analytics"],
    ["Companies", "/target-companies"],
  ];

  return (
    <footer className="border-t border-white/[0.08] bg-[#0b0b0c] px-5 pb-8 pt-16 text-white md:px-10 lg:px-16">
      <div className="mx-auto max-w-[1440px]">
        <div className="grid gap-14 border-b border-white/[0.08] pb-14 md:grid-cols-[1.3fr_1fr_1fr_1fr]">
          {/* Brand */}
          <div>
            <a
              href="#hero"
              className="inline-flex items-center gap-2.5"
              aria-label="Laddr home"
            >
              <span className="flex h-8 w-8 items-center justify-center bg-[#c6f432] text-lg font-black text-[#0b0b0c]">
                L
              </span>
              <span className="text-[22px] font-semibold tracking-[-0.07em]">
                laddr<span className="text-[#c6f432]">.</span>
              </span>
            </a>

            <p className="mt-5 max-w-[270px] text-[12px] leading-[1.9] text-white/35">
              A better system for organising coding problems, revisiting
              solutions and building interview readiness.
            </p>

            <div className="mt-7 flex items-center gap-3">
              {[
                // {
                //   label: "GitHub",
                //   href: "https://github.com/ranjit-ux",
                //   Icon: Code2,
                // },
                // {
                //   label: "LinkedIn",
                //   href: "https://www.linkedin.com/in/ranjit-kumar-singh/",
                //   Icon: BriefcaseBusiness,
                // },
                {
                  label: "Email",
                  href: "mailto:getladdr@gmail.com",
                  Icon: Mail,
                },
              ].map(({ label, href, Icon }) => (
                <a
                  key={label}
                  href={href}
                  aria-label={label}
                  target={label === "Email" ? undefined : "_blank"}
                  rel={label === "Email" ? undefined : "noreferrer"}
                  className="flex h-9 w-9 items-center justify-center border border-white/10 text-white/40 transition-all hover:border-[#c6f432]/40 hover:text-[#c6f432]"
                >
                  <Icon size={15} />
                </a>
              ))}
            </div>
          </div>

          {/* Product links */}
          <div>
            <h3 className="mb-5 text-[10px] font-semibold uppercase tracking-[0.17em] text-white/30">
              Product
            </h3>
            <div className="space-y-4">
              {productLinks.map(([label, href]) => (
                <a
                  key={label}
                  href={href}
                  className="block w-fit text-[12px] text-white/55 transition-colors hover:text-[#c6f432]"
                >
                  {label}
                </a>
              ))}
            </div>
          </div>

          {/* App links */}
          <div>
            <h3 className="mb-5 text-[10px] font-semibold uppercase tracking-[0.17em] text-white/30">
              Workspace
            </h3>
            <div className="space-y-4">
              {appLinks.map(([label, href]) => (
                <a
                  key={label}
                  href={href}
                  className="flex w-fit items-center gap-1 text-[12px] text-white/55 transition-colors hover:text-[#c6f432]"
                >
                  {label}
                  <ArrowUpRight size={10} className="opacity-0 transition-opacity hover:opacity-100" />
                </a>
              ))}
            </div>
          </div>

          {/* Contact */}
          <div>
            <h3 className="mb-5 text-[10px] font-semibold uppercase tracking-[0.17em] text-white/30">
              Get in touch
            </h3>
            <p className="max-w-[220px] text-[12px] leading-[1.9] text-white/40">
              Questions, feedback or ideas? We'd love to hear from you.
            </p>
            <a
              href="mailto:getladdr@gmail.com"
              className="mt-4 inline-flex items-center gap-2 text-[12px] text-[#c6f432]"
            >
              Send an email
              <ArrowUpRight size={13} />
            </a>
          </div>
        </div>

        <div className="flex flex-col gap-3 pt-7 text-[10px] text-white/25 sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} Laddr. All rights reserved.</p>
          <p>Built around the way developers learn.</p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
