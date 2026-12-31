import { motion } from 'framer-motion';
import { ArrowRight, Award, BookOpen, GitBranch, ShieldCheck, Unlock } from 'lucide-react';
import { useMemo, useState } from 'react';
import { CatalogFilters, type CatalogFilterState } from '../components/CatalogFilters';
import { CheckoutModal } from '../components/CheckoutModal';
import { ProjectCard } from '../components/ProjectCard';
import { useSkillenv } from '../context/SkillenvContext';
import { HERO_IMAGE, SAMPLE_CERTIFICATE_ID } from '../data/projects';
import { Link, useRouter } from '../lib/router';
import type { Project } from '../types/skillenv';

const STEPS = [
  {
    step: '01',
    title: 'Learn the Concepts',
    desc: 'Study Module 1 free—architecture diagrams, schema designs, and setup guides.',
    icon: BookOpen,
  },
  {
    step: '02',
    title: 'Pay ₹99 to Unlock',
    desc: 'Unlock the full curriculum, milestone checklist, and certificate eligibility once.',
    icon: Unlock,
  },
  {
    step: '03',
    title: 'Build Real Projects',
    desc: 'Implement production backend, full-stack, frontend, or Data/AI deliverables locally.',
    icon: ShieldCheck,
  },
  {
    step: '04',
    title: 'Push to GitHub',
    desc: 'Submit your public repository URL for instant automated verification checks.',
    icon: GitBranch,
  },
  {
    step: '05',
    title: 'Get Certified',
    desc: 'Download a print-ready Completion Note with a unique verifiable ID and LinkedIn link.',
    icon: Award,
  },
];

export function LandingPage() {
  const { navigate } = useRouter();
  const { publishedProjects } = useSkillenv();
  const [heroImgError, setHeroImgError] = useState(false);
  const [checkoutProject, setCheckoutProject] = useState<Project | null>(null);
  const [filters, setFilters] = useState<CatalogFilterState>({
    domain: 'All',
    difficulty: 'All',
    tech: 'All',
    query: '',
  });

  const filteredProjects = useMemo(() => {
    const q = filters.query.trim().toLowerCase();
    return publishedProjects.filter((p) => {
      if (filters.domain !== 'All' && p.domain !== filters.domain) return false;
      if (filters.difficulty !== 'All' && p.difficulty !== filters.difficulty) return false;
      if (filters.tech !== 'All' && !p.techStack.includes(filters.tech)) return false;
      if (q) {
        const hay = `${p.title} ${p.summary} ${p.domain} ${p.techStack.join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [filters, publishedProjects]);

  const totalLessons = useMemo(
    () => publishedProjects.reduce((sum, p) => sum + p.modules.reduce((ms, m) => ms + m.lessons.length, 0), 0),
    [publishedProjects]
  );
  const totalEnrolled = useMemo(
    () => publishedProjects.reduce((sum, p) => sum + p.enrolledCount, 0),
    [publishedProjects]
  );

  return (
    <div className="bg-[#09090B]">
      {/* Hero Section */}
      <section className="carbon-grid relative overflow-hidden border-b border-[#27272A]/80">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 right-0 h-[420px] w-[520px] rounded-full bg-[#A3E635]/[0.06] blur-[110px]"
        />
        <div className="relative mx-auto max-w-6xl px-6 py-16 lg:py-20">
          <div className="grid items-stretch gap-10 lg:grid-cols-12">
            {/* Left Copy Column */}
            <motion.div
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
              className="flex flex-col justify-center lg:col-span-7"
            >
              <p className="text-xs font-medium text-[#A3E635]">
                Hands-on software internship projects · Built for GitHub proof
              </p>

              <h1 className="mt-4 font-display text-4xl font-bold leading-[1.08] tracking-tight text-[#FAFAFA] sm:text-5xl lg:text-[3.5rem]">
                Master real engineering systems, ship to GitHub, get verified.
              </h1>

              <p className="mt-5 max-w-xl text-base leading-relaxed text-[#A1A1AA]">
                Study structured architecture guides before writing code. Preview Module 1 free, unlock complete internship projects for{' '}
                <span className="font-mono font-medium text-[#FAFAFA]">₹99</span>, verify your repository, and earn an official Skillenv Completion Note.
              </p>

              {/* Inline flow summary */}
              <p className="mt-6 font-mono text-xs leading-relaxed text-[#71717A]">
                Learn <span className="text-[#A3E635]">→</span> Pay ₹99{' '}
                <span className="text-[#A3E635]">→</span> Build Real Projects{' '}
                <span className="text-[#A3E635]">→</span> Push to GitHub{' '}
                <span className="text-[#A3E635]">→</span> Get Certified
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3">
                <Link
                  to="/projects"
                  className="inline-flex items-center gap-2 rounded-md bg-[#A3E635] px-5 py-3 text-sm font-semibold text-[#09090B] transition-colors hover:bg-[#BEF264] whitespace-nowrap"
                >
                  <span>Browse 6 Projects</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  to={`/certificate/${SAMPLE_CERTIFICATE_ID}`}
                  className="inline-flex items-center gap-2 rounded-md border border-[#27272A] bg-[#111113] px-5 py-3 text-sm font-medium text-[#FAFAFA] transition-colors hover:border-[#3F3F46] hover:bg-[#18181B] whitespace-nowrap"
                >
                  <span>View Sample Certificate</span>
                </Link>
              </div>
            </motion.div>

            {/* Right Visual Column */}
            <motion.div
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.55, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
              className="lg:col-span-5"
            >
              <div className="relative h-full min-h-[280px] overflow-hidden rounded-2xl border border-[#27272A] bg-[#111113]">
                {!heroImgError ? (
                  <img
                    src={HERO_IMAGE}
                    alt="Isometric matte carbon architectural modules highlighted with precision electric lime rim lighting"
                    fetchPriority="high"
                    decoding="async"
                    referrerPolicy="no-referrer"
                    onError={() => setHeroImgError(true)}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full min-h-[280px] flex-col justify-between bg-gradient-to-br from-[#18181B] via-[#111113] to-[#09090B] p-8">
                    <span className="font-mono text-xs text-[#A3E635]">Skillenv Architecture Lab</span>
                    <p className="font-display text-2xl font-bold text-[#FAFAFA]">
                      Study. Build. Verify.
                    </p>
                  </div>
                )}
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#09090B]/70 via-transparent to-transparent" />
              </div>
            </motion.div>
          </div>

          {/* Full-width quiet metrics strip below split */}
          <div className="mt-12 grid grid-cols-2 gap-6 border-t border-[#27272A] pt-8 sm:grid-cols-4 tabular-nums">
            <div>
              <p className="font-mono text-2xl font-semibold text-[#FAFAFA]">{publishedProjects.length}</p>
              <p className="mt-1 text-xs text-[#71717A]">Curated internship tracks</p>
            </div>
            <div>
              <p className="font-mono text-2xl font-semibold text-[#A3E635]">₹99</p>
              <p className="mt-1 text-xs text-[#71717A]">Flat one-time project unlock</p>
            </div>
            <div>
              <p className="font-mono text-2xl font-semibold text-[#FAFAFA]">{totalLessons}</p>
              <p className="mt-1 text-xs text-[#71717A]">Structured engineering lessons</p>
            </div>
            <div>
              <p className="font-mono text-2xl font-semibold text-[#FAFAFA]">
                {totalEnrolled.toLocaleString('en-IN')}
              </p>
              <p className="mt-1 text-xs text-[#71717A]">Active project enrollments</p>
            </div>
          </div>
        </div>
      </section>

      {/* 5-Step Workflow Section */}
      <section id="how-it-works" className="border-b border-[#27272A]/80 py-16">
        <div className="mx-auto max-w-6xl px-6">
          <div className="max-w-2xl">
            <h2 className="font-display text-2xl font-bold tracking-tight text-[#FAFAFA] sm:text-3xl">
              How Skillenv turns study into verifiable work
            </h2>
            <p className="mt-2 text-sm text-[#A1A1AA]">
              Every project follows a clear progression designed so you understand architecture before committing a single line of code.
            </p>
          </div>

          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {STEPS.map((item, idx) => {
              const Icon = item.icon;
              return (
                <motion.div
                  key={item.step}
                  initial={{ opacity: 0, y: 14 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.25 }}
                  transition={{ duration: 0.35, delay: idx * 0.06, ease: [0.16, 1, 0.3, 1] }}
                  className="flex flex-col rounded-xl border border-[#27272A] bg-[#111113] p-5"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs font-medium text-[#A3E635] tabular-nums">
                      {item.step}
                    </span>
                    <Icon className="h-4 w-4 text-[#71717A]" />
                  </div>
                  <h3 className="mt-4 font-display text-sm font-semibold text-[#FAFAFA]">
                    {item.title}
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#A1A1AA]">
                    {item.desc}
                  </p>
                </motion.div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Explore Catalog Section */}
      <section className="py-16">
        <div className="mx-auto max-w-6xl px-6">
          <div className="mb-8 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h2 className="font-display text-2xl font-bold tracking-tight text-[#FAFAFA] sm:text-3xl">
                Explore internship projects
              </h2>
              <p className="mt-2 text-sm text-[#A1A1AA]">
                Filter by domain, stack, or difficulty. Open any track to read Module 1 free.
              </p>
            </div>
            <Link
              to="/projects"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#A3E635] hover:underline whitespace-nowrap"
            >
              <span>Open full catalog</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <CatalogFilters
            filters={filters}
            onChange={setFilters}
            resultCount={filteredProjects.length}
            totalCount={publishedProjects.length}
            idPrefix="landing"
          />

          {filteredProjects.length > 0 ? (
            <div className="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {filteredProjects.map((project, idx) => (
                <ProjectCard
                  key={project.slug}
                  project={project}
                  index={idx}
                  onQuickUnlock={(p) => setCheckoutProject(p)}
                />
              ))}
            </div>
          ) : (
            <div className="mt-10 rounded-xl border border-[#27272A] bg-[#111113] p-12 text-center">
              <p className="font-display text-base font-semibold text-[#FAFAFA]">
                No projects match your current filters
              </p>
              <p className="mt-1 text-sm text-[#A1A1AA]">
                Try broadening your domain, difficulty, or tech stack selection.
              </p>
              <button
                type="button"
                onClick={() => setFilters({ domain: 'All', difficulty: 'All', tech: 'All', query: '' })}
                className="mt-5 rounded-md bg-[#A3E635] px-4 py-2 text-xs font-semibold text-[#09090B] hover:bg-[#BEF264]"
              >
                Reset filters
              </button>
            </div>
          )}
        </div>
      </section>

      {/* Completion Note Showcase CTA */}
      <section className="border-t border-[#27272A]/80 py-16">
        <div className="mx-auto max-w-6xl px-6">
          <div className="flex flex-col justify-between gap-8 rounded-2xl border border-[#27272A] bg-[#111113] p-8 lg:flex-row lg:items-center lg:p-10">
            <div className="max-w-2xl">
              <p className="font-mono text-xs text-[#A3E635]">
                Sample Verification ID · {SAMPLE_CERTIFICATE_ID}
              </p>
              <h2 className="mt-2 font-display text-2xl font-bold tracking-tight text-[#FAFAFA] sm:text-3xl">
                Official Skillenv Internship Completion Notes
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-[#A1A1AA]">
                Every verified submission generates a print-ready credential linking directly to your GitHub repository, verified tech stack, commit check summary, and unique lookup ID for recruiters and LinkedIn.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <Link
                to={`/certificate/${SAMPLE_CERTIFICATE_ID}`}
                className="inline-flex items-center gap-2 rounded-md bg-[#A3E635] px-5 py-3 text-sm font-semibold text-[#09090B] transition-colors hover:bg-[#BEF264] whitespace-nowrap"
              >
                <span>Inspect Sample Note</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/dashboard"
                className="inline-flex items-center gap-2 rounded-md border border-[#27272A] bg-[#09090B] px-5 py-3 text-sm font-medium text-[#FAFAFA] transition-colors hover:border-[#3F3F46] whitespace-nowrap"
              >
                <span>Open Dashboard</span>
              </Link>
            </div>
          </div>
        </div>
      </section>

      <CheckoutModal
        project={checkoutProject}
        open={checkoutProject !== null}
        onClose={() => setCheckoutProject(null)}
        onUnlocked={(project) => {
          setCheckoutProject(null);
          navigate(`/workspace/${project.slug}`);
        }}
      />
    </div>
  );
}
