import { motion } from 'framer-motion';
import { Menu, X } from 'lucide-react';
import { useState } from 'react';
import { Link, useRouter } from '../lib/router';

export function Navbar() {
  const { route } = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);

  const navLinks = [
    { label: 'Projects', to: '/projects', active: route.name === 'projects' || route.name === 'project-detail' },
    { label: 'Dashboard', to: '/dashboard', active: route.name === 'dashboard' },
    { label: 'Admin', to: '/admin', active: route.name === 'admin' },
    { label: 'Verify', to: '/verify', active: route.name === 'verify' || route.name === 'certificate' },
  ];

  return (
    <header className="no-print sticky top-0 z-40 border-b border-white/[0.07] bg-[#09090B]/82 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-8 px-6">
        {/* Zone 1: Refined brand lockup with geometric electric-lime mark */}
        <Link
          to="/"
          className="group inline-flex items-center gap-2.5 font-display text-[17px] font-bold tracking-tight text-[#FAFAFA] whitespace-nowrap shrink-0 transition-opacity hover:opacity-95"
        >
          <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-[#A3E635] text-[#09090B] shadow-[0_0_20px_-6px_rgba(163,230,53,0.65)] transition-transform duration-200 group-hover:scale-105">
            <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <polyline points="8 7 3 12 8 17" />
              <polyline points="16 7 21 12 16 17" />
              <line x1="13.5" y1="6" x2="10.5" y2="18" />
            </svg>
          </span>
          <span className="tracking-[-0.02em]">Skillenv</span>
        </Link>

        {/* Zone 2: 4 concise single-line navigation links with animated active underline */}
        <nav aria-label="Primary" className="hidden md:flex items-center gap-7 text-sm font-medium">
          {navLinks.map((item) => (
            <Link
              key={item.label}
              to={item.to}
              className={`relative py-1 whitespace-nowrap shrink-0 transition-colors duration-150 ${
                item.active
                  ? 'text-[#FAFAFA]'
                  : 'text-[#A1A1AA] hover:text-[#FAFAFA]'
              }`}
            >
              {item.label}
              {item.active && (
                <motion.span
                  layoutId="navbar-active-underline"
                  transition={{ type: 'spring', stiffness: 460, damping: 36 }}
                  className="absolute -bottom-[19px] left-0 right-0 h-[2px] rounded-full bg-[#A3E635]"
                />
              )}
            </Link>
          ))}
        </nav>

        {/* Zone 3: 1 primary action */}
        <div className="flex items-center gap-3 shrink-0">
          <Link
            to="/projects"
            className="hidden sm:inline-flex items-center justify-center rounded-md bg-[#A3E635] px-4 py-2 text-xs font-semibold text-[#09090B] shadow-[0_0_24px_-10px_rgba(163,230,53,0.7)] transition-all duration-150 hover:bg-[#BEF264] hover:shadow-[0_0_28px_-8px_rgba(163,230,53,0.85)] whitespace-nowrap shrink-0"
          >
            Explore Projects
          </Link>
          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-[#27272A] text-[#FAFAFA] md:hidden"
          >
            {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="border-t border-[#27272A] bg-[#09090B] px-6 py-4 md:hidden">
          <nav className="flex flex-col gap-3 text-sm font-medium">
            {navLinks.map((item) => (
              <Link
                key={item.label}
                to={item.to}
                onClick={() => setMobileOpen(false)}
                className={`py-2 ${item.active ? 'text-[#A3E635]' : 'text-[#A1A1AA] hover:text-[#FAFAFA]'}`}
              >
                {item.label}
              </Link>
            ))}
            <Link
              to="/projects"
              onClick={() => setMobileOpen(false)}
              className="mt-2 inline-flex items-center justify-center rounded-md bg-[#A3E635] px-4 py-2.5 text-sm font-semibold text-[#09090B]"
            >
              Explore Projects
            </Link>
          </nav>
        </div>
      )}
    </header>
  );
}
