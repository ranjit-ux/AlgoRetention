
import { useState } from "react";
import {
  LayoutDashboard,
  BookOpen,
  RefreshCw,
  ChartNoAxesCombined,
  Building2,
  LifeBuoy,
  LogOut,
  X,
  ArrowUpRight,
  PanelLeftClose,
  PanelLeftOpen
} from "lucide-react";

import { NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";

const primaryNavigation = [
  { label: "Overview", path: "/dashboard", icon: LayoutDashboard },
  { label: "Problem Library", path: "/problems", icon: BookOpen },
  { label: "Revision Queue", path: "/revisions", icon: RefreshCw },
];

const intelligenceNavigation = [
  { label: "Intelligence", path: "/analytics", icon: ChartNoAxesCombined },
  { label: "Companies", path: "/target-companies", icon: Building2 },
];

const Sidebar = ({
  mobileOpen = false,
  onClose = () => {},
  collapsed = false,
  onToggleCollapse = () => {},
}) => {
  const navigate = useNavigate();
  const { logout } = useAuth();

  const [hovered, setHovered] = useState(false);

  // Desktop hover temporarily expands a collapsed sidebar.
  const expanded = !collapsed || hovered;

  const handleLogout = () => {
    logout();
    onClose();
    navigate("/");
  };

  const renderNavigation = (items) =>
    items.map((item) => {
      const Icon = item.icon;

      return (
        <NavLink
          key={item.path}
          to={item.path}
          onClick={onClose}
          title={collapsed && !hovered ? item.label : undefined}
          className={({ isActive }) =>
            [
              "group relative flex h-11 items-center gap-3 rounded-md",
              "px-3 text-[13px] font-medium",
              "transition-colors duration-200",
              isActive
                ? "bg-[#c6f432]/[0.07] text-[#c6f432]"
                : "text-zinc-500 hover:bg-white/[0.035] hover:text-white",
              collapsed && !hovered
                ? "lg:justify-center lg:px-0"
                : "",
            ].join(" ")
          }
        >
          {({ isActive }) => (
            <>
              {isActive && (
                <span className="absolute -left-px top-1/2 h-6 w-[3px] -translate-y-1/2 rounded-r-full bg-[#c6f432]" />
              )}

              <Icon
                size={18}
                strokeWidth={isActive ? 2.2 : 1.7}
                className={`shrink-0 transition-colors duration-200 ${
                  isActive
                    ? "text-[#c6f432]"
                    : "text-zinc-600 group-hover:text-zinc-300"
                }`}
              />

              <span
                className={`min-w-0 overflow-hidden whitespace-nowrap transition-[max-width,opacity] duration-300 ease-out ${
                  expanded
                    ? "max-w-[190px] opacity-100 delay-100"
                    : "max-w-0 opacity-0 delay-0"
                }`}
              >
                {item.label}
              </span>

              {isActive && expanded && (
                <span className="ml-auto h-1.5 w-1.5 shrink-0 rounded-full bg-[#c6f432]" />
              )}
            </>
          )}
        </NavLink>
      );
    });

  const sectionHeading = (label) => (
    <div
      className={`mb-4 overflow-hidden pl-3 text-[10px] font-semibold tracking-[0.16em] text-zinc-600 transition-[max-height,opacity] duration-300 ease-out ${
        expanded
          ? "max-h-8 opacity-100"
          : "max-h-0 opacity-0"
      }`}
    >
      {label}
    </div>
  );

  return (
    <div
      className={`fixed inset-y-0 left-0 z-50 h-dvh w-[272px] shrink-0 transition-[width,transform] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] lg:sticky lg:top-0 lg:h-screen lg:translate-x-0 ${
        collapsed ? "lg:w-[76px]" : "lg:w-[272px]"
      } ${
        mobileOpen ? "translate-x-0" : "-translate-x-full"
      }`}
      // style={{ width: undefined }}
    >
      <aside
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
        style={{
          width: expanded ? "272px" : "76px",
        }}
        className={`absolute inset-y-0 left-0 flex h-full flex-col overflow-hidden border-r border-white/[0.07] bg-[#0b0b0c] shadow-[12px_0_40px_rgba(0,0,0,0.35)] transition-[width] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          mobileOpen ? "w-[272px]" : ""
        }`}
      >

      {/* Brand and dynamic sidebar control */}
      <div
        className={`flex h-[84px] shrink-0 items-center border-b border-white/[0.07] px-5 ${
          expanded ? "justify-between" : "justify-center"
        }`}
      >
        <NavLink
          to="/dashboard"
          onClick={onClose}
          aria-label="Laddr home"
          className="flex min-w-0 items-center gap-3"
        >
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[11px] bg-[#c6f432] text-[#0b0b0c]">
            <span className="text-[22px] font-black leading-none">L</span>
          </div>

          <div
            className={`min-w-0 overflow-hidden whitespace-nowrap transition-[max-width,opacity] duration-300 ease-out ${
              expanded
                ? "max-w-[190px] opacity-100 delay-100"
                : "max-w-0 opacity-0"
            }`}
          >
            <div className="text-[21px] font-bold tracking-[-0.07em] text-white">
              laddr<span className="text-[#c6f432]">.</span>
            </div>
            <div className="-mt-0.5 text-[9px] font-medium tracking-[0.19em] text-zinc-600">
              THINK. RETAIN. PERFORM.
            </div>
          </div>
        </NavLink>

        {/* Dynamic collapse / expand control */}
        <button
          type="button"
          onClick={onToggleCollapse}
          aria-label={collapsed ? "Keep sidebar expanded" : "Collapse sidebar"}
          title={collapsed ? "Keep sidebar expanded" : "Collapse sidebar"}
          className={`shrink-0 rounded-lg p-2 text-zinc-500 transition-all duration-200 hover:bg-white/[0.06] hover:text-[#c6f432] ${
            expanded
              ? "visible translate-x-0 opacity-100"
              : "invisible pointer-events-none translate-x-2 opacity-0"
          }`}
        >
          {collapsed ? (
            <PanelLeftOpen size={17} />
          ) : (
            <PanelLeftClose size={17} />
          )}
        </button>

        {/* Mobile close */}
        <button
          type="button"
          onClick={onClose}
          aria-label="Close menu"
          className="rounded-lg p-2 text-zinc-500 transition hover:bg-white/[0.06] hover:text-white lg:hidden"
        >
          {/* <X size={18} /> */}
        </button>
      </div>


        {/* Navigation */}
        <nav className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden px-4 py-8">
          {sectionHeading("WORKSPACE")}

          <div className="space-y-1">
            {renderNavigation(primaryNavigation)}
          </div>

          {expanded ? (
            sectionHeading("PERFORMANCE")
          ) : (
            <div className="my-5 mx-2 border-t border-white/[0.07]" />
          )}

          <div className="space-y-1">
            {renderNavigation(intelligenceNavigation)}
          </div>

          {expanded ? (
            sectionHeading("MORE")
          ) : (
            <div className="my-5 mx-2 border-t border-white/[0.07]" />
          )}

          <NavLink
            to="/support"
            onClick={onClose}
            title={collapsed && !hovered ? "Help & Support" : undefined}
            className={({ isActive }) =>
              [
                "group relative flex h-11 items-center gap-3 rounded-md px-3",
                "text-[13px] font-medium transition-colors duration-200",
                isActive
                  ? "bg-[#c6f432]/[0.07] text-[#c6f432]"
                  : "text-zinc-500 hover:bg-white/[0.035] hover:text-white",
                collapsed && !hovered
                  ? "lg:justify-center lg:px-0"
                  : "",
              ].join(" ")
            }
          >
            <LifeBuoy size={18} className="shrink-0" />

            <span
              className={`min-w-0 overflow-hidden whitespace-nowrap transition-[max-width,opacity] duration-300 ease-out ${
                expanded
                  ? "max-w-[190px] opacity-100 delay-100"
                  : "max-w-0 opacity-0 delay-0"
              }`}
            >
              Help & Support
            </span>

            {expanded && (
              <ArrowUpRight
                size={13}
                className="ml-auto shrink-0 text-zinc-700 transition-colors group-hover:text-zinc-400"
              />
            )}
          </NavLink>
        </nav>

        {/* Bottom section */}
        <div className="shrink-0 border-t border-white/[0.07] px-4 py-5">
          <div
            className={`mb-5 flex items-center gap-3 overflow-hidden px-3 transition-[max-height,opacity] duration-300 ${
              expanded
                ? "max-h-8 opacity-100 delay-100"
                : "max-h-0 opacity-0 delay-0"
            }`}
          >
            <span className="relative flex h-2 w-2 shrink-0">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#c6f432] opacity-30" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-[#c6f432]" />
            </span>

            <span className="whitespace-nowrap text-[10px] font-medium tracking-[0.12em] text-zinc-500">
              YOUR WORKSPACE
            </span>
          </div>

          <button
            type="button"
            onClick={handleLogout}
            title={collapsed && !hovered ? "Sign out" : undefined}
            className={`flex h-10 w-full items-center gap-3 rounded-md px-3 text-[12px] font-medium text-zinc-500 transition-colors duration-200 hover:bg-red-400/[0.06] hover:text-red-400 ${
              collapsed && !hovered
                ? "lg:justify-center lg:px-0"
                : ""
            }`}
          >
            <LogOut size={17} className="shrink-0" />

            <span
              className={`min-w-0 overflow-hidden whitespace-nowrap transition-[max-width,opacity] duration-300 ${
                expanded
                  ? "max-w-[190px] opacity-100 delay-100"
                  : "max-w-0 opacity-0 delay-0"
              }`}
            >
              Sign out
            </span>
          </button>

          <div
            className={`mt-4 overflow-hidden px-3 text-[10px] text-zinc-700 transition-[max-height,opacity] duration-300 ${
              expanded
                ? "max-h-6 opacity-100 delay-100"
                : "max-h-0 opacity-0 delay-0"
            }`}
          >
            Laddr · Version 2.0
          </div>
        </div>
      </aside>
    </div>
  );
};

export default Sidebar;
