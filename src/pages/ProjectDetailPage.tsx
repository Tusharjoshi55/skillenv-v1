import { motion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  BookOpen,
  CheckCircle2,
  Clock,
  Download,
  Lock,
  Unlock,
} from 'lucide-react';
import { useState } from 'react';
import { CheckoutModal } from '../components/CheckoutModal';
import { DownloadProjectModal } from '../components/DownloadProjectModal';
import { useSkillenv } from '../context/SkillenvContext';
import {
  SAMPLE_CERTIFICATE_ID,
  getTotalDurationMinutes,
  getTotalLessonsCount,
} from '../data/projects';
import { Link, useRouter } from '../lib/router';

export function ProjectDetailPage({ slug }: { slug: string }) {
  const { navigate } = useRouter();
  const { getProject, getEnrollment, getStudyProgress, isProjectUnlocked } = useSkillenv();
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [downloadOpen, setDownloadOpen] = useState(false);

  const project = getProject(slug);

  if (!project) {
    return (
      <div className="mx-auto max-w-4xl px-6 py-20 text-center">
        <h1 className="font-display text-2xl font-bold text-[#FAFAFA]">Project not found</h1>
        <p className="mt-2 text-sm text-[#A1A1AA]">
          The requested internship track could not be located in the catalog.
        </p>
        <Link
          to="/projects"
          className="mt-6 inline-flex items-center gap-2 rounded-md bg-[#A3E635] px-4 py-2.5 text-xs font-semibold text-[#09090B]"
        >
          Back to Projects
        </Link>
      </div>
    );
  }

  const enrollment = getEnrollment(project.slug);
  const progress = getStudyProgress(project.slug);
  const unlocked = isProjectUnlocked(project.slug);
  const completed = enrollment.status === 'COMPLETED';
  const totalMinutes = getTotalDurationMinutes(project);
  const totalLessons = getTotalLessonsCount(project);

  return (
    <div className="mx-auto max-w-6xl px-6 py-10">
      <Link
        to="/projects"
        className="inline-flex items-center gap-1.5 text-xs font-medium text-[#A1A1AA] transition-colors hover:text-[#FAFAFA]"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        <span>All projects</span>
      </Link>

      <div className="mt-6 grid gap-10 lg:grid-cols-12">
        {/* Main Column */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
          className="lg:col-span-8"
        >
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[#A1A1AA] tabular-nums">
            <span className="font-medium text-[#A3E635]">{project.domain}</span>
            <span aria-hidden="true" className="text-[#3F3F46]">·</span>
            <span>{project.difficulty}</span>
            <span aria-hidden="true" className="text-[#3F3F46]">·</span>
            <span>{project.duration}</span>
            <span aria-hidden="true" className="text-[#3F3F46]">·</span>
            <span className="font-mono">{project.enrolledCount.toLocaleString('en-IN')} enrolled</span>
          </div>

          <h1 className="mt-3 font-display text-3xl font-bold tracking-tight text-[#FAFAFA] sm:text-4xl">
            {project.title}
          </h1>

          <p className="mt-4 text-base leading-relaxed text-[#A1A1AA]">
            {project.problemStatement}
          </p>

          <p className="mt-4 font-mono text-xs text-[#71717A]">
            {project.techStack.join(' · ')}
          </p>

          {/* Study Curriculum */}
          <section className="mt-12 border-t border-[#27272A] pt-10">
            <div className="flex items-end justify-between gap-4">
              <div>
                <h2 className="font-display text-xl font-bold text-[#FAFAFA]">
                  Study & Learn Syllabus
                </h2>
                <p className="mt-1 text-sm text-[#A1A1AA] tabular-nums">
                  {project.modules.length} modules · {totalLessons} lessons · ~{totalMinutes} min reading guide
                </p>
              </div>
              <Link
                to={`/workspace/${project.slug}`}
                className="text-xs font-medium text-[#A3E635] hover:underline whitespace-nowrap"
              >
                Read Module 1 free
              </Link>
            </div>

            <div className="mt-6 space-y-4">
              {project.modules.map((mod) => {
                const modAccessible = mod.isFreePreview || unlocked;
                return (
                  <div
                    key={mod.id}
                    className="rounded-xl border border-[#27272A] bg-[#111113] p-5"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2 text-xs">
                          <span className="font-mono text-[#A3E635] tabular-nums">
                            Module {mod.number}
                          </span>
                          <span aria-hidden="true" className="text-[#3F3F46]">·</span>
                          <span className={modAccessible ? 'text-[#34D399]' : 'text-[#71717A]'}>
                            {mod.isFreePreview ? 'Free preview' : unlocked ? 'Unlocked' : 'Locked · Included in ₹99'}
                          </span>
                        </div>
                        <h3 className="mt-1 font-display text-base font-semibold text-[#FAFAFA]">
                          {mod.title}
                        </h3>
                        <p className="mt-1 text-xs text-[#A1A1AA]">{mod.description}</p>
                      </div>
                      {modAccessible ? (
                        <Unlock className="h-4 w-4 shrink-0 text-[#34D399]" />
                      ) : (
                        <Lock className="h-4 w-4 shrink-0 text-[#71717A]" />
                      )}
                    </div>

                    <div className="mt-4 divide-y divide-[#27272A]/70 border-t border-[#27272A]/70">
                      {mod.lessons.map((lesson) => {
                        const done = enrollment.completedLessonIds.includes(lesson.id);
                        return (
                          <div
                            key={lesson.id}
                            className="flex items-center justify-between gap-4 py-3 text-sm"
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              {done ? (
                                <CheckCircle2 className="h-4 w-4 shrink-0 text-[#34D399]" />
                              ) : (
                                <BookOpen className="h-4 w-4 shrink-0 text-[#71717A]" />
                              )}
                              <span className="truncate text-[#FAFAFA]">{lesson.title}</span>
                            </div>
                            <span className="flex items-center gap-1 font-mono text-xs text-[#71717A] tabular-nums whitespace-nowrap shrink-0">
                              <Clock className="h-3 w-3" />
                              {lesson.durationMinutes} min
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Project Milestones */}
          <section className="mt-12 border-t border-[#27272A] pt-10">
            <h2 className="font-display text-xl font-bold text-[#FAFAFA]">
              Engineering Milestones
            </h2>
            <p className="mt-1 text-sm text-[#A1A1AA]">
              Complete and check off all four deliverables before submitting your public GitHub repository.
            </p>
            <div className="mt-6 grid gap-4 sm:grid-cols-2">
              {project.milestones.map((ms, idx) => (
                <div
                  key={ms.id}
                  className="rounded-xl border border-[#27272A] bg-[#111113] p-5"
                >
                  <span className="font-mono text-xs text-[#A3E635] tabular-nums">
                    Milestone 0{idx + 1}
                  </span>
                  <h3 className="mt-2 font-display text-sm font-semibold text-[#FAFAFA]">
                    {ms.title}
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#A1A1AA]">
                    {ms.description}
                  </p>
                  <p className="mt-3 font-mono text-[11px] text-[#71717A]">
                    Expected: {ms.expectedArtifacts.join(', ')}
                  </p>
                </div>
              ))}
            </div>
          </section>

          {/* Skills & Repo Structure */}
          <section className="mt-12 grid gap-8 border-t border-[#27272A] pt-10 md:grid-cols-2">
            <div>
              <h2 className="font-display text-lg font-bold text-[#FAFAFA]">Skills gained</h2>
              <ul className="mt-4 space-y-2.5 text-sm text-[#A1A1AA]">
                {project.skillsGained.map((skill) => (
                  <li key={skill} className="flex items-start gap-2.5">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#A3E635]" />
                    <span>{skill}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-display text-lg font-bold text-[#FAFAFA]">
                  Recommended repo layout
                </h2>
                <button
                  type="button"
                  onClick={() => setDownloadOpen(true)}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-[#A3E635] hover:underline whitespace-nowrap"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>Download .zip</span>
                </button>
              </div>
              <pre className="mt-4 overflow-x-auto rounded-xl border border-[#27272A] bg-[#111113] p-4 font-mono text-xs leading-relaxed text-[#D4D4D8]">
                {project.expectedRepoTree}
              </pre>
            </div>
          </section>
        </motion.div>

        {/* Sticky Sidebar Action Column */}
        <aside className="lg:col-span-4">
          <div className="sticky top-24 space-y-6">
            <div className="overflow-hidden rounded-2xl border border-[#27272A] bg-[#111113]">
              <div className="aspect-[16/10] w-full overflow-hidden bg-[#18181B]">
                <img
                  src={project.coverImage}
                  alt={project.coverAlt}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
              </div>

              <div className="p-6">
                <div className="flex items-baseline justify-between">
                  <span className="text-xs font-medium text-[#A1A1AA]">
                    {completed ? 'Project verified' : unlocked ? 'Full access active' : 'One-time unlock'}
                  </span>
                  <span className="font-mono text-2xl font-bold text-[#FAFAFA] tabular-nums">
                    {completed ? 'Done' : unlocked ? 'Unlocked' : `₹${project.priceInr}`}
                  </span>
                </div>

                {(unlocked || completed) && (
                  <div className="mt-4">
                    <div className="flex justify-between text-xs tabular-nums">
                      <span className="text-[#A1A1AA]">Study progress</span>
                      <span className="font-mono text-[#FAFAFA]">
                        {progress.completed}/{progress.total} ({progress.percent}%)
                      </span>
                    </div>
                    <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-[#18181B]">
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${
                          completed ? 'bg-[#34D399]' : 'bg-[#A3E635]'
                        }`}
                        style={{ width: `${completed ? 100 : progress.percent}%` }}
                      />
                    </div>
                  </div>
                )}

                <div className="mt-6 space-y-2.5">
                  {completed && enrollment.certificateId ? (
                    <>
                      <Link
                        to={`/certificate/${enrollment.certificateId}`}
                        className="flex w-full items-center justify-center gap-2 rounded-md bg-[#34D399] px-4 py-3 text-sm font-semibold text-[#09090B] transition-colors hover:bg-[#6EE7B7]"
                      >
                        <Award className="h-4 w-4" />
                        <span>View Completion Note</span>
                      </Link>
                      <Link
                        to={`/workspace/${project.slug}`}
                        className="flex w-full items-center justify-center gap-2 rounded-md border border-[#27272A] px-4 py-2.5 text-xs font-medium text-[#FAFAFA] hover:bg-[#18181B]"
                      >
                        <span>Review Workspace</span>
                      </Link>
                    </>
                  ) : unlocked ? (
                    <Link
                      to={`/workspace/${project.slug}`}
                      className="flex w-full items-center justify-center gap-2 rounded-md bg-[#A3E635] px-4 py-3 text-sm font-semibold text-[#09090B] transition-colors hover:bg-[#BEF264]"
                    >
                      <span>Open Workspace</span>
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={() => setCheckoutOpen(true)}
                        className="flex w-full items-center justify-center gap-2 rounded-md bg-[#A3E635] px-4 py-3 text-sm font-semibold text-[#09090B] transition-colors hover:bg-[#BEF264]"
                      >
                        <span>Unlock Full Project — ₹99</span>
                        <ArrowRight className="h-4 w-4" />
                      </button>
                      <Link
                        to={`/workspace/${project.slug}`}
                        className="flex w-full items-center justify-center gap-2 rounded-md border border-[#27272A] bg-[#09090B] px-4 py-2.5 text-xs font-medium text-[#FAFAFA] transition-colors hover:border-[#3F3F46]"
                      >
                        <span>Preview Module 1 Free</span>
                      </Link>
                    </>
                  )}

                  <button
                    type="button"
                    onClick={() => setDownloadOpen(true)}
                    className="flex w-full items-center justify-center gap-2 rounded-md border border-[#27272A] bg-[#18181B]/60 px-4 py-2.5 text-xs font-medium text-[#FAFAFA] transition-colors hover:border-[#A3E635]/50 hover:text-[#A3E635]"
                  >
                    <Download className="h-3.5 w-3.5" />
                    <span>
                      {unlocked || completed
                        ? 'Download Full Starter Kit (.zip)'
                        : 'Download Preview Kit & Guide'}
                    </span>
                  </button>
                </div>

                <ul className="mt-6 space-y-2 border-t border-[#27272A] pt-5 text-xs text-[#A1A1AA]">
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="h-3.5 w-3.5 text-[#A3E635]" />
                    <span>All {project.modules.length} study modules & code guides</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="h-3.5 w-3.5 text-[#A3E635]" />
                    <span>GitHub repository verification & report</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="h-3.5 w-3.5 text-[#A3E635]" />
                    <span>Official printable Completion Note & ID</span>
                  </li>
                </ul>
              </div>
            </div>

            {/* Mini Certificate Preview */}
            <div className="rounded-xl border border-[#27272A] bg-[#111113] p-5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-[#FAFAFA]">Certificate Preview</span>
                <Award className="h-4 w-4 text-[#A3E635]" />
              </div>
              <div className="mt-3 rounded-lg border border-[#E4E4E7] bg-[#FAFAF9] p-4 text-[#09090B]">
                <p className="font-mono text-[9px] font-semibold uppercase tracking-widest text-[#52525B]">
                  Skillenv Completion Note
                </p>
                <p className="mt-1.5 font-display text-sm font-bold leading-snug">
                  {project.shortTitle}
                </p>
                <p className="mt-1 text-[11px] text-[#52525B]">
                  Verified GitHub Repository · {project.domain}
                </p>
                <p className="mt-3 font-mono text-[10px] text-[#3F3F46]">
                  ID: {SAMPLE_CERTIFICATE_ID}
                </p>
              </div>
              <Link
                to={`/certificate/${SAMPLE_CERTIFICATE_ID}`}
                className="mt-3 inline-flex items-center gap-1 text-xs font-medium text-[#A3E635] hover:underline"
              >
                <span>Open full sample note</span>
                <ArrowRight className="h-3 w-3" />
              </Link>
            </div>
          </div>
        </aside>
      </div>

      <CheckoutModal
        project={project}
        open={checkoutOpen}
        onClose={() => setCheckoutOpen(false)}
        onUnlocked={(unlockedProject) => {
          setCheckoutOpen(false);
          navigate(`/workspace/${unlockedProject.slug}`);
        }}
      />

      <DownloadProjectModal
        project={project}
        open={downloadOpen}
        unlocked={unlocked || completed}
        onClose={() => setDownloadOpen(false)}
      />
    </div>
  );
}
