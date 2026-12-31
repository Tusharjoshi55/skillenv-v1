import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  BookOpen,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Copy,
  Download,
  ExternalLink,
  GitBranch,
  Loader2,
  Lock,
  ShieldCheck,
} from 'lucide-react';
import React, { useEffect, useMemo, useState } from 'react';
import { CheckoutModal } from '../components/CheckoutModal';
import { DownloadProjectModal } from '../components/DownloadProjectModal';
import { useSkillenv } from '../context/SkillenvContext';
import { Link, useRouter } from '../lib/router';
import { parseGitHubRepoUrl, simulateGitHubVerification } from '../services/skillenvService';
import type { Lesson, StudyModule } from '../types/skillenv';

export function WorkspacePage({ slug }: { slug: string }) {
  const { route } = useRouter();
  const {
    state,
    getProject,
    getEnrollment,
    getStudyProgress,
    isProjectUnlocked,
    toggleLessonComplete,
    completeAllLessonsForProject,
    toggleMilestone,
    completeProjectSubmission,
    pushToast,
  } = useSkillenv();

  const project = getProject(slug);
  const [activeTab, setActiveTab] = useState<'study' | 'submit'>('study');
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [downloadOpen, setDownloadOpen] = useState(false);
  const [copiedCodeId, setCopiedCodeId] = useState<string | null>(null);

  const flatLessons = useMemo(() => {
    if (!project) return [];
    const list: { module: StudyModule; lesson: Lesson }[] = [];
    for (const mod of project.modules) {
      for (const lesson of mod.lessons) {
        list.push({ module: mod, lesson });
      }
    }
    return list;
  }, [project]);

  const queryLesson = useMemo(() => {
    const params = new URLSearchParams(route.search);
    return params.get('lesson') || '';
  }, [route.search]);

  const [selectedLessonId, setSelectedLessonId] = useState<string>(
    () => queryLesson || flatLessons[0]?.lesson.id || ''
  );

  useEffect(() => {
    if (queryLesson && flatLessons.some((f) => f.lesson.id === queryLesson)) {
      setSelectedLessonId(queryLesson);
    }
  }, [queryLesson, flatLessons]);

  // GitHub submission state
  const initialEnrollment = project ? getEnrollment(project.slug) : undefined;
  const [githubUrl, setGithubUrl] = useState<string>(
    () =>
      initialEnrollment?.githubUrl ||
      `https://github.com/${state.profile.githubUsername}/${slug}`
  );
  const [liveDemoUrl, setLiveDemoUrl] = useState<string>(() => initialEnrollment?.liveDemoUrl || '');
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [verifying, setVerifying] = useState(false);
  const [verificationStep, setVerificationStep] = useState<number>(0);

  if (!project) {
    return (
      <div className="mx-auto max-w-4xl px-6 py-20 text-center">
        <h1 className="font-display text-2xl font-bold text-[#FAFAFA]">Workspace not found</h1>
        <Link
          to="/projects"
          className="mt-6 inline-flex items-center rounded-md bg-[#A3E635] px-4 py-2 text-xs font-semibold text-[#09090B]"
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
  const allLessonsDone = progress.total > 0 && progress.completed >= progress.total;
  const submitTabUnlocked = unlocked && allLessonsDone;

  const activeEntry =
    flatLessons.find((f) => f.lesson.id === selectedLessonId) ?? flatLessons[0];
  const activeIdx = flatLessons.findIndex((f) => f.lesson.id === activeEntry?.lesson.id);
  const nextEntry = activeIdx >= 0 && activeIdx < flatLessons.length - 1 ? flatLessons[activeIdx + 1] : null;
  const isActiveLessonAccessible = activeEntry ? activeEntry.module.isFreePreview || unlocked : false;
  const isActiveLessonDone = activeEntry
    ? enrollment.completedLessonIds.includes(activeEntry.lesson.id)
    : false;

  const allMilestonesChecked =
    project.milestones.length > 0 &&
    project.milestones.every((ms) => enrollment.checkedMilestoneIds.includes(ms.id));

  const handleCopyCode = async (id: string, code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedCodeId(id);
      pushToast({ title: 'Snippet copied to clipboard', tone: 'lime' });
      window.setTimeout(() => setCopiedCodeId(null), 1800);
    } catch {
      pushToast({ title: 'Could not copy automatically', tone: 'rose' });
    }
  };

  const handleToggleLesson = () => {
    if (!activeEntry) return;
    if (!isActiveLessonAccessible) {
      setCheckoutOpen(true);
      return;
    }
    const marked = toggleLessonComplete(project.slug, activeEntry.lesson.id);
    if (marked) {
      pushToast({
        title: 'Lesson marked complete',
        description: activeEntry.lesson.title,
        tone: 'emerald',
      });
    }
  };

  const handleVerifySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);

    if (!allMilestonesChecked) {
      setSubmitError('Please check off all project milestones before verifying your repository.');
      return;
    }

    const parsed = parseGitHubRepoUrl(githubUrl);
    if (!parsed) {
      setSubmitError('Enter a valid public GitHub repository URL (e.g. https://github.com/username/repo).');
      return;
    }

    setVerifying(true);
    setVerificationStep(1);

    const timers = [
      window.setTimeout(() => setVerificationStep(2), 450),
      window.setTimeout(() => setVerificationStep(3), 900),
      window.setTimeout(() => setVerificationStep(4), 1350),
    ];

    try {
      const report = await simulateGitHubVerification(
        project,
        parsed.normalizedUrl,
        enrollment.checkedMilestoneIds.length,
        project.milestones.length
      );
      window.setTimeout(() => {
        completeProjectSubmission({
          slug: project.slug,
          githubUrl: parsed.normalizedUrl,
          liveDemoUrl: liveDemoUrl.trim() || undefined,
          report,
        });
        setVerifying(false);
        setVerificationStep(4);
      }, 1750);
    } catch (err) {
      timers.forEach((t) => window.clearTimeout(t));
      setVerifying(false);
      setVerificationStep(0);
      setSubmitError(err instanceof Error ? err.message : 'Verification failed.');
    }
  };

  const VERIFY_LABELS = [
    'Checking public repository existence & default branch…',
    'Inspecting commit history & recent developer activity…',
    'Validating folder structure & README.md documentation…',
    'Cross-checking milestone sign-off & minting Completion Note…',
  ];

  return (
    <div className="mx-auto max-w-6xl px-6 py-8">
      {/* Contextual Workspace Header */}
      <div className="flex flex-col gap-5 border-b border-[#27272A] pb-6 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <Link
            to={`/projects/${project.slug}`}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#A1A1AA] transition-colors hover:text-[#FAFAFA]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to project overview</span>
          </Link>
          <h1 className="mt-2 font-display text-2xl font-bold tracking-tight text-[#FAFAFA] sm:text-3xl">
            {project.title}
          </h1>
          <div className="mt-1.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[#A1A1AA] tabular-nums">
            <span className="font-medium text-[#A3E635]">{project.domain}</span>
            <span aria-hidden="true" className="text-[#3F3F46]">·</span>
            <span>{project.difficulty}</span>
            <span aria-hidden="true" className="text-[#3F3F46]">·</span>
            <span className={completed ? 'text-[#34D399]' : unlocked ? 'text-[#FAFAFA]' : 'text-[#FBBF24]'}>
              {completed ? 'Completed & Verified' : unlocked ? 'Full Access Unlocked' : 'Preview Mode (Module 1 Free)'}
            </span>
          </div>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-end lg:min-w-[440px]">
          <div className="min-w-[160px] flex-1">
            <div className="flex justify-between gap-2 text-xs tabular-nums whitespace-nowrap">
              <span className="text-[#A1A1AA]">Study progress</span>
              <span className="font-mono text-[#FAFAFA]">
                {progress.completed}/{progress.total} · {progress.percent}%
              </span>
            </div>
            <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-[#18181B]">
              <motion.div
                initial={false}
                animate={{ width: `${progress.percent}%` }}
                transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
                className={`h-full rounded-full ${completed ? 'bg-[#34D399]' : 'bg-[#A3E635]'}`}
              />
            </div>
          </div>

          <button
            type="button"
            onClick={() => setDownloadOpen(true)}
            className="inline-flex items-center justify-center gap-1.5 rounded-md border border-[#27272A] bg-[#111113] px-3.5 py-2.5 text-xs font-medium text-[#FAFAFA] transition-colors hover:border-[#A3E635]/50 hover:text-[#A3E635] whitespace-nowrap shrink-0"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Download Kit</span>
          </button>

          {!unlocked && (
            <button
              type="button"
              onClick={() => setCheckoutOpen(true)}
              className="rounded-md bg-[#A3E635] px-4 py-2.5 text-xs font-semibold text-[#09090B] transition-colors hover:bg-[#BEF264] whitespace-nowrap shrink-0"
            >
              Unlock Full — ₹99
            </button>
          )}
        </div>
      </div>

      {/* Workspace Tabs */}
      <div className="mt-6 flex flex-wrap items-center gap-2 border-b border-[#27272A]">
        {(
          [
            { id: 'study', label: 'Study Material', icon: BookOpen, locked: false },
            {
              id: 'submit',
              label: 'Project Milestones & GitHub Submission',
              icon: GitBranch,
              locked: !submitTabUnlocked,
            },
          ] as const
        ).map((tab) => {
          const active = activeTab === tab.id;
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`relative flex items-center gap-2 px-4 py-3 text-sm font-medium transition-colors whitespace-nowrap ${
                active ? 'text-[#FAFAFA]' : 'text-[#71717A] hover:text-[#FAFAFA]'
              }`}
            >
              <Icon className="h-4 w-4" />
              <span>{tab.label}</span>
              {tab.locked && <Lock className="h-3.5 w-3.5 text-[#71717A]" />}
              {active && (
                <motion.span
                  layoutId="workspace-active-tab"
                  transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                  className="absolute bottom-0 left-0 right-0 h-[2px] bg-[#A3E635]"
                />
              )}
            </button>
          );
        })}
      </div>

      {/* Tab Content */}
      <div className="mt-8">
        <AnimatePresence mode="wait">
          {activeTab === 'study' ? (
            <motion.div
              key="study-tab"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.22 }}
              className="grid gap-8 lg:grid-cols-12"
            >
              {/* Left Sidebar — Curriculum */}
              <aside className="lg:col-span-4">
                <div className="sticky top-24 space-y-4">
                  {project.modules.map((mod) => {
                    const modUnlocked = mod.isFreePreview || unlocked;
                    return (
                      <div
                        key={mod.id}
                        className="rounded-xl border border-[#27272A] bg-[#111113] p-4"
                      >
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <span className="font-mono text-[#A3E635] tabular-nums">
                            Module {mod.number}
                          </span>
                          <span className={modUnlocked ? 'text-[#34D399]' : 'text-[#71717A]'}>
                            {mod.isFreePreview ? 'Free Preview' : unlocked ? 'Unlocked' : 'Locked'}
                          </span>
                        </div>
                        <p className="mt-1 font-display text-sm font-semibold text-[#FAFAFA]">
                          {mod.title}
                        </p>

                        <div className="mt-3 space-y-1">
                          {mod.lessons.map((lesson) => {
                            const selected = activeEntry?.lesson.id === lesson.id;
                            const done = enrollment.completedLessonIds.includes(lesson.id);
                            return (
                              <button
                                key={lesson.id}
                                type="button"
                                onClick={() => setSelectedLessonId(lesson.id)}
                                className={`flex w-full items-center justify-between gap-2 rounded-md px-3 py-2 text-left text-xs transition-colors ${
                                  selected
                                    ? 'bg-[#18181B] text-[#FAFAFA] ring-1 ring-[#3F3F46]'
                                    : 'text-[#A1A1AA] hover:bg-[#18181B]/60 hover:text-[#FAFAFA]'
                                }`}
                              >
                                <span className="flex items-center gap-2 min-w-0">
                                  {done ? (
                                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#34D399]" />
                                  ) : modUnlocked ? (
                                    <BookOpen className="h-3.5 w-3.5 shrink-0 text-[#71717A]" />
                                  ) : (
                                    <Lock className="h-3.5 w-3.5 shrink-0 text-[#71717A]" />
                                  )}
                                  <span className="truncate">{lesson.title}</span>
                                </span>
                                <span className="font-mono text-[11px] text-[#71717A] tabular-nums shrink-0">
                                  {lesson.durationMinutes}m
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}

                  {unlocked && !allLessonsDone && (
                    <button
                      type="button"
                      onClick={() => completeAllLessonsForProject(project.slug)}
                      className="w-full rounded-md border border-[#27272A] bg-[#111113] px-4 py-2.5 text-xs font-medium text-[#A1A1AA] transition-colors hover:border-[#A3E635]/60 hover:text-[#FAFAFA]"
                    >
                      Quick-complete all lessons (demo testing)
                    </button>
                  )}
                </div>
              </aside>

              {/* Right Content — Markdown Reader */}
              <article className="lg:col-span-8">
                {activeEntry && (
                  <div className="rounded-2xl border border-[#27272A] bg-[#111113] p-6 sm:p-8">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-[#A1A1AA] tabular-nums">
                      <span className="font-mono text-[#A3E635]">
                        Module {activeEntry.module.number}
                      </span>
                      <span aria-hidden="true" className="text-[#3F3F46]">·</span>
                      <span>{activeEntry.lesson.durationMinutes} min read</span>
                      {activeEntry.module.isFreePreview && (
                        <>
                          <span aria-hidden="true" className="text-[#3F3F46]">·</span>
                          <span className="text-[#34D399]">Free Preview</span>
                        </>
                      )}
                    </div>

                    <h2 className="mt-2 font-display text-2xl font-bold tracking-tight text-[#FAFAFA]">
                      {activeEntry.lesson.title}
                    </h2>
                    <p className="mt-2 text-sm leading-relaxed text-[#A1A1AA]">
                      {activeEntry.lesson.summary}
                    </p>

                    {!isActiveLessonAccessible ? (
                      <div className="mt-8 rounded-xl border border-[#27272A] bg-[#09090B] p-8 text-center">
                        <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-[#18181B] text-[#A3E635]">
                          <Lock className="h-5 w-5" />
                        </div>
                        <h3 className="mt-4 font-display text-lg font-bold text-[#FAFAFA]">
                          Unlock Module {activeEntry.module.number} and all remaining lessons
                        </h3>
                        <p className="mx-auto mt-2 max-w-md text-sm text-[#A1A1AA]">
                          Module 1 is completely free to evaluate. Unlock the full project workspace, remaining architecture guides, milestone verification, and certificate eligibility for ₹99.
                        </p>
                        <button
                          type="button"
                          onClick={() => setCheckoutOpen(true)}
                          className="mt-6 inline-flex items-center gap-2 rounded-md bg-[#A3E635] px-5 py-2.5 text-sm font-semibold text-[#09090B] hover:bg-[#BEF264]"
                        >
                          <span>Unlock Full Project — ₹99</span>
                          <ArrowRight className="h-4 w-4" />
                        </button>
                      </div>
                    ) : (
                      <>
                        <div className="mt-8 space-y-8">
                          {activeEntry.lesson.sections.map((section, sIdx) => {
                            const codeId = `${activeEntry.lesson.id}-${sIdx}`;
                            return (
                              <section key={section.heading}>
                                <h3 className="font-display text-lg font-semibold text-[#FAFAFA]">
                                  {section.heading}
                                </h3>
                                <div className="mt-3 space-y-3 max-w-[70ch] text-[15px] leading-[1.7] text-[#D4D4D8]">
                                  {section.paragraphs.map((p, pIdx) => (
                                    <p key={pIdx}>{p}</p>
                                  ))}
                                </div>

                                {section.bullets && (
                                  <ul className="mt-4 space-y-2 text-sm text-[#A1A1AA]">
                                    {section.bullets.map((b) => (
                                      <li key={b} className="flex items-start gap-2.5">
                                        <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#A3E635]" />
                                        <span>{b}</span>
                                      </li>
                                    ))}
                                  </ul>
                                )}

                                {section.diagram && (
                                  <figure className="mt-5 overflow-hidden rounded-xl border border-[#27272A] bg-[#09090B]">
                                    <figcaption className="border-b border-[#27272A] px-4 py-2 text-xs text-[#71717A]">
                                      {section.diagram.caption}
                                    </figcaption>
                                    <pre className="overflow-x-auto p-4 font-mono text-xs leading-relaxed text-[#A3E635]">
                                      {section.diagram.ascii}
                                    </pre>
                                  </figure>
                                )}

                                {section.codeBlock && (
                                  <div className="mt-5 overflow-hidden rounded-xl border border-[#27272A] bg-[#09090B]">
                                    <div className="flex items-center justify-between border-b border-[#27272A] px-4 py-2">
                                      <span className="font-mono text-xs text-[#A1A1AA]">
                                        {section.codeBlock.filename}{' '}
                                        <span className="text-[#71717A]">
                                          ({section.codeBlock.language})
                                        </span>
                                      </span>
                                      <button
                                        type="button"
                                        onClick={() =>
                                          handleCopyCode(codeId, section.codeBlock!.code)
                                        }
                                        className="inline-flex items-center gap-1.5 text-xs text-[#A1A1AA] transition-colors hover:text-[#FAFAFA]"
                                      >
                                        {copiedCodeId === codeId ? (
                                          <>
                                            <Check className="h-3.5 w-3.5 text-[#34D399]" />
                                            <span className="text-[#34D399]">Copied</span>
                                          </>
                                        ) : (
                                          <>
                                            <Copy className="h-3.5 w-3.5" />
                                            <span>Copy</span>
                                          </>
                                        )}
                                      </button>
                                    </div>
                                    <pre className="overflow-x-auto p-4 font-mono text-xs leading-relaxed text-[#FAFAFA]">
                                      <code>{section.codeBlock.code}</code>
                                    </pre>
                                  </div>
                                )}

                                {section.callout && (
                                  <div className="mt-5 rounded-lg border border-[#27272A] bg-[#18181B]/70 p-4">
                                    <p className="text-xs font-semibold text-[#A3E635]">
                                      {section.callout.label}
                                    </p>
                                    <p className="mt-1 text-sm leading-relaxed text-[#D4D4D8]">
                                      {section.callout.body}
                                    </p>
                                  </div>
                                )}
                              </section>
                            );
                          })}
                        </div>

                        {/* Reader Action Footer */}
                        <div className="mt-10 flex flex-wrap items-center justify-between gap-4 border-t border-[#27272A] pt-6">
                          <button
                            type="button"
                            onClick={handleToggleLesson}
                            className={`inline-flex items-center gap-2 rounded-md px-5 py-2.5 text-sm font-semibold transition-colors ${
                              isActiveLessonDone
                                ? 'border border-[#34D399]/40 bg-[#34D399]/10 text-[#34D399] hover:bg-[#34D399]/20'
                                : 'bg-[#A3E635] text-[#09090B] hover:bg-[#BEF264]'
                            }`}
                          >
                            <CheckCircle2 className="h-4 w-4" />
                            <span>
                              {isActiveLessonDone ? 'Lesson Completed' : 'Mark Lesson Complete'}
                            </span>
                          </button>

                          {nextEntry ? (
                            <button
                              type="button"
                              onClick={() => setSelectedLessonId(nextEntry.lesson.id)}
                              className="inline-flex items-center gap-1.5 rounded-md border border-[#27272A] px-4 py-2.5 text-xs font-medium text-[#FAFAFA] transition-colors hover:bg-[#18181B]"
                            >
                              <span>Next: {nextEntry.lesson.title}</span>
                              <ArrowRight className="h-3.5 w-3.5" />
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setActiveTab('submit')}
                              className="inline-flex items-center gap-1.5 rounded-md border border-[#A3E635]/50 bg-[#A3E635]/10 px-4 py-2.5 text-xs font-semibold text-[#A3E635] hover:bg-[#A3E635]/20"
                            >
                              <span>Go to Milestones & Submit</span>
                              <ArrowRight className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                      </>
                    )}
                  </div>
                )}
              </article>
            </motion.div>
          ) : (
            <motion.div
              key="submit-tab"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.22 }}
            >
              {!submitTabUnlocked ? (
                <div className="mx-auto max-w-2xl rounded-2xl border border-[#27272A] bg-[#111113] p-10 text-center">
                  <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#18181B] text-[#FBBF24]">
                    <Lock className="h-5 w-5" />
                  </div>
                  <h2 className="mt-4 font-display text-xl font-bold text-[#FAFAFA]">
                    Submission workspace is locked
                  </h2>
                  <p className="mt-2 text-sm leading-relaxed text-[#A1A1AA]">
                    {!unlocked
                      ? 'Unlock this project for ₹99 and finish all study lessons before submitting your GitHub repository for verification.'
                      : `Complete all ${progress.total} study lessons (${progress.completed}/${progress.total} finished so far) to unlock milestone evaluation and GitHub submission.`}
                  </p>
                  <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                    {!unlocked ? (
                      <button
                        type="button"
                        onClick={() => setCheckoutOpen(true)}
                        className="rounded-md bg-[#A3E635] px-5 py-2.5 text-sm font-semibold text-[#09090B] hover:bg-[#BEF264]"
                      >
                        Unlock Full Project — ₹99
                      </button>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={() => setActiveTab('study')}
                          className="rounded-md bg-[#A3E635] px-5 py-2.5 text-sm font-semibold text-[#09090B] hover:bg-[#BEF264]"
                        >
                          Continue Study Material
                        </button>
                        <button
                          type="button"
                          onClick={() => completeAllLessonsForProject(project.slug)}
                          className="rounded-md border border-[#27272A] px-4 py-2.5 text-xs font-medium text-[#FAFAFA] hover:bg-[#18181B]"
                        >
                          Mark all lessons complete (demo)
                        </button>
                      </>
                    )}
                  </div>
                </div>
              ) : (
                <div className="grid gap-8 lg:grid-cols-12">
                  {/* Left: Milestones Checklist */}
                  <div className="lg:col-span-6">
                    <div className="rounded-2xl border border-[#27272A] bg-[#111113] p-6">
                      <div className="flex items-center justify-between">
                        <div>
                          <h2 className="font-display text-lg font-bold text-[#FAFAFA]">
                            Required Milestones
                          </h2>
                          <p className="mt-1 text-xs text-[#A1A1AA]">
                            Confirm every engineering deliverable is committed in your public repo.
                          </p>
                        </div>
                        <span className="font-mono text-xs text-[#A3E635] tabular-nums">
                          {enrollment.checkedMilestoneIds.length}/{project.milestones.length}
                        </span>
                      </div>

                      <div className="mt-5 space-y-3">
                        {project.milestones.map((ms) => {
                          const checked = enrollment.checkedMilestoneIds.includes(ms.id);
                          return (
                            <label
                              key={ms.id}
                              className={`flex cursor-pointer items-start gap-3 rounded-xl border p-4 transition-colors ${
                                checked
                                  ? 'border-[#34D399]/50 bg-[#34D399]/5'
                                  : 'border-[#27272A] bg-[#09090B] hover:border-[#3F3F46]'
                              }`}
                            >
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={() => toggleMilestone(project.slug, ms.id)}
                                className="mt-1 h-4 w-4 accent-[#A3E635]"
                              />
                              <div className="min-w-0 flex-1">
                                <p className="text-sm font-medium text-[#FAFAFA]">{ms.title}</p>
                                <p className="mt-1 text-xs leading-relaxed text-[#A1A1AA]">
                                  {ms.description}
                                </p>
                                <p className="mt-2 font-mono text-[11px] text-[#71717A]">
                                  Files: {ms.expectedArtifacts.join(', ')}
                                </p>
                              </div>
                            </label>
                          );
                        })}
                      </div>
                    </div>
                  </div>

                  {/* Right: GitHub Submission & Verification */}
                  <div className="lg:col-span-6 space-y-6">
                    <div className="rounded-2xl border border-[#27272A] bg-[#111113] p-6">
                      <h2 className="font-display text-lg font-bold text-[#FAFAFA]">
                        Submit GitHub Repository
                      </h2>
                      <p className="mt-1 text-xs text-[#A1A1AA]">
                        Our simulated validator parses your repository URL, verifies commit activity, README/folder layout, and milestone readiness instantly.
                      </p>

                      <form onSubmit={handleVerifySubmit} className="mt-5 space-y-4">
                        <div>
                          <label className="block text-xs font-medium text-[#A1A1AA]">
                            Public GitHub Repository URL *
                          </label>
                          <input
                            type="url"
                            required
                            value={githubUrl}
                            onChange={(e) => setGithubUrl(e.target.value)}
                            placeholder={`https://github.com/username/${project.slug}`}
                            className="mt-1.5 w-full rounded-md border border-[#27272A] bg-[#09090B] px-3.5 py-2.5 font-mono text-xs text-[#FAFAFA] outline-none transition-colors focus:border-[#A3E635]"
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-medium text-[#A1A1AA]">
                            Live Demo URL (optional)
                          </label>
                          <input
                            type="url"
                            value={liveDemoUrl}
                            onChange={(e) => setLiveDemoUrl(e.target.value)}
                            placeholder="https://your-project.vercel.app"
                            className="mt-1.5 w-full rounded-md border border-[#27272A] bg-[#09090B] px-3.5 py-2.5 font-mono text-xs text-[#FAFAFA] outline-none transition-colors focus:border-[#A3E635]"
                          />
                        </div>

                        {submitError && (
                          <p className="text-xs font-medium text-[#FB7181]">{submitError}</p>
                        )}

                        <button
                          type="submit"
                          disabled={verifying}
                          className="flex w-full items-center justify-center gap-2 rounded-md bg-[#A3E635] px-4 py-3 text-sm font-semibold text-[#09090B] transition-colors hover:bg-[#BEF264] disabled:opacity-60"
                        >
                          {verifying ? (
                            <>
                              <Loader2 className="h-4 w-4 animate-spin" />
                              <span>Verifying repository…</span>
                            </>
                          ) : (
                            <>
                              <ShieldCheck className="h-4 w-4" />
                              <span>
                                {completed ? 'Re-Verify & Issue Updated Note' : 'Verify GitHub Repo & Submit'}
                              </span>
                            </>
                          )}
                        </button>
                      </form>

                      {verifying && (
                        <div className="mt-5 space-y-2 rounded-xl border border-[#27272A] bg-[#09090B] p-4">
                          {VERIFY_LABELS.map((label, idx) => {
                            const done = verificationStep > idx + 1;
                            const active = verificationStep === idx + 1;
                            return (
                              <div key={label} className="flex items-center gap-2.5 text-xs">
                                {done ? (
                                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#34D399]" />
                                ) : active ? (
                                  <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin text-[#A3E635]" />
                                ) : (
                                  <span className="h-3.5 w-3.5 shrink-0 rounded-full border border-[#3F3F46]" />
                                )}
                                <span className={done || active ? 'text-[#FAFAFA]' : 'text-[#71717A]'}>
                                  {label}
                                </span>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>

                    {/* Verification Report Card */}
                    {completed && enrollment.verificationReport && enrollment.certificateId && (
                      <motion.div
                        initial={{ opacity: 0, y: 12 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="rounded-2xl border border-[#34D399]/40 bg-[#111113] p-6"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <p className="text-xs font-semibold text-[#34D399]">
                              Verification Passed
                            </p>
                            <h3 className="mt-1 font-display text-lg font-bold text-[#FAFAFA]">
                              Completion Note Ready
                            </h3>
                            <p className="mt-1 font-mono text-xs text-[#A1A1AA]">
                              ID: {enrollment.certificateId}
                            </p>
                          </div>
                          <ClipboardCheck className="h-6 w-6 text-[#34D399]" />
                        </div>

                        <div className="mt-4 space-y-2 border-t border-[#27272A] pt-4">
                          {enrollment.verificationReport.checks.map((c) => (
                            <div key={c.id} className="flex items-start gap-2.5 text-xs">
                              <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#34D399]" />
                              <div>
                                <span className="font-medium text-[#FAFAFA]">{c.label}</span>
                                <span className="block text-[#71717A]">{c.detail}</span>
                              </div>
                            </div>
                          ))}
                        </div>

                        <div className="mt-5 flex flex-wrap items-center gap-3">
                          <Link
                            to={`/certificate/${enrollment.certificateId}`}
                            className="inline-flex items-center gap-2 rounded-md bg-[#34D399] px-4 py-2.5 text-xs font-semibold text-[#09090B] hover:bg-[#6EE7B7]"
                          >
                            <Award className="h-4 w-4" />
                            <span>View Official Completion Note</span>
                          </Link>
                          {enrollment.githubUrl && (
                            <a
                              href={enrollment.githubUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1.5 text-xs text-[#A1A1AA] hover:text-[#FAFAFA]"
                            >
                              <span>Open repo</span>
                              <ExternalLink className="h-3.5 w-3.5" />
                            </a>
                          )}
                        </div>
                      </motion.div>
                    )}
                  </div>
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <CheckoutModal
        project={project}
        open={checkoutOpen}
        onClose={() => setCheckoutOpen(false)}
        onUnlocked={() => setCheckoutOpen(false)}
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
