
import { useEffect, useState } from "react";
import { Menu, X, ArrowUpRight } from "lucide-react";

const navItems = [
  { label: "How it works", href: "#how" },
  { label: "Features", href: "#features" },
  { label: "Companies", href: "#companies" },
  { label: "FAQ", href: "#faq" },
];

const Navbar = () => {
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 24);

    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });

    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  useEffect(() => {
    document.body.style.overflow = menuOpen ? "hidden" : "";

    return () => {
      document.body.style.overflow = "";
    };
  }, [menuOpen]);

  const closeMenu = () => setMenuOpen(false);

  return (
    <>
      <header
        className={`fixed inset-x-0 top-0 z-50 transition-all duration-300 ${
          scrolled
            ? "border-b border-white/[0.07] bg-[#0b0b0c]/90 backdrop-blur-xl"
            : "border-b border-transparent bg-[#0b0b0c]/50 backdrop-blur-md"
        }`}
      >
        <div className="mx-auto flex h-[76px] max-w-[1440px] items-center justify-between px-6 md:px-10 lg:px-16">
          {/* Brand */}
          <a
            href="#hero"
            onClick={closeMenu}
            aria-label="Laddr home"
            className="group flex items-center gap-2.5"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#c6f432] text-[#0b0b0c]">
              <span className="text-lg font-black tracking-tighter">L</span>
            </span>

            <span className="text-[21px] font-semibold tracking-[-0.07em] text-white">
              laddr<span className="text-[#c6f432]">.</span>
            </span>
          </a>

          {/* Desktop navigation */}
          <nav
            aria-label="Main navigation"
            className="hidden items-center gap-9 md:flex"
          >
            {navItems.map((item) => (
              <a
                key={item.href}
                href={item.href}
                className="text-[13px] font-medium text-white/50 transition-colors duration-200 hover:text-white"
              >
                {item.label}
              </a>
            ))}
          </nav>

          {/* Desktop CTA */}
          <a
            href="#get-started"
            className="group hidden items-center gap-2 rounded-full bg-[#c6f432] px-5 py-2.5 text-[13px] font-semibold text-[#0b0b0c] transition-all duration-200 hover:bg-[#d4ff4b] hover:shadow-[0_0_28px_rgba(198,244,50,0.16)] md:inline-flex"
          >
            Get started
            <ArrowUpRight
              size={15}
              className="transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
            />
          </a>

          {/* Mobile menu toggle */}
          <button
            type="button"
            onClick={() => setMenuOpen((value) => !value)}
            aria-label={menuOpen ? "Close navigation" : "Open navigation"}
            aria-expanded={menuOpen}
            className="flex h-10 w-10 items-center justify-center rounded-full border border-white/10 text-white transition-colors hover:bg-white/5 md:hidden"
          >
            {menuOpen ? <X size={19} /> : <Menu size={19} />}
          </button>
        </div>
      </header>

      {/* Mobile navigation */}
      <div
        className={`fixed inset-0 z-40 bg-[#0b0b0c] transition-all duration-300 md:hidden ${
          menuOpen
            ? "visible translate-y-0 opacity-100"
            : "invisible -translate-y-3 opacity-0"
        }`}
        aria-hidden={!menuOpen}
      >
        <nav
          aria-label="Mobile navigation"
          className="flex h-full flex-col justify-center px-8 pb-16"
        >
          <p className="mb-8 text-[10px] font-semibold uppercase tracking-[0.25em] text-[#c6f432]/70">
            Explore Laddr
          </p>

          <div className="flex flex-col">
            {navItems.map((item, index) => (
              <a
                key={item.href}
                href={item.href}
                onClick={closeMenu}
                tabIndex={menuOpen ? 0 : -1}
                className="flex items-center justify-between border-b border-white/[0.08] py-5 text-[clamp(1.7rem,7vw,2.5rem)] font-medium tracking-tight text-white transition-colors hover:text-[#c6f432]"
              >
                <span>{item.label}</span>
                <span className="text-sm text-white/25">
                  0{index + 1}
                </span>
              </a>
            ))}
          </div>

          <a
            href="#get-started"
            onClick={closeMenu}
            tabIndex={menuOpen ? 0 : -1}
            className="mt-9 flex items-center justify-center gap-2 rounded-full bg-[#c6f432] px-6 py-4 text-sm font-semibold text-[#0b0b0c]"
          >
            Get started
            <ArrowUpRight size={17} />
          </a>
        </nav>
      </div>
    </>
  );
};

export default Navbar;
