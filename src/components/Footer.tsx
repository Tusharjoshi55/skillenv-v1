import { SAMPLE_CERTIFICATE_ID } from '../data/projects';
import { Link } from '../lib/router';

export function Footer() {
  return (
    <footer className="no-print border-t border-[#27272A] bg-[#09090B]">
      <div className="mx-auto flex max-w-6xl flex-col gap-6 px-6 py-10 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <Link to="/" className="font-display text-base font-bold tracking-tight text-[#FAFAFA]">
            Skillenv
          </Link>
          <p className="mt-1.5 text-xs text-[#71717A]">
            Structured architecture study, ₹99 real-world projects, and verifiable GitHub completion notes.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-6 text-xs text-[#A1A1AA]">
          <Link to="/projects" className="hover:text-[#FAFAFA] transition-colors whitespace-nowrap">
            Projects
          </Link>
          <Link to="/dashboard" className="hover:text-[#FAFAFA] transition-colors whitespace-nowrap">
            Student Dashboard
          </Link>
          <Link to="/admin" className="hover:text-[#FAFAFA] transition-colors whitespace-nowrap">
            Admin Console
          </Link>
          <Link
            to={`/certificate/${SAMPLE_CERTIFICATE_ID}`}
            className="hover:text-[#FAFAFA] transition-colors whitespace-nowrap"
          >
            Sample Certificate
          </Link>
          <Link to="/verify" className="hover:text-[#FAFAFA] transition-colors whitespace-nowrap">
            Verify ID
          </Link>
          <span className="text-[#71717A]">© 2026 Skillenv</span>
        </div>
      </div>
    </footer>
  );
}
