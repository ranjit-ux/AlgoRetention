
import { useState } from "react";
import Sidebar from "./Sidebar";
import Navbar from "./Navbar";

const DashboardLayout = ({ children }) => {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  const closeMobileNav = () => setMobileOpen(false);

  return (
    <div className="min-h-screen bg-[#0b0b0c] text-white lg:flex">
      <Sidebar
        mobileOpen={mobileOpen}
        onClose={closeMobileNav}
        collapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed((value) => !value)}
      />

      {mobileOpen && (
        <button
          type="button"
          aria-label="Close navigation"
          onClick={closeMobileNav}
          className="fixed inset-0 z-40 bg-black/70 backdrop-blur-sm lg:hidden"
        />
      )}

      <div className="flex min-h-screen min-w-0 flex-1 flex-col">
        <Navbar onMenuClick={() => setMobileOpen(true)} />

        <main
          id="main-content"
          className="w-full flex-1 px-5 pb-12 pt-7 sm:px-8 lg:px-10 lg:pt-9 xl:px-12"
        >
          <div className="mx-auto w-full max-w-[1600px]">
            {children}
          </div>
        </main>

        <footer className="mx-5 flex items-center justify-between border-t border-white/[0.07] py-4 text-[10px] tracking-[0.12em] text-zinc-600 sm:mx-8 lg:mx-10 xl:mx-12">
          <span>LADDR / INTERVIEW INTELLIGENCE</span>
          <span className="hidden sm:block">BUILT FOR CONSISTENCY</span>
        </footer>
      </div>
    </div>
  );
};

export default DashboardLayout;
