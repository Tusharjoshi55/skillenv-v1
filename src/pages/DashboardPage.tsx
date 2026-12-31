import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowRight,
  Award,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronDown,
  Clock,
  Copy,
  Download,
  ExternalLink,
  GitBranch,
  Pencil,
  Receipt,
  RotateCcw,
} from 'lucide-react';
import React, { useMemo, useState } from 'react';
import { DownloadProjectModal } from '../components/DownloadProjectModal';
import { useSkillenv } from '../context/SkillenvContext';
import { SAMPLE_CERTIFICATE_ID } from '../data/projects';
import { Link } from '../lib/router';
import { formatDateShort } from '../services/skillenvService';
import type { Lesson, Project } from '../types/skillenv';

function InlineLessonViewer({
  lesson,
  onCopy,
  copiedId,
}: {
  lesson: Lesson;
  onCopy: (id: string, code: string) => void;
  copiedId: string | null;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, height: 0 }}
      animate={{ opacity: 1, height: 'auto' }}
      exit={{ opacity: 0, height: 0 }}
      transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
      className="overflow-hidden"
    >
      <div className="mt-3 space-y-5 rounded-lg border border-[#27272A] bg-[#09090B] p-4 sm:p-5">
        <p className="text-sm leading-relaxed text-[#D4D4D8]">{lesson.summary}</p>
        {lesson.sections.map((section, idx) => {
          const codeKey = `dash-${lesson.id}-${idx}`;
          return (
            <div key={section.heading} className="space-y-2.5 border-t border-[#27272A]/70 pt-4">
              <h5 className="font-display text-sm font-semibold text-[#FAFAFA]">
                {section.heading}
              </h5>
              {section.paragraphs.map((p, pIdx) => (
                <p key={pIdx} className="text-xs leading-relaxed text-[#A1A1AA]">
                  {p}
                </p>
              ))}
              {section.bullets && (
                <ul className="space-y-1.5 text-xs text-[#A1A1AA]">
                  {section.bullets.map((b) => (
                    <li key={b} className="flex items-start gap-2">
                      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#A3E635]" />
                      <span>{b}</span>
                    </li>
                  ))}
                </ul>
              )}
              {section.diagram && (
                <figure className="overflow-hidden rounded-md border border-[#27272A] bg-[#111113]">
                  <figcaption className="border-b border-[#27272A] px-3 py-1.5 text-[11px] text-[#71717A]">
                    {section.diagram.caption}
                  </figcaption>
                  <pre className="overflow-x-auto p-3 font-mono text-[11px] leading-relaxed text-[#A3E635]">
                    {section.diagram.ascii}
                  </pre>
                </figure>
              )}
              {section.codeBlock && (
                <div className="overflow-hidden rounded-md border border-[#27272A] bg-[#111113]">
                  <div className="flex items-center justify-between border-b border-[#27272A] px-3 py-1.5">
                    <span className="font-mono text-[11px] text-[#A1A1AA]">
                      {section.codeBlock.filename}{' '}
                      <span className="text-[#71717A]">({section.codeBlock.language})</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => onCopy(codeKey, section.codeBlock!.code)}
                      className="inline-flex items-center gap-1 text-[11px] text-[#A1A1AA] hover:text-[#FAFAFA]"
                    >
                      {copiedId === codeKey ? (
                        <>
                          <Check className="h-3 w-3 text-[#34D399]" />
                          <span className="text-[#34D399]">Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-3 w-3" />
                          <span>Copy</span>
                        </>
                      )}
                    </button>
                  </div>
                  <pre className="overflow-x-auto p-3 font-mono text-[11px] leading-relaxed text-[#FAFAFA]">
                    <code>{section.codeBlock.code}</code>
                  </pre>
                </div>
              )}
              {section.callout && (
                <div className="rounded-md border border-[#27272A] bg-[#18181B]/70 p-3">
                  <p className="text-[11px] font-semibold text-[#A3E635]">{section.callout.label}</p>
                  <p className="mt-1 text-xs leading-relaxed text-[#D4D4D8]">{section.callout.body}</p>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </motion.div>
  );
}

export function DashboardPage() {
  const {
    state,
    projects,
    getStudyProgress,
    updateProfile,
    toggleLessonComplete,
    pushToast,
    resetDemoData,
  } = useSkillenv();

  const [editing, setEditing] = useState(false);
  const [nameInput, setNameInput] = useState(state.profile.fullName);
  const [emailInput, setEmailInput] = useState(state.profile.email);
  const [githubInput, setGithubInput] = useState(state.profile.githubUsername);
  const [roleInput, setRoleInput] = useState(state.profile.roleLabel);

  const enrolledProjects = useMemo(
    () =>
      projects.filter((p) => {
        const enr = state.enrollments[p.slug];
        return (
          enr &&
          (enr.status === 'UNLOCKED' ||
            enr.status === 'COMPLETED' ||
            enr.completedLessonIds.length > 0)
        );
      }),
    [projects, state.enrollments]
  );

  // Paid / unlocked courses automatically show their course content panel expanded
  const [expandedSlugs, setExpandedSlugs] = useState<Record<string, boolean>>({});
  const [readingLessonId, setReadingLessonId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [downloadProject, setDownloadProject] = useState<Project | null>(null);

  const isCourseExpanded = (project: Project, isPaid: boolean) => {
    if (project.slug in expandedSlugs) return expandedSlugs[project.slug];
    return isPaid;
  };

  const toggleCoursePanel = (slug: string, current: boolean) => {
    setExpandedSlugs((prev) => ({ ...prev, [slug]: !current }));
  };

  const handleCopyCode = async (id: string, code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedId(id);
      pushToast({ title: 'Code snippet copied', tone: 'lime' });
      window.setTimeout(() => setCopiedId(null), 1600);
    } catch {
      pushToast({ title: 'Could not copy automatically', tone: 'rose' });
    }
  };

  const unlockedCount = Object.values(state.enrollments).filter(
    (e) => e.status === 'UNLOCKED' || e.status === 'COMPLETED'
  ).length;
  const completedCount = Object.values(state.enrollments).filter(
    (e) => e.status === 'COMPLETED'
  ).length;
  const earnedCerts = Object.values(state.certificates).filter((c) => !c.isSample);
  const avgProgress =
    enrolledProjects.length > 0
      ? Math.round(
          enrolledProjects.reduce((acc, p) => acc + getStudyProgress(p.slug).percent, 0) /
            enrolledProjects.length
        )
      : 0;

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    updateProfile({
      fullName: nameInput.trim() || state.profile.fullName,
      email: emailInput.trim() || state.profile.email,
      githubUsername: githubInput.trim().replace(/^@/, '') || state.profile.githubUsername,
      roleLabel: roleInput.trim() || state.profile.roleLabel,
    });
    setEditing(false);
  };

  return (
    <div className="mx-auto max-w-6xl px-6 py-12">
      {/* Header + Student Profile */}
      <div className="flex flex-col gap-6 border-b border-[#27272A] pb-8 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <p className="text-xs font-medium text-[#A3E635]">Student Dashboard</p>
          <h1 className="mt-2 font-display text-3xl font-bold tracking-tight text-[#FAFAFA]">
            Welcome back, {state.profile.fullName}
          </h1>
          <p className="mt-1.5 text-sm text-[#A1A1AA]">
            {state.profile.roleLabel} · @{state.profile.githubUsername} · {state.profile.email}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => {
              setNameInput(state.profile.fullName);
              setEmailInput(state.profile.email);
              setGithubInput(state.profile.githubUsername);
              setRoleInput(state.profile.roleLabel);
              setEditing((v) => !v);
            }}
            className="inline-flex items-center gap-1.5 rounded-md border border-[#27272A] bg-[#111113] px-3.5 py-2 text-xs font-medium text-[#FAFAFA] transition-colors hover:border-[#3F3F46]"
          >
            <Pencil className="h-3.5 w-3.5" />
            <span>{editing ? 'Cancel edit' : 'Edit profile'}</span>
          </button>
          <button
            type="button"
            onClick={resetDemoData}
            className="inline-flex items-center gap-1.5 rounded-md border border-[#27272A] bg-[#111113] px-3.5 py-2 text-xs font-medium text-[#A1A1AA] transition-colors hover:border-[#FB7181]/50 hover:text-[#FB7181]"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Reset demo data</span>
          </button>
        </div>
      </div>

      {/* Inline Profile Editor */}
      {editing && (
        <motion.form
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          onSubmit={handleSaveProfile}
          className="mt-6 grid gap-4 rounded-xl border border-[#27272A] bg-[#111113] p-6 sm:grid-cols-2 lg:grid-cols-4"
        >
          <div>
            <label className="block text-xs text-[#A1A1AA]">Full name (on certificates)</label>
            <input
              type="text"
              value={nameInput}
              onChange={(e) => setNameInput(e.target.value)}
              className="mt-1.5 w-full rounded-md border border-[#27272A] bg-[#09090B] px-3 py-2 text-sm text-[#FAFAFA] outline-none focus:border-[#A3E635]"
            />
          </div>
          <div>
            <label className="block text-xs text-[#A1A1AA]">GitHub username</label>
            <input
              type="text"
              value={githubInput}
              onChange={(e) => setGithubInput(e.target.value)}
              className="mt-1.5 w-full rounded-md border border-[#27272A] bg-[#09090B] px-3 py-2 font-mono text-sm text-[#FAFAFA] outline-none focus:border-[#A3E635]"
            />
          </div>
          <div>
            <label className="block text-xs text-[#A1A1AA]">Email</label>
            <input
              type="email"
              value={emailInput}
              onChange={(e) => setEmailInput(e.target.value)}
              className="mt-1.5 w-full rounded-md border border-[#27272A] bg-[#09090B] px-3 py-2 text-sm text-[#FAFAFA] outline-none focus:border-[#A3E635]"
            />
          </div>
          <div className="flex flex-col justify-between gap-2">
            <div>
              <label className="block text-xs text-[#A1A1AA]">Role / Degree</label>
              <input
                type="text"
                value={roleInput}
                onChange={(e) => setRoleInput(e.target.value)}
                className="mt-1.5 w-full rounded-md border border-[#27272A] bg-[#09090B] px-3 py-2 text-sm text-[#FAFAFA] outline-none focus:border-[#A3E635]"
              />
            </div>
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-1.5 rounded-md bg-[#A3E635] px-4 py-2 text-xs font-semibold text-[#09090B] hover:bg-[#BEF264]"
            >
              <Check className="h-3.5 w-3.5" />
              <span>Save profile</span>
            </button>
          </div>
        </motion.form>
      )}

      {/* KPI Summary Strip */}
      <div className="mt-8 grid grid-cols-2 gap-4 lg:grid-cols-4 tabular-nums">
        <div className="rounded-xl border border-[#27272A] bg-[#111113] p-5">
          <p className="text-xs text-[#A1A1AA]">Unlocked courses</p>
          <p className="mt-2 font-mono text-2xl font-semibold text-[#FAFAFA]">{unlockedCount}</p>
        </div>
        <div className="rounded-xl border border-[#27272A] bg-[#111113] p-5">
          <p className="text-xs text-[#A1A1AA]">Completed & verified</p>
          <p className="mt-2 font-mono text-2xl font-semibold text-[#34D399]">{completedCount}</p>
        </div>
        <div className="rounded-xl border border-[#27272A] bg-[#111113] p-5">
          <p className="text-xs text-[#A1A1AA]">Average study progress</p>
          <p className="mt-2 font-mono text-2xl font-semibold text-[#A3E635]">{avgProgress}%</p>
        </div>
        <div className="rounded-xl border border-[#27272A] bg-[#111113] p-5">
          <p className="text-xs text-[#A1A1AA]">Completion notes earned</p>
          <p className="mt-2 font-mono text-2xl font-semibold text-[#FAFAFA]">{earnedCerts.length}</p>
        </div>
      </div>

      {/* Paid Course Content Library */}
      <section className="mt-12">
        <div className="flex items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-xl font-bold text-[#FAFAFA]">
              My Courses & Unlocked Content
            </h2>
            <p className="mt-1 text-xs text-[#71717A]">
              Full study modules, code snippets, and architecture guides appear right here immediately after your ₹99 unlock.
            </p>
          </div>
          <Link to="/projects" className="text-xs font-medium text-[#A3E635] hover:underline whitespace-nowrap">
            Explore more projects
          </Link>
        </div>

        {enrolledProjects.length === 0 ? (
          <div className="mt-5 rounded-xl border border-[#27272A] bg-[#111113] p-10 text-center">
            <p className="font-display text-base font-semibold text-[#FAFAFA]">
              No unlocked courses yet
            </p>
            <p className="mt-1.5 text-sm text-[#A1A1AA]">
              Unlock any project for ₹99 (or grant instant access from the Admin panel) to read every module and code guide right inside your dashboard.
            </p>
            <div className="mt-5 flex flex-wrap justify-center gap-3">
              <Link
                to="/projects"
                className="inline-flex items-center gap-2 rounded-md bg-[#A3E635] px-4 py-2.5 text-xs font-semibold text-[#09090B] hover:bg-[#BEF264]"
              >
                <span>Browse Projects</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
              <Link
                to="/admin"
                className="inline-flex items-center gap-2 rounded-md border border-[#27272A] px-4 py-2.5 text-xs font-medium text-[#FAFAFA] hover:bg-[#18181B]"
              >
                <span>Open Admin Console</span>
              </Link>
            </div>
          </div>
        ) : (
          <div className="mt-5 space-y-5">
            {enrolledProjects.map((project) => {
              const enr = state.enrollments[project.slug];
              const progress = getStudyProgress(project.slug);
              const isDone = enr.status === 'COMPLETED';
              const isPaid = enr.status === 'UNLOCKED' || enr.status === 'COMPLETED';
              const expanded = isCourseExpanded(project, isPaid);

              return (
                <div
                  key={project.slug}
                  className="overflow-hidden rounded-xl border border-[#27272A] bg-[#111113]"
                >
                  {/* Course Summary Header */}
                  <div className="flex flex-col gap-5 p-5 lg:flex-row lg:items-center lg:justify-between">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-[#A1A1AA]">
                        <span className="font-medium text-[#A3E635]">{project.domain}</span>
                        <span aria-hidden="true" className="text-[#3F3F46]">·</span>
                        <span className={isDone ? 'text-[#34D399]' : isPaid ? 'text-[#FAFAFA]' : 'text-[#FBBF24]'}>
                          {isDone ? 'Verified & Completed' : isPaid ? 'Full Course Unlocked' : 'Free Preview Started'}
                        </span>
                        {enr.githubUrl && (
                          <>
                            <span aria-hidden="true" className="text-[#3F3F46]">·</span>
                            <a
                              href={enr.githubUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 font-mono text-[#A1A1AA] hover:text-[#FAFAFA]"
                            >
                              <span>GitHub repo</span>
                              <ExternalLink className="h-3 w-3" />
                            </a>
                          </>
                        )}
                      </div>
                      <h3 className="mt-1 font-display text-lg font-semibold text-[#FAFAFA]">
                        {project.title}
                      </h3>

                      <div className="mt-3 max-w-md">
                        <div className="flex justify-between text-xs tabular-nums">
                          <span className="text-[#71717A]">
                            {progress.completed}/{progress.total} lessons · {project.modules.length} modules
                          </span>
                          <span className="font-mono text-[#FAFAFA]">{progress.percent}%</span>
                        </div>
                        <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-[#18181B]">
                          <div
                            className={`h-full rounded-full transition-all duration-300 ${
                              isDone ? 'bg-[#34D399]' : 'bg-[#A3E635]'
                            }`}
                            style={{ width: `${isDone ? 100 : progress.percent}%` }}
                          />
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => setDownloadProject(project)}
                        className="inline-flex items-center gap-1.5 rounded-md border border-[#27272A] bg-[#09090B] px-3.5 py-2 text-xs font-medium text-[#FAFAFA] transition-colors hover:border-[#A3E635]/50 hover:text-[#A3E635]"
                      >
                        <Download className="h-3.5 w-3.5" />
                        <span>Download Kit</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => toggleCoursePanel(project.slug, expanded)}
                        className="inline-flex items-center gap-1.5 rounded-md border border-[#27272A] bg-[#09090B] px-3.5 py-2 text-xs font-medium text-[#FAFAFA] transition-colors hover:border-[#A3E635]/50"
                      >
                        <BookOpen className="h-3.5 w-3.5 text-[#A3E635]" />
                        <span>{expanded ? 'Hide course content' : 'View course content'}</span>
                        <ChevronDown
                          className={`h-3.5 w-3.5 text-[#71717A] transition-transform duration-200 ${
                            expanded ? 'rotate-180' : ''
                          }`}
                        />
                      </button>

                      {isDone && enr.certificateId && (
                        <Link
                          to={`/certificate/${enr.certificateId}`}
                          className="inline-flex items-center gap-1.5 rounded-md bg-[#34D399] px-4 py-2 text-xs font-semibold text-[#09090B] hover:bg-[#6EE7B7]"
                        >
                          <Award className="h-3.5 w-3.5" />
                          <span>View Note</span>
                        </Link>
                      )}
                      <Link
                        to={`/workspace/${project.slug}`}
                        className="inline-flex items-center gap-1.5 rounded-md bg-[#A3E635] px-4 py-2 text-xs font-semibold text-[#09090B] hover:bg-[#BEF264]"
                      >
                        <span>{isDone ? 'Workspace' : 'Resume Workspace'}</span>
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    </div>
                  </div>

                  {/* Expanded Full Course Content directly in Dashboard */}
                  <AnimatePresence initial={false}>
                    {expanded && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
                        className="overflow-hidden border-t border-[#27272A] bg-[#0B0B0E]"
                      >
                        <div className="p-5 space-y-5">
                          {project.modules.map((mod) => {
                            const modAccessible = mod.isFreePreview || isPaid;
                            const modCompletedCount = mod.lessons.filter((l) =>
                              enr.completedLessonIds.includes(l.id)
                            ).length;

                            return (
                              <div
                                key={mod.id}
                                className="rounded-lg border border-[#27272A] bg-[#111113] p-4"
                              >
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                  <div>
                                    <div className="flex items-center gap-2 text-xs tabular-nums">
                                      <span className="font-mono text-[#A3E635]">
                                        Module {mod.number}
                                      </span>
                                      <span aria-hidden="true" className="text-[#3F3F46]">·</span>
                                      <span className={modAccessible ? 'text-[#34D399]' : 'text-[#71717A]'}>
                                        {modAccessible ? 'Accessible' : 'Unlock for ₹99'}
                                      </span>
                                      <span aria-hidden="true" className="text-[#3F3F46]">·</span>
                                      <span className="font-mono text-[#71717A]">
                                        {modCompletedCount}/{mod.lessons.length} done
                                      </span>
                                    </div>
                                    <h4 className="mt-1 font-display text-sm font-semibold text-[#FAFAFA]">
                                      {mod.title}
                                    </h4>
                                    <p className="mt-0.5 text-xs text-[#A1A1AA]">{mod.description}</p>
                                  </div>
                                </div>

                                <div className="mt-3 divide-y divide-[#27272A]/70 border-t border-[#27272A]/70">
                                  {mod.lessons.map((lesson) => {
                                    const lessonDone = enr.completedLessonIds.includes(lesson.id);
                                    const isReading = readingLessonId === lesson.id;

                                    return (
                                      <div key={lesson.id} className="py-3">
                                        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                                          <div className="flex items-center gap-2.5 min-w-0">
                                            <button
                                              type="button"
                                              disabled={!modAccessible}
                                              onClick={() => {
                                                const marked = toggleLessonComplete(project.slug, lesson.id);
                                                if (marked) {
                                                  pushToast({
                                                    title: 'Lesson completed',
                                                    description: lesson.title,
                                                    tone: 'emerald',
                                                  });
                                                }
                                              }}
                                              aria-label={
                                                lessonDone
                                                  ? `Mark ${lesson.title} incomplete`
                                                  : `Mark ${lesson.title} complete`
                                              }
                                              className="shrink-0 disabled:opacity-40"
                                            >
                                              {lessonDone ? (
                                                <CheckCircle2 className="h-4 w-4 text-[#34D399]" />
                                              ) : (
                                                <span className="block h-4 w-4 rounded-full border border-[#52525B] transition-colors hover:border-[#A3E635]" />
                                              )}
                                            </button>
                                            <span
                                              className={`truncate text-sm ${
                                                lessonDone ? 'text-[#A1A1AA] line-through decoration-[#3F3F46]' : 'text-[#FAFAFA]'
                                              }`}
                                            >
                                              {lesson.title}
                                            </span>
                                            <span className="inline-flex items-center gap-1 font-mono text-[11px] text-[#71717A] tabular-nums shrink-0">
                                              <Clock className="h-3 w-3" />
                                              {lesson.durationMinutes}m
                                            </span>
                                          </div>

                                          {modAccessible && (
                                            <div className="flex items-center gap-2 shrink-0">
                                              <button
                                                type="button"
                                                onClick={() =>
                                                  setReadingLessonId(isReading ? null : lesson.id)
                                                }
                                                className={`rounded-md border px-3 py-1.5 text-xs font-medium transition-colors ${
                                                  isReading
                                                    ? 'border-[#A3E635] bg-[#A3E635]/10 text-[#A3E635]'
                                                    : 'border-[#27272A] bg-[#09090B] text-[#FAFAFA] hover:border-[#3F3F46]'
                                                }`}
                                              >
                                                {isReading ? 'Close reader' : 'Read lesson'}
                                              </button>
                                              <Link
                                                to={`/workspace/${project.slug}?lesson=${encodeURIComponent(lesson.id)}`}
                                                className="rounded-md px-2.5 py-1.5 text-xs text-[#A1A1AA] transition-colors hover:text-[#FAFAFA]"
                                              >
                                                Full view
                                              </Link>
                                            </div>
                                          )}
                                        </div>

                                        <AnimatePresence initial={false}>
                                          {modAccessible && isReading && (
                                            <InlineLessonViewer
                                              lesson={lesson}
                                              onCopy={handleCopyCode}
                                              copiedId={copiedId}
                                            />
                                          )}
                                        </AnimatePresence>
                                      </div>
                                    );
                                  })}
                                </div>
                              </div>
                            );
                          })}

                          {/* Quick Milestone Readiness Strip */}
                          <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#27272A] bg-[#111113] px-4 py-3 text-xs">
                            <span className="flex items-center gap-2 text-[#A1A1AA] tabular-nums">
                              <GitBranch className="h-3.5 w-3.5 text-[#A3E635]" />
                              <span>
                                Milestones signed off:{' '}
                                <span className="font-mono text-[#FAFAFA]">
                                  {enr.checkedMilestoneIds.length}/{project.milestones.length}
                                </span>
                              </span>
                            </span>
                            <Link
                              to={`/workspace/${project.slug}`}
                              className="inline-flex items-center gap-1.5 font-medium text-[#A3E635] hover:underline"
                            >
                              <span>Go to Milestones & GitHub Submit</span>
                              <ArrowRight className="h-3.5 w-3.5" />
                            </Link>
                          </div>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Earned Certificates */}
      <section className="mt-12">
        <div className="flex items-end justify-between gap-4">
          <h2 className="font-display text-xl font-bold text-[#FAFAFA]">Earned Completion Notes</h2>
          <Link to="/verify" className="text-xs font-medium text-[#A1A1AA] hover:text-[#FAFAFA]">
            Verify an ID
          </Link>
        </div>

        <div className="mt-5 grid gap-4 md:grid-cols-2">
          {earnedCerts.map((cert) => (
            <Link
              key={cert.certificateId}
              to={`/certificate/${cert.certificateId}`}
              className="group flex flex-col justify-between rounded-xl border border-[#34D399]/30 bg-[#111113] p-5 transition-colors hover:border-[#34D399]/60"
            >
              <div>
                <div className="flex items-center justify-between text-xs">
                  <span className="font-mono text-[#34D399]">{cert.certificateId}</span>
                  <span className="text-[#71717A] tabular-nums">{formatDateShort(cert.issuedAt)}</span>
                </div>
                <h3 className="mt-2 font-display text-base font-semibold text-[#FAFAFA] group-hover:text-[#A3E635]">
                  {cert.projectTitle}
                </h3>
                <p className="mt-1 text-xs text-[#A1A1AA]">
                  Issued to {cert.studentName} · {cert.domain}
                </p>
              </div>
              <span className="mt-4 inline-flex items-center gap-1.5 text-xs font-medium text-[#34D399]">
                <span>Open print-ready note</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </span>
            </Link>
          ))}

          <Link
            to={`/certificate/${SAMPLE_CERTIFICATE_ID}`}
            className="group flex flex-col justify-between rounded-xl border border-[#27272A] bg-[#111113] p-5 transition-colors hover:border-[#3F3F46]"
          >
            <div>
              <div className="flex items-center justify-between text-xs">
                <span className="font-mono text-[#A3E635]">{SAMPLE_CERTIFICATE_ID}</span>
                <span className="text-[#71717A]">Sample Credential</span>
              </div>
              <h3 className="mt-2 font-display text-base font-semibold text-[#FAFAFA] group-hover:text-[#A3E635]">
                Distributed Task Scheduler & Rate Limiter
              </h3>
              <p className="mt-1 text-xs text-[#A1A1AA]">
                Preview how Skillenv verifies and renders official completion notes.
              </p>
            </div>
            <span className="mt-4 inline-flex items-center gap-1.5 text-xs font-medium text-[#A1A1AA] group-hover:text-[#FAFAFA]">
              <span>Inspect sample certificate</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </span>
          </Link>
        </div>
      </section>

      {/* ₹99 Payment Receipts Table */}
      <section className="mt-12">
        <div className="flex items-center gap-2">
          <Receipt className="h-4 w-4 text-[#A3E635]" />
          <h2 className="font-display text-xl font-bold text-[#FAFAFA]">₹99 Payment Receipts</h2>
        </div>

        <div className="mt-5 overflow-x-auto rounded-xl border border-[#27272A] bg-[#111113]">
          <table className="w-full min-w-[600px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-[#27272A] text-[#71717A]">
                <th className="px-4 py-3 font-medium">Receipt ID</th>
                <th className="px-4 py-3 font-medium">Project</th>
                <th className="px-4 py-3 font-medium">Method</th>
                <th className="px-4 py-3 font-medium">Date</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 text-right font-medium">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#27272A]/70 tabular-nums">
              {state.receipts.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-[#71717A]">
                    No payments recorded yet. Unlock any project for ₹99 to generate a receipt and reveal its full course content above.
                  </td>
                </tr>
              ) : (
                state.receipts.map((receipt) => (
                  <tr key={receipt.receiptId} className="hover:bg-[#18181B]/50">
                    <td className="px-4 py-3 font-mono text-[#FAFAFA]">{receipt.receiptId}</td>
                    <td className="px-4 py-3 text-[#D4D4D8]">{receipt.projectTitle}</td>
                    <td className="px-4 py-3 text-[#A1A1AA]">{receipt.method}</td>
                    <td className="px-4 py-3 text-[#A1A1AA]">{formatDateShort(receipt.paidAt)}</td>
                    <td className="px-4 py-3 font-medium text-[#34D399]">{receipt.status}</td>
                    <td className="px-4 py-3 text-right font-mono font-medium text-[#FAFAFA]">
                      ₹{receipt.amountInr}.00
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      {downloadProject && (
        <DownloadProjectModal
          project={downloadProject}
          open={Boolean(downloadProject)}
          unlocked={
            state.enrollments[downloadProject.slug]?.status === 'UNLOCKED' ||
            state.enrollments[downloadProject.slug]?.status === 'COMPLETED'
          }
          onClose={() => setDownloadProject(null)}
        />
      )}
    </div>
  );
}
