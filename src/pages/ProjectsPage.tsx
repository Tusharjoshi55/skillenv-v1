import { useMemo, useState } from 'react';
import { CatalogFilters, type CatalogFilterState } from '../components/CatalogFilters';
import { CheckoutModal } from '../components/CheckoutModal';
import { ProjectCard } from '../components/ProjectCard';
import { useSkillenv } from '../context/SkillenvContext';
import { useRouter } from '../lib/router';
import type { Project } from '../types/skillenv';

export function ProjectsPage() {
  const { navigate } = useRouter();
  const { publishedProjects } = useSkillenv();
  const [checkoutProject, setCheckoutProject] = useState<Project | null>(null);
  const [filters, setFilters] = useState<CatalogFilterState>({
    domain: 'All',
    difficulty: 'All',
    tech: 'All',
    query: '',
  });

  const filtered = useMemo(() => {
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

  return (
    <div className="mx-auto max-w-6xl px-6 py-12">
      <div className="mb-8 max-w-2xl">
        <p className="text-xs font-medium text-[#A3E635]">Project Catalog</p>
        <h1 className="mt-2 font-display text-3xl font-bold tracking-tight text-[#FAFAFA] sm:text-4xl">
          Hands-on internship tracks built like real engineering tickets
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-[#A1A1AA]">
          Read Module 1 of any project free. Unlock the full curriculum, milestone evaluations, and verifiable Completion Note for a flat ₹99 fee.
        </p>
      </div>

      <CatalogFilters
        filters={filters}
        onChange={setFilters}
        resultCount={filtered.length}
        totalCount={publishedProjects.length}
        idPrefix="projects-page"
      />

      {filtered.length > 0 ? (
        <div className="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((project, idx) => (
            <ProjectCard
              key={project.slug}
              project={project}
              index={idx}
              onQuickUnlock={(p) => setCheckoutProject(p)}
            />
          ))}
        </div>
      ) : (
        <div className="mt-10 rounded-xl border border-[#27272A] bg-[#111113] p-14 text-center">
          <p className="font-display text-lg font-semibold text-[#FAFAFA]">
            No matching projects found
          </p>
          <p className="mt-1.5 text-sm text-[#A1A1AA]">
            Clear your search query or choose another domain to browse all 6 tracks.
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
