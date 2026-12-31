import { motion } from 'framer-motion';
import { ArrowRight, CheckCircle2, Unlock } from 'lucide-react';
import { useState } from 'react';
import { useSkillenv } from '../context/SkillenvContext';
import { Link } from '../lib/router';
import type { Project } from '../types/skillenv';

interface ProjectCardProps {
  project: Project;
  onQuickUnlock?: (project: Project) => void;
  index?: number;
}

export function ProjectCard({ project, onQuickUnlock, index = 0 }: ProjectCardProps) {
  const { getEnrollment, getStudyProgress } = useSkillenv();
  const [imgError, setImgError] = useState(false);

  const enrollment = getEnrollment(project.slug);
  const progress = getStudyProgress(project.slug);

  const isCompleted = enrollment.status === 'COMPLETED';
  const isUnlocked = enrollment.status === 'UNLOCKED';

  const imgTransform =
    project.imageVariant === 'zoom'
      ? 'scale-110 object-[center_35%]'
      : project.imageVariant === 'offset'
      ? 'scale-110 object-[center_70%]'
      : 'object-center';

  return (
    <motion.article
      layout
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, delay: Math.min(index * 0.05, 0.25), ease: [0.16, 1, 0.3, 1] }}
      className="group flex h-full flex-col overflow-hidden rounded-xl border border-[#27272A] bg-[#111113] transition-all duration-200 hover:-translate-y-0.5 hover:border-[#A3E635]/40 hover:shadow-[0_12px_36px_-18px_rgba(163,230,53,0.22)]"
    >
      <Link to={`/projects/${project.slug}`} className="relative block aspect-[16/10] w-full overflow-hidden bg-[#18181B]">
        {!imgError ? (
          <img
            src={project.coverImage}
            alt={project.coverAlt}
            loading="lazy"
            decoding="async"
            referrerPolicy="no-referrer"
            onError={() => setImgError(true)}
            className={`h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-105 ${imgTransform}`}
          />
        ) : (
          <div className="flex h-full w-full flex-col justify-between bg-gradient-to-br from-[#18181B] via-[#111113] to-[#09090B] p-5">
            <span className="font-mono text-xs text-[#A3E635]">{project.domain}</span>
            <span className="font-display text-lg font-semibold text-[#FAFAFA]">{project.shortTitle}</span>
          </div>
        )}
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#111113]/85 via-transparent to-transparent" />
      </Link>

      <div className="flex flex-1 flex-col p-5">
        {/* Clean unboxed inline metadata — zero pills */}
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#A1A1AA] tabular-nums">
          <span className="font-medium text-[#A3E635]">{project.domain}</span>
          <span aria-hidden="true" className="text-[#3F3F46]">·</span>
          <span>{project.difficulty}</span>
          <span aria-hidden="true" className="text-[#3F3F46]">·</span>
          <span>{project.duration}</span>
          <span aria-hidden="true" className="text-[#3F3F46]">·</span>
          <span className="font-mono">{project.enrolledCount.toLocaleString('en-IN')} enrolled</span>
        </div>

        <Link to={`/projects/${project.slug}`} className="mt-2.5 block">
          <h3 className="font-display text-lg font-semibold leading-snug tracking-tight text-[#FAFAFA] transition-colors group-hover:text-[#A3E635]">
            {project.title}
          </h3>
        </Link>

        <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-[#A1A1AA]">
          {project.summary}
        </p>

        {/* Tech stack as quiet inline monospace text */}
        <p className="mt-4 mb-5 font-mono text-xs text-[#71717A]">
          {project.techStack.join(' · ')}
        </p>

        {/* Progress cue when unlocked or started */}
        {(isUnlocked || isCompleted || progress.completed > 0) && (
          <div className="mt-4">
            <div className="flex items-center justify-between text-xs tabular-nums">
              <span className={isCompleted ? 'text-[#34D399]' : 'text-[#A1A1AA]'}>
                {isCompleted
                  ? 'Completed & verified'
                  : isUnlocked
                  ? 'Unlocked · In progress'
                  : 'Free preview started'}
              </span>
              <span className="font-mono text-[#FAFAFA]">{progress.percent}%</span>
            </div>
            <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-[#18181B]">
              <div
                className={`h-full rounded-full transition-all duration-300 ${
                  isCompleted ? 'bg-[#34D399]' : 'bg-[#A3E635]'
                }`}
                style={{ width: `${Math.max(progress.percent, isCompleted ? 100 : 0)}%` }}
              />
            </div>
          </div>
        )}

        {/* Action footer */}
        <div className="mt-auto flex items-center justify-between gap-3 border-t border-[#27272A]/80 pt-4">
          <Link
            to={`/workspace/${project.slug}`}
            className="text-xs font-medium text-[#A1A1AA] transition-colors hover:text-[#FAFAFA] whitespace-nowrap shrink-0"
          >
            {isUnlocked || isCompleted ? 'Open workspace' : 'Preview Module 1'}
          </Link>

          {isCompleted && enrollment.certificateId ? (
            <Link
              to={`/certificate/${enrollment.certificateId}`}
              className="inline-flex items-center gap-1.5 rounded-md border border-[#34D399]/40 bg-[#34D399]/10 px-3.5 py-2 text-xs font-semibold text-[#34D399] transition-colors hover:bg-[#34D399]/20 whitespace-nowrap shrink-0"
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              <span>View Note</span>
            </Link>
          ) : isUnlocked ? (
            <Link
              to={`/workspace/${project.slug}`}
              className="inline-flex items-center gap-1.5 rounded-md bg-[#FAFAFA] px-3.5 py-2 text-xs font-semibold text-[#09090B] transition-colors hover:bg-[#E4E4E7] whitespace-nowrap shrink-0"
            >
              <Unlock className="h-3.5 w-3.5" />
              <span>Resume</span>
            </Link>
          ) : onQuickUnlock ? (
            <button
              type="button"
              onClick={() => onQuickUnlock(project)}
              className="inline-flex items-center gap-1.5 rounded-md bg-[#A3E635] px-3.5 py-2 text-xs font-semibold text-[#09090B] transition-colors hover:bg-[#BEF264] whitespace-nowrap shrink-0"
            >
              <span>Start for ₹99</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          ) : (
            <Link
              to={`/projects/${project.slug}`}
              className="inline-flex items-center gap-1.5 rounded-md bg-[#A3E635] px-3.5 py-2 text-xs font-semibold text-[#09090B] transition-colors hover:bg-[#BEF264] whitespace-nowrap shrink-0"
            >
              <span>Start for ₹99</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          )}
        </div>
      </div>
    </motion.article>
  );
}
