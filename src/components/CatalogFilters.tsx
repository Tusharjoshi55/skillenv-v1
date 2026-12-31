import { motion } from 'framer-motion';
import { RotateCcw, Search } from 'lucide-react';
import { useMemo } from 'react';
import { useSkillenv } from '../context/SkillenvContext';
import { ALL_DIFFICULTIES, ALL_DOMAINS } from '../data/projects';
import type { DifficultyLevel, ProjectDomain } from '../types/skillenv';

export interface CatalogFilterState {
  domain: 'All' | ProjectDomain;
  difficulty: 'All' | DifficultyLevel;
  tech: string;
  query: string;
}

interface CatalogFiltersProps {
  filters: CatalogFilterState;
  onChange: (next: CatalogFilterState) => void;
  resultCount: number;
  totalCount: number;
  idPrefix?: string;
}

export function CatalogFilters({
  filters,
  onChange,
  resultCount,
  totalCount,
  idPrefix = 'catalog',
}: CatalogFiltersProps) {
  const { publishedProjects } = useSkillenv();
  const techOptions = useMemo(
    () => Array.from(new Set(publishedProjects.flatMap((p) => p.techStack))).sort(),
    [publishedProjects]
  );

  const hasActiveFilters =
    filters.domain !== 'All' ||
    filters.difficulty !== 'All' ||
    filters.tech !== 'All' ||
    filters.query.trim().length > 0;

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        {/* Interactive Domain Segmented Control */}
        <div
          role="tablist"
          aria-label="Filter projects by domain"
          className="flex flex-wrap items-center gap-1 rounded-lg border border-[#27272A] bg-[#111113] p-1"
        >
          {ALL_DOMAINS.map((domain) => {
            const active = filters.domain === domain;
            return (
              <button
                key={domain}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => onChange({ ...filters, domain })}
                className={`relative rounded-md px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  active ? 'text-[#09090B]' : 'text-[#A1A1AA] hover:text-[#FAFAFA]'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId={`${idPrefix}-domain-indicator`}
                    transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                    className="absolute inset-0 rounded-md bg-[#A3E635]"
                  />
                )}
                <span className="relative z-10">{domain}</span>
              </button>
            );
          })}
        </div>

        {/* Search + selects */}
        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
          <div className="relative min-w-[220px]">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#71717A]" />
            <input
              type="text"
              value={filters.query}
              onChange={(e) => onChange({ ...filters, query: e.target.value })}
              placeholder="Search projects or skills…"
              aria-label="Search projects"
              className="w-full rounded-md border border-[#27272A] bg-[#111113] py-2 pl-9 pr-3 text-xs text-[#FAFAFA] placeholder-[#71717A] outline-none transition-colors focus:border-[#A3E635]"
            />
          </div>

          <select
            value={filters.difficulty}
            onChange={(e) =>
              onChange({ ...filters, difficulty: e.target.value as 'All' | DifficultyLevel })
            }
            aria-label="Filter by difficulty"
            className="rounded-md border border-[#27272A] bg-[#111113] px-3 py-2 text-xs text-[#FAFAFA] outline-none transition-colors focus:border-[#A3E635]"
          >
            {ALL_DIFFICULTIES.map((level) => (
              <option key={level} value={level}>
                {level === 'All' ? 'All difficulties' : level}
              </option>
            ))}
          </select>

          <select
            value={filters.tech}
            onChange={(e) => onChange({ ...filters, tech: e.target.value })}
            aria-label="Filter by tech stack"
            className="rounded-md border border-[#27272A] bg-[#111113] px-3 py-2 text-xs text-[#FAFAFA] outline-none transition-colors focus:border-[#A3E635]"
          >
            <option value="All">All tech stacks</option>
            {techOptions.map((tech) => (
              <option key={tech} value={tech}>
                {tech}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="flex items-center justify-between text-xs text-[#71717A] tabular-nums">
        <span>
          Showing <span className="font-mono text-[#FAFAFA]">{resultCount}</span> of{' '}
          <span className="font-mono text-[#FAFAFA]">{totalCount}</span> curated internship projects
        </span>
        {hasActiveFilters && (
          <button
            type="button"
            onClick={() =>
              onChange({ domain: 'All', difficulty: 'All', tech: 'All', query: '' })
            }
            className="inline-flex items-center gap-1.5 font-medium text-[#A3E635] hover:underline"
          >
            <RotateCcw className="h-3 w-3" />
            <span>Reset filters</span>
          </button>
        )}
      </div>
    </div>
  );
}
