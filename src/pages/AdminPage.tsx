import { AnimatePresence, motion } from 'framer-motion';
import {
  Award,
  BookOpen,
  Check,
  Download,
  ExternalLink,
  Eye,
  EyeOff,
  GitBranch,
  Layers,
  LayoutDashboard,
  Pencil,
  Plus,
  Receipt,
  Search,
  Trash2,
  Unlock,
  X,
} from 'lucide-react';
import React, { useMemo, useState } from 'react';
import { useSkillenv } from '../context/SkillenvContext';
import {
  BACKEND_IMAGE,
  DATA_AI_IMAGE,
  FRONTEND_IMAGE,
  FULLSTACK_IMAGE,
} from '../data/projectsPart1';
import { Link } from '../lib/router';
import { formatDateShort, slugifyTitle } from '../services/skillenvService';
import type {
  DifficultyLevel,
  Lesson,
  Project,
  ProjectDomain,
} from '../types/skillenv';

type AdminTab = 'overview' | 'projects' | 'content' | 'enrollments' | 'certificates';

const DOMAIN_OPTIONS: ProjectDomain[] = ['Full-Stack', 'Backend', 'Frontend', 'Data/AI'];
const DIFFICULTY_OPTIONS: DifficultyLevel[] = ['Beginner', 'Intermediate', 'Advanced'];

const COVER_OPTIONS: { label: string; domain: ProjectDomain; url: string }[] = [
  { label: 'Backend Modules', domain: 'Backend', url: BACKEND_IMAGE },
  { label: 'Full-Stack Glass Layers', domain: 'Full-Stack', url: FULLSTACK_IMAGE },
  { label: 'Frontend Grid Planes', domain: 'Frontend', url: FRONTEND_IMAGE },
  { label: 'Data/AI Vector Lattice', domain: 'Data/AI', url: DATA_AI_IMAGE },
];

export function AdminPage() {
  const {
    state,
    projects,
    addProject,
    updateProject,
    deleteProject,
    addModuleToProject,
    deleteModuleFromProject,
    addLessonToModule,
    deleteLessonFromModule,
    addMilestoneToProject,
    deleteMilestoneFromProject,
    grantEnrollmentAccess,
    revokeEnrollmentAccess,
    issueManualCertificate,
    revokeCertificate,
    pushToast,
  } = useSkillenv();

  const [tab, setTab] = useState<AdminTab>('overview');
  const [projectSearch, setProjectSearch] = useState('');
  const [selectedSlug, setSelectedSlug] = useState<string>(() => projects[0]?.slug ?? '');
  const [confirmDeleteSlug, setConfirmDeleteSlug] = useState<string | null>(null);
  const [confirmRevokeCertId, setConfirmRevokeCertId] = useState<string | null>(null);

  // Project create/edit modal state
  const [projectModalOpen, setProjectModalOpen] = useState(false);
  const [editingSlug, setEditingSlug] = useState<string | null>(null);
  const [formTitle, setFormTitle] = useState('');
  const [formShortTitle, setFormShortTitle] = useState('');
  const [formDomain, setFormDomain] = useState<ProjectDomain>('Full-Stack');
  const [formDifficulty, setFormDifficulty] = useState<DifficultyLevel>('Intermediate');
  const [formDuration, setFormDuration] = useState('4 Weeks');
  const [formPrice, setFormPrice] = useState('99');
  const [formTech, setFormTech] = useState('React, TypeScript, Spring Boot, PostgreSQL');
  const [formSummary, setFormSummary] = useState('');
  const [formProblem, setFormProblem] = useState('');
  const [formSkills, setFormSkills] = useState('System design\nREST API architecture\nAutomated testing');
  const [formTree, setFormTree] = useState('project-root/\n├── README.md\n├── src/\n└── tests/');
  const [formCover, setFormCover] = useState(FULLSTACK_IMAGE);

  // Content builder state
  const [newModTitle, setNewModTitle] = useState('');
  const [newModDesc, setNewModDesc] = useState('');
  const [newModFree, setNewModFree] = useState(false);

  const [targetModuleId, setTargetModuleId] = useState<string>('');
  const [newLessonTitle, setNewLessonTitle] = useState('');
  const [newLessonMinutes, setNewLessonMinutes] = useState('12');
  const [newLessonSummary, setNewLessonSummary] = useState('');
  const [newLessonBody, setNewLessonBody] = useState('');
  const [newLessonCodeFile, setNewLessonCodeFile] = useState('');
  const [newLessonCodeLang, setNewLessonCodeLang] = useState('typescript');
  const [newLessonCode, setNewLessonCode] = useState('');

  const [newMsTitle, setNewMsTitle] = useState('');
  const [newMsDesc, setNewMsDesc] = useState('');
  const [newMsArtifacts, setNewMsArtifacts] = useState('README.md, src/index.ts');

  // Certificate manual issue modal
  const [certModalOpen, setCertModalOpen] = useState(false);
  const [certStudentName, setCertStudentName] = useState(state.profile.fullName);
  const [certProjectSlug, setCertProjectSlug] = useState(projects[0]?.slug ?? '');
  const [certGithubUrl, setCertGithubUrl] = useState(`https://github.com/${state.profile.githubUsername}/skillenv-project`);
  const [certCommits, setCertCommits] = useState('16');

  const selectedProject = useMemo(
    () => projects.find((p) => p.slug === selectedSlug) ?? projects[0],
    [projects, selectedSlug]
  );

  const totalLessons = useMemo(
    () => projects.reduce((sum, p) => sum + p.modules.reduce((ms, m) => ms + m.lessons.length, 0), 0),
    [projects]
  );
  const totalModules = useMemo(
    () => projects.reduce((sum, p) => sum + p.modules.length, 0),
    [projects]
  );
  const publishedCount = projects.filter((p) => p.published !== false).length;
  const totalRevenue = state.receipts.reduce((sum, r) => sum + r.amountInr, 0);
  const unlockedEnrollments = Object.values(state.enrollments).filter(
    (e) => e.status === 'UNLOCKED' || e.status === 'COMPLETED'
  ).length;
  const certList = Object.values(state.certificates);

  const filteredProjects = useMemo(() => {
    const q = projectSearch.trim().toLowerCase();
    if (!q) return projects;
    return projects.filter((p) =>
      `${p.title} ${p.domain} ${p.techStack.join(' ')} ${p.difficulty}`.toLowerCase().includes(q)
    );
  }, [projectSearch, projects]);

  const domainCounts = useMemo(
    () =>
      DOMAIN_OPTIONS.map((domain) => ({
        domain,
        count: projects.filter((p) => p.domain === domain).length,
      })),
    [projects]
  );

  const openCreateModal = () => {
    setEditingSlug(null);
    setFormTitle('');
    setFormShortTitle('');
    setFormDomain('Full-Stack');
    setFormDifficulty('Intermediate');
    setFormDuration('4 Weeks');
    setFormPrice('99');
    setFormTech('React, TypeScript, Spring Boot, PostgreSQL');
    setFormSummary('');
    setFormProblem('');
    setFormSkills('System architecture\nAPI design & validation\nAutomated testing');
    setFormTree('project-root/\n├── README.md\n├── api/\n└── web/');
    setFormCover(FULLSTACK_IMAGE);
    setProjectModalOpen(true);
  };

  const openEditModal = (project: Project) => {
    setEditingSlug(project.slug);
    setFormTitle(project.title);
    setFormShortTitle(project.shortTitle);
    setFormDomain(project.domain);
    setFormDifficulty(project.difficulty);
    setFormDuration(project.duration);
    setFormPrice(String(project.priceInr));
    setFormTech(project.techStack.join(', '));
    setFormSummary(project.summary);
    setFormProblem(project.problemStatement);
    setFormSkills(project.skillsGained.join('\n'));
    setFormTree(project.expectedRepoTree);
    setFormCover(project.coverImage);
    setProjectModalOpen(true);
  };

  const handleSaveProject = (e: React.FormEvent) => {
    e.preventDefault();
    const title = formTitle.trim();
    if (!title) return;

    const stack = formTech
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const skills = formSkills
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean);
    const priceNum = Math.max(0, Number.parseInt(formPrice, 10) || 99);

    if (editingSlug) {
      updateProject(editingSlug, {
        title,
        shortTitle: formShortTitle.trim() || title,
        domain: formDomain,
        difficulty: formDifficulty,
        duration: formDuration.trim() || '4 Weeks',
        priceInr: priceNum,
        techStack: stack.length ? stack : ['TypeScript'],
        summary: formSummary.trim(),
        problemStatement: formProblem.trim() || formSummary.trim(),
        skillsGained: skills.length ? skills : ['Production software delivery'],
        expectedRepoTree: formTree.trim(),
        coverImage: formCover,
      });
    } else {
      const baseSlug = slugifyTitle(title) || `project-${Date.now()}`;
      const slug = projects.some((p) => p.slug === baseSlug)
        ? `${baseSlug}-${Math.floor(10 + Math.random() * 89)}`
        : baseSlug;

      const created: Project = {
        slug,
        title,
        shortTitle: formShortTitle.trim() || title,
        domain: formDomain,
        difficulty: formDifficulty,
        duration: formDuration.trim() || '4 Weeks',
        priceInr: priceNum,
        enrolledCount: 1,
        techStack: stack.length ? stack : ['TypeScript'],
        summary: formSummary.trim() || 'Hands-on industry internship project with structured modules and GitHub verification.',
        problemStatement:
          formProblem.trim() ||
          formSummary.trim() ||
          'Design, implement, and verify a production-ready system end to end.',
        skillsGained: skills.length ? skills : ['Production architecture', 'Testing & README documentation'],
        expectedRepoTree: formTree.trim() || `${slug}/\n├── README.md\n└── src/`,
        coverImage: formCover,
        coverAlt: `${title} minimalist dark architectural render`,
        imageVariant: 'standard',
        published: true,
        modules: [
          {
            id: `${slug}-m1`,
            number: 1,
            title: 'Architecture & Project Setup',
            description: 'Starter architecture notes and local environment setup.',
            isFreePreview: true,
            lessons: [
              {
                id: `${slug}-m1-l1`,
                title: 'Project Blueprint & Requirements',
                durationMinutes: 12,
                summary: 'Review core requirements, domain boundaries, and repository setup before coding.',
                sections: [
                  {
                    heading: 'Getting Started',
                    paragraphs: [
                      formSummary.trim() || 'Start by initializing your Git repository, environment config, and README outline.',
                    ],
                  },
                ],
              },
            ],
          },
        ],
        milestones: [
          {
            id: `${slug}-ms1`,
            title: 'Core Implementation & Repository Setup',
            description: 'Commit working core implementation with clear setup instructions in README.md.',
            expectedArtifacts: ['README.md', 'src/'],
          },
        ],
      };

      addProject(created);
      setSelectedSlug(created.slug);
    }

    setProjectModalOpen(false);
  };

  const handleAddModule = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProject || !newModTitle.trim()) return;
    const modId = `${selectedProject.slug}-m-${Date.now()}`;
    addModuleToProject(selectedProject.slug, {
      id: modId,
      number: selectedProject.modules.length + 1,
      title: newModTitle.trim(),
      description: newModDesc.trim() || 'Structured module guide.',
      isFreePreview: newModFree,
      lessons: [],
    });
    setTargetModuleId(modId);
    setNewModTitle('');
    setNewModDesc('');
    setNewModFree(false);
  };

  const handleAddLesson = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProject || !newLessonTitle.trim()) return;
    const modId = targetModuleId || selectedProject.modules[0]?.id;
    if (!modId) return;

    const lesson: Lesson = {
      id: `${modId}-l-${Date.now()}`,
      title: newLessonTitle.trim(),
      durationMinutes: Math.max(1, Number.parseInt(newLessonMinutes, 10) || 12),
      summary: newLessonSummary.trim() || 'Key engineering concept and practical implementation notes.',
      sections: [
        {
          heading: 'Core Concept & Guide',
          paragraphs: (newLessonBody.trim() || newLessonSummary.trim() || 'Detailed walkthrough for this lesson.')
            .split('\n\n')
            .filter(Boolean),
          codeBlock: newLessonCode.trim()
            ? {
                filename: newLessonCodeFile.trim() || 'snippet.ts',
                language: newLessonCodeLang.trim() || 'typescript',
                code: newLessonCode.trim(),
              }
            : undefined,
        },
      ],
    };

    addLessonToModule(selectedProject.slug, modId, lesson);
    setNewLessonTitle('');
    setNewLessonMinutes('12');
    setNewLessonSummary('');
    setNewLessonBody('');
    setNewLessonCodeFile('');
    setNewLessonCode('');
  };

  const handleAddMilestone = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProject || !newMsTitle.trim()) return;
    addMilestoneToProject(selectedProject.slug, {
      id: `${selectedProject.slug}-ms-${Date.now()}`,
      title: newMsTitle.trim(),
      description: newMsDesc.trim() || 'Complete and commit this deliverable to your public GitHub repository.',
      expectedArtifacts: newMsArtifacts
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
    });
    setNewMsTitle('');
    setNewMsDesc('');
    setNewMsArtifacts('README.md, src/');
  };

  const handleExportReceiptsCsv = () => {
    if (state.receipts.length === 0) {
      pushToast({ title: 'No receipts to export yet', tone: 'neutral' });
      return;
    }
    const header = ['Receipt ID', 'Project', 'Method', 'Amount (INR)', 'Status', 'Paid At', 'Reference'];
    const rows = state.receipts.map((r) => [
      r.receiptId,
      `"${r.projectTitle.replace(/"/g, '""')}"`,
      r.method,
      String(r.amountInr),
      r.status,
      r.paidAt,
      r.referenceCode,
    ]);
    const csv = [header.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', 'skillenv-receipts.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    pushToast({ title: 'Exported receipts CSV', tone: 'lime' });
  };

  const handleIssueCert = (e: React.FormEvent) => {
    e.preventDefault();
    if (!certProjectSlug || !certGithubUrl.trim()) return;
    issueManualCertificate({
      projectSlug: certProjectSlug,
      studentName: certStudentName,
      githubUrl: certGithubUrl,
      commitCount: Math.max(1, Number.parseInt(certCommits, 10) || 14),
    });
    setCertModalOpen(false);
  };

  const TABS: { id: AdminTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'projects', label: 'Projects', icon: Layers },
    { id: 'content', label: 'Content Builder', icon: BookOpen },
    { id: 'enrollments', label: 'Enrollments & Revenue', icon: Receipt },
    { id: 'certificates', label: 'Certificates', icon: Award },
  ];

  return (
    <div className="mx-auto max-w-6xl px-6 py-10">
      {/* Admin Header */}
      <div className="flex flex-col gap-5 border-b border-[#27272A] pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-medium text-[#A3E635]">Skillenv Admin Console</p>
          <h1 className="mt-2 font-display text-3xl font-bold tracking-tight text-[#FAFAFA]">
            Manage projects, content, access & certificates
          </h1>
          <p className="mt-1.5 text-sm text-[#A1A1AA]">
            All updates sync immediately across the public catalog, student dashboard, and learning workspace.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center justify-center gap-2 rounded-md bg-[#A3E635] px-4 py-2.5 text-xs font-semibold text-[#09090B] transition-colors hover:bg-[#BEF264] whitespace-nowrap shrink-0"
        >
          <Plus className="h-4 w-4" />
          <span>Add New Project</span>
        </button>
      </div>

      {/* Tabs */}
      <div className="mt-6 flex items-center gap-1 overflow-x-auto border-b border-[#27272A]">
        {TABS.map(({ id, label, icon: Icon }) => {
          const active = tab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`relative flex items-center gap-2 px-4 py-3 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                active ? 'text-[#FAFAFA]' : 'text-[#71717A] hover:text-[#FAFAFA]'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              <span>{label}</span>
              {active && (
                <motion.span
                  layoutId="admin-active-tab"
                  transition={{ type: 'spring', stiffness: 440, damping: 34 }}
                  className="absolute bottom-0 left-0 right-0 h-[2px] bg-[#A3E635]"
                />
              )}
            </button>
          );
        })}
      </div>

      {/* Tab Views */}
      <div className="mt-8">
        <AnimatePresence mode="wait">
          {tab === 'overview' && (
            <motion.div
              key="admin-overview"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="space-y-8"
            >
              {/* KPI Strip */}
              <div className="grid grid-cols-2 gap-4 lg:grid-cols-5 tabular-nums">
                <div className="rounded-xl border border-[#27272A] bg-[#111113] p-5">
                  <p className="text-xs text-[#A1A1AA]">Total projects</p>
                  <p className="mt-2 font-mono text-2xl font-semibold text-[#FAFAFA]">{projects.length}</p>
                  <p className="mt-1 text-[11px] text-[#71717A]">{publishedCount} published</p>
                </div>
                <div className="rounded-xl border border-[#27272A] bg-[#111113] p-5">
                  <p className="text-xs text-[#A1A1AA]">Modules & lessons</p>
                  <p className="mt-2 font-mono text-2xl font-semibold text-[#FAFAFA]">{totalLessons}</p>
                  <p className="mt-1 text-[11px] text-[#71717A]">{totalModules} modules</p>
                </div>
                <div className="rounded-xl border border-[#27272A] bg-[#111113] p-5">
                  <p className="text-xs text-[#A1A1AA]">Simulated revenue</p>
                  <p className="mt-2 font-mono text-2xl font-semibold text-[#A3E635]">₹{totalRevenue}</p>
                  <p className="mt-1 text-[11px] text-[#71717A]">{state.receipts.length} receipts</p>
                </div>
                <div className="rounded-xl border border-[#27272A] bg-[#111113] p-5">
                  <p className="text-xs text-[#A1A1AA]">Active unlocks</p>
                  <p className="mt-2 font-mono text-2xl font-semibold text-[#34D399]">{unlockedEnrollments}</p>
                  <p className="mt-1 text-[11px] text-[#71717A]">Student dashboard access</p>
                </div>
                <div className="rounded-xl border border-[#27272A] bg-[#111113] p-5">
                  <p className="text-xs text-[#A1A1AA]">Certificates issued</p>
                  <p className="mt-2 font-mono text-2xl font-semibold text-[#FAFAFA]">{certList.length}</p>
                  <p className="mt-1 text-[11px] text-[#71717A]">Verifiable IDs</p>
                </div>
              </div>

              {/* Domain Mix + Quick Admin Actions */}
              <div className="grid gap-6 lg:grid-cols-12">
                <div className="rounded-xl border border-[#27272A] bg-[#111113] p-6 lg:col-span-7">
                  <h2 className="font-display text-base font-semibold text-[#FAFAFA]">
                    Catalog coverage by domain
                  </h2>
                  <div className="mt-5 space-y-4">
                    {domainCounts.map(({ domain, count }) => {
                      const pct = projects.length > 0 ? Math.round((count / projects.length) * 100) : 0;
                      return (
                        <div key={domain}>
                          <div className="flex justify-between text-xs tabular-nums">
                            <span className="text-[#FAFAFA]">{domain}</span>
                            <span className="font-mono text-[#A1A1AA]">
                              {count} project{count === 1 ? '' : 's'} · {pct}%
                            </span>
                          </div>
                          <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-[#18181B]">
                            <motion.div
                              initial={{ width: 0 }}
                              animate={{ width: `${pct}%` }}
                              transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
                              className="h-full rounded-full bg-[#A3E635]"
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="rounded-xl border border-[#27272A] bg-[#111113] p-6 lg:col-span-5">
                  <h2 className="font-display text-base font-semibold text-[#FAFAFA]">
                    Quick management actions
                  </h2>
                  <div className="mt-4 space-y-2.5">
                    <button
                      type="button"
                      onClick={openCreateModal}
                      className="flex w-full items-center justify-between rounded-lg border border-[#27272A] bg-[#09090B] px-4 py-3 text-left text-xs font-medium text-[#FAFAFA] transition-colors hover:border-[#A3E635]/60"
                    >
                      <span>Create a new internship project</span>
                      <Plus className="h-4 w-4 text-[#A3E635]" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setTab('content')}
                      className="flex w-full items-center justify-between rounded-lg border border-[#27272A] bg-[#09090B] px-4 py-3 text-left text-xs font-medium text-[#FAFAFA] transition-colors hover:border-[#A3E635]/60"
                    >
                      <span>Add modules, lessons & code blocks</span>
                      <BookOpen className="h-4 w-4 text-[#A3E635]" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setTab('enrollments')}
                      className="flex w-full items-center justify-between rounded-lg border border-[#27272A] bg-[#09090B] px-4 py-3 text-left text-xs font-medium text-[#FAFAFA] transition-colors hover:border-[#A3E635]/60"
                    >
                      <span>Grant student access or export receipts</span>
                      <Unlock className="h-4 w-4 text-[#34D399]" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setCertStudentName(state.profile.fullName);
                        setCertProjectSlug(projects[0]?.slug ?? '');
                        setCertModalOpen(true);
                      }}
                      className="flex w-full items-center justify-between rounded-lg border border-[#27272A] bg-[#09090B] px-4 py-3 text-left text-xs font-medium text-[#FAFAFA] transition-colors hover:border-[#A3E635]/60"
                    >
                      <span>Issue a verified Completion Note</span>
                      <Award className="h-4 w-4 text-[#34D399]" />
                    </button>
                  </div>
                </div>
              </div>
            </motion.div>
          )}

          {tab === 'projects' && (
            <motion.div
              key="admin-projects"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="space-y-5"
            >
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="relative max-w-sm flex-1">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#71717A]" />
                  <input
                    type="text"
                    value={projectSearch}
                    onChange={(e) => setProjectSearch(e.target.value)}
                    placeholder="Filter projects by title, domain, stack…"
                    className="w-full rounded-md border border-[#27272A] bg-[#111113] py-2 pl-9 pr-3 text-xs text-[#FAFAFA] outline-none focus:border-[#A3E635]"
                  />
                </div>
                <span className="text-xs text-[#71717A] tabular-nums">
                  {filteredProjects.length} of {projects.length} projects
                </span>
              </div>

              <div className="overflow-x-auto rounded-xl border border-[#27272A] bg-[#111113]">
                <table className="w-full min-w-[760px] border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b border-[#27272A] text-[#71717A]">
                      <th className="px-4 py-3 font-medium">Project</th>
                      <th className="px-4 py-3 font-medium">Domain</th>
                      <th className="px-4 py-3 font-medium">Price</th>
                      <th className="px-4 py-3 font-medium">Curriculum</th>
                      <th className="px-4 py-3 font-medium">Visibility</th>
                      <th className="px-4 py-3 text-right font-medium">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#27272A]/70 tabular-nums">
                    {filteredProjects.map((project) => {
                      const lessonCount = project.modules.reduce((s, m) => s + m.lessons.length, 0);
                      const isPub = project.published !== false;
                      return (
                        <tr key={project.slug} className="hover:bg-[#18181B]/45">
                          <td className="px-4 py-3.5">
                            <p className="font-medium text-[#FAFAFA]">{project.title}</p>
                            <p className="mt-0.5 font-mono text-[11px] text-[#71717A]">
                              /{project.slug} · {project.difficulty}
                            </p>
                          </td>
                          <td className="px-4 py-3.5 text-[#A3E635]">{project.domain}</td>
                          <td className="px-4 py-3.5 font-mono text-[#FAFAFA]">₹{project.priceInr}</td>
                          <td className="px-4 py-3.5 text-[#A1A1AA]">
                            {project.modules.length} mod · {lessonCount} lessons · {project.milestones.length} ms
                          </td>
                          <td className="px-4 py-3.5">
                            <button
                              type="button"
                              onClick={() => updateProject(project.slug, { published: !isPub })}
                              className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-[11px] font-medium ${
                                isPub
                                  ? 'border-[#34D399]/40 bg-[#34D399]/10 text-[#34D399]'
                                  : 'border-[#3F3F46] bg-[#18181B] text-[#A1A1AA]'
                              }`}
                            >
                              {isPub ? <Eye className="h-3 w-3" /> : <EyeOff className="h-3 w-3" />}
                              <span>{isPub ? 'Published' : 'Draft'}</span>
                            </button>
                          </td>
                          <td className="px-4 py-3.5 text-right">
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => {
                                  setSelectedSlug(project.slug);
                                  setTab('content');
                                }}
                                className="rounded-md border border-[#27272A] px-2.5 py-1.5 text-[11px] text-[#FAFAFA] hover:border-[#A3E635]"
                              >
                                Content
                              </button>
                              <button
                                type="button"
                                onClick={() => openEditModal(project)}
                                aria-label={`Edit ${project.title}`}
                                className="rounded-md border border-[#27272A] p-1.5 text-[#A1A1AA] hover:text-[#FAFAFA]"
                              >
                                <Pencil className="h-3.5 w-3.5" />
                              </button>
                              {confirmDeleteSlug === project.slug ? (
                                <button
                                  type="button"
                                  onClick={() => {
                                    deleteProject(project.slug);
                                    setConfirmDeleteSlug(null);
                                  }}
                                  className="rounded-md bg-[#FB7181] px-2.5 py-1.5 text-[11px] font-semibold text-[#09090B]"
                                >
                                  Confirm
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteSlug(project.slug)}
                                  aria-label={`Delete ${project.title}`}
                                  className="rounded-md border border-[#27272A] p-1.5 text-[#A1A1AA] hover:border-[#FB7181]/60 hover:text-[#FB7181]"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </motion.div>
          )}

          {tab === 'content' && (
            <motion.div
              key="admin-content"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="space-y-6"
            >
              {/* Project Selector */}
              <div className="flex flex-col gap-3 rounded-xl border border-[#27272A] bg-[#111113] p-5 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <label className="block text-xs font-medium text-[#A3E635]">
                    Select project to edit curriculum & milestones
                  </label>
                  <select
                    value={selectedProject?.slug ?? ''}
                    onChange={(e) => {
                      setSelectedSlug(e.target.value);
                      setTargetModuleId('');
                    }}
                    className="mt-2 w-full min-w-[260px] rounded-md border border-[#27272A] bg-[#09090B] px-3 py-2 text-sm text-[#FAFAFA] outline-none focus:border-[#A3E635]"
                  >
                    {projects.map((p) => (
                      <option key={p.slug} value={p.slug}>
                        {p.title} ({p.domain})
                      </option>
                    ))}
                  </select>
                </div>

                {selectedProject && (
                  <Link
                    to={`/workspace/${selectedProject.slug}`}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-[#A3E635] hover:underline whitespace-nowrap"
                  >
                    <span>Preview in student workspace</span>
                    <ExternalLink className="h-3.5 w-3.5" />
                  </Link>
                )}
              </div>

              {selectedProject && (
                <div className="grid gap-6 lg:grid-cols-12">
                  {/* Left: Existing Modules & Milestones */}
                  <div className="space-y-5 lg:col-span-7">
                    <h2 className="font-display text-base font-semibold text-[#FAFAFA]">
                      Modules & Lessons ({selectedProject.modules.length})
                    </h2>

                    {selectedProject.modules.map((mod) => (
                      <div
                        key={mod.id}
                        className="rounded-xl border border-[#27272A] bg-[#111113] p-4"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <div className="flex items-center gap-2 text-xs">
                              <span className="font-mono text-[#A3E635]">Module {mod.number}</span>
                              <span className="text-[#71717A]">
                                {mod.isFreePreview ? 'Free preview' : 'Paid unlock'}
                              </span>
                            </div>
                            <h3 className="mt-1 font-display text-sm font-semibold text-[#FAFAFA]">
                              {mod.title}
                            </h3>
                            <p className="mt-0.5 text-xs text-[#A1A1AA]">{mod.description}</p>
                          </div>
                          <button
                            type="button"
                            onClick={() => deleteModuleFromProject(selectedProject.slug, mod.id)}
                            aria-label={`Delete ${mod.title}`}
                            className="rounded-md p-1.5 text-[#71717A] hover:bg-[#18181B] hover:text-[#FB7181]"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>

                        <div className="mt-3 divide-y divide-[#27272A]/70 border-t border-[#27272A]/70">
                          {mod.lessons.length === 0 ? (
                            <p className="py-2.5 text-xs text-[#71717A]">
                              No lessons yet—use the Add Lesson form to populate this module.
                            </p>
                          ) : (
                            mod.lessons.map((lesson) => (
                              <div
                                key={lesson.id}
                                className="flex items-center justify-between gap-3 py-2.5 text-xs"
                              >
                                <div className="min-w-0">
                                  <p className="truncate font-medium text-[#FAFAFA]">{lesson.title}</p>
                                  <p className="font-mono text-[11px] text-[#71717A] tabular-nums">
                                    {lesson.durationMinutes} min · {lesson.sections.length} section(s)
                                  </p>
                                </div>
                                <button
                                  type="button"
                                  onClick={() =>
                                    deleteLessonFromModule(selectedProject.slug, mod.id, lesson.id)
                                  }
                                  className="text-[#71717A] hover:text-[#FB7181]"
                                  aria-label={`Delete ${lesson.title}`}
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            ))
                          )}
                        </div>
                      </div>
                    ))}

                    {/* Milestones list */}
                    <div className="pt-2">
                      <h2 className="font-display text-base font-semibold text-[#FAFAFA]">
                        Engineering Milestones ({selectedProject.milestones.length})
                      </h2>
                      <div className="mt-3 space-y-2.5">
                        {selectedProject.milestones.map((ms, idx) => (
                          <div
                            key={ms.id}
                            className="flex items-start justify-between gap-3 rounded-xl border border-[#27272A] bg-[#111113] p-4 text-xs"
                          >
                            <div>
                              <span className="font-mono text-[#A3E635]">Milestone 0{idx + 1}</span>
                              <p className="mt-1 font-medium text-[#FAFAFA]">{ms.title}</p>
                              <p className="mt-0.5 text-[#A1A1AA]">{ms.description}</p>
                              <p className="mt-1 font-mono text-[11px] text-[#71717A]">
                                {ms.expectedArtifacts.join(', ')}
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() => deleteMilestoneFromProject(selectedProject.slug, ms.id)}
                              className="text-[#71717A] hover:text-[#FB7181]"
                              aria-label={`Delete ${ms.title}`}
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Right: Add Module / Add Lesson / Add Milestone Forms */}
                  <div className="space-y-5 lg:col-span-5">
                    {/* Add Module */}
                    <form
                      onSubmit={handleAddModule}
                      className="rounded-xl border border-[#27272A] bg-[#111113] p-5 space-y-3"
                    >
                      <h3 className="font-display text-sm font-semibold text-[#FAFAFA]">
                        Add Study Module
                      </h3>
                      <input
                        type="text"
                        required
                        value={newModTitle}
                        onChange={(e) => setNewModTitle(e.target.value)}
                        placeholder="Module title (e.g. Caching & Performance)"
                        className="w-full rounded-md border border-[#27272A] bg-[#09090B] px-3 py-2 text-xs text-[#FAFAFA] outline-none focus:border-[#A3E635]"
                      />
                      <input
                        type="text"
                        value={newModDesc}
                        onChange={(e) => setNewModDesc(e.target.value)}
                        placeholder="Short module description"
                        className="w-full rounded-md border border-[#27272A] bg-[#09090B] px-3 py-2 text-xs text-[#FAFAFA] outline-none focus:border-[#A3E635]"
                      />
                      <label className="flex items-center gap-2 text-xs text-[#A1A1AA]">
                        <input
                          type="checkbox"
                          checked={newModFree}
                          onChange={(e) => setNewModFree(e.target.checked)}
                          className="accent-[#A3E635]"
                        />
                        <span>Allow as free preview</span>
                      </label>
                      <button
                        type="submit"
                        className="w-full rounded-md bg-[#A3E635] px-4 py-2 text-xs font-semibold text-[#09090B] hover:bg-[#BEF264]"
                      >
                        Add Module
                      </button>
                    </form>

                    {/* Add Lesson */}
                    <form
                      onSubmit={handleAddLesson}
                      className="rounded-xl border border-[#27272A] bg-[#111113] p-5 space-y-3"
                    >
                      <h3 className="font-display text-sm font-semibold text-[#FAFAFA]">
                        Add Lesson Content
                      </h3>
                      <select
                        value={targetModuleId || selectedProject.modules[0]?.id || ''}
                        onChange={(e) => setTargetModuleId(e.target.value)}
                        className="w-full rounded-md border border-[#27272A] bg-[#09090B] px-3 py-2 text-xs text-[#FAFAFA] outline-none focus:border-[#A3E635]"
                      >
                        {selectedProject.modules.map((m) => (
                          <option key={m.id} value={m.id}>
                            Module {m.number}: {m.title}
                          </option>
                        ))}
                      </select>
                      <div className="grid grid-cols-3 gap-2">
                        <input
                          type="text"
                          required
                          value={newLessonTitle}
                          onChange={(e) => setNewLessonTitle(e.target.value)}
                          placeholder="Lesson title"
                          className="col-span-2 rounded-md border border-[#27272A] bg-[#09090B] px-3 py-2 text-xs text-[#FAFAFA] outline-none focus:border-[#A3E635]"
                        />
                        <input
                          type="number"
                          min={1}
                          value={newLessonMinutes}
                          onChange={(e) => setNewLessonMinutes(e.target.value)}
                          placeholder="Min"
                          className="rounded-md border border-[#27272A] bg-[#09090B] px-3 py-2 font-mono text-xs text-[#FAFAFA] outline-none focus:border-[#A3E635]"
                        />
                      </div>
                      <input
                        type="text"
                        value={newLessonSummary}
                        onChange={(e) => setNewLessonSummary(e.target.value)}
                        placeholder="One-line summary"
                        className="w-full rounded-md border border-[#27272A] bg-[#09090B] px-3 py-2 text-xs text-[#FAFAFA] outline-none focus:border-[#A3E635]"
                      />
                      <textarea
                        rows={3}
                        value={newLessonBody}
                        onChange={(e) => setNewLessonBody(e.target.value)}
                        placeholder="Lesson guide content (separate paragraphs with a blank line)…"
                        className="w-full rounded-md border border-[#27272A] bg-[#09090B] px-3 py-2 text-xs text-[#FAFAFA] outline-none focus:border-[#A3E635]"
                      />
                      <div className="grid grid-cols-2 gap-2">
                        <input
                          type="text"
                          value={newLessonCodeFile}
                          onChange={(e) => setNewLessonCodeFile(e.target.value)}
                          placeholder="Code file (optional)"
                          className="rounded-md border border-[#27272A] bg-[#09090B] px-3 py-2 font-mono text-xs text-[#FAFAFA] outline-none focus:border-[#A3E635]"
                        />
                        <input
                          type="text"
                          value={newLessonCodeLang}
                          onChange={(e) => setNewLessonCodeLang(e.target.value)}
                          placeholder="Language"
                          className="rounded-md border border-[#27272A] bg-[#09090B] px-3 py-2 font-mono text-xs text-[#FAFAFA] outline-none focus:border-[#A3E635]"
                        />
                      </div>
                      <textarea
                        rows={3}
                        value={newLessonCode}
                        onChange={(e) => setNewLessonCode(e.target.value)}
                        placeholder="Optional code snippet…"
                        className="w-full rounded-md border border-[#27272A] bg-[#09090B] px-3 py-2 font-mono text-[11px] text-[#FAFAFA] outline-none focus:border-[#A3E635]"
                      />
                      <button
                        type="submit"
                        className="w-full rounded-md bg-[#A3E635] px-4 py-2 text-xs font-semibold text-[#09090B] hover:bg-[#BEF264]"
                      >
                        Add Lesson
                      </button>
                    </form>

                    {/* Add Milestone */}
                    <form
                      onSubmit={handleAddMilestone}
                      className="rounded-xl border border-[#27272A] bg-[#111113] p-5 space-y-3"
                    >
                      <h3 className="flex items-center gap-1.5 font-display text-sm font-semibold text-[#FAFAFA]">
                        <GitBranch className="h-3.5 w-3.5 text-[#A3E635]" />
                        <span>Add Engineering Milestone</span>
                      </h3>
                      <input
                        type="text"
                        required
                        value={newMsTitle}
                        onChange={(e) => setNewMsTitle(e.target.value)}
                        placeholder="Milestone title"
                        className="w-full rounded-md border border-[#27272A] bg-[#09090B] px-3 py-2 text-xs text-[#FAFAFA] outline-none focus:border-[#A3E635]"
                      />
                      <input
                        type="text"
                        value={newMsDesc}
                        onChange={(e) => setNewMsDesc(e.target.value)}
                        placeholder="Deliverable expectation"
                        className="w-full rounded-md border border-[#27272A] bg-[#09090B] px-3 py-2 text-xs text-[#FAFAFA] outline-none focus:border-[#A3E635]"
                      />
                      <input
                        type="text"
                        value={newMsArtifacts}
                        onChange={(e) => setNewMsArtifacts(e.target.value)}
                        placeholder="Expected files (comma-separated)"
                        className="w-full rounded-md border border-[#27272A] bg-[#09090B] px-3 py-2 font-mono text-xs text-[#FAFAFA] outline-none focus:border-[#A3E635]"
                      />
                      <button
                        type="submit"
                        className="w-full rounded-md border border-[#27272A] bg-[#09090B] px-4 py-2 text-xs font-semibold text-[#FAFAFA] hover:border-[#A3E635]"
                      >
                        Add Milestone
                      </button>
                    </form>
                  </div>
                </div>
              )}
            </motion.div>
          )}

          {tab === 'enrollments' && (
            <motion.div
              key="admin-enrollments"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="space-y-8"
            >
              {/* Student Access Control Table */}
              <div>
                <h2 className="font-display text-lg font-bold text-[#FAFAFA]">
                  Student Access Control ({state.profile.fullName})
                </h2>
                <p className="mt-1 text-xs text-[#A1A1AA]">
                  Grant instant full course unlock to test unlocked content in the Student Dashboard, or revoke back to free preview.
                </p>

                <div className="mt-4 overflow-x-auto rounded-xl border border-[#27272A] bg-[#111113]">
                  <table className="w-full min-w-[640px] border-collapse text-left text-xs">
                    <thead>
                      <tr className="border-b border-[#27272A] text-[#71717A]">
                        <th className="px-4 py-3 font-medium">Project</th>
                        <th className="px-4 py-3 font-medium">Status</th>
                        <th className="px-4 py-3 font-medium">Lessons Done</th>
                        <th className="px-4 py-3 text-right font-medium">Admin Override</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#27272A]/70 tabular-nums">
                      {projects.map((p) => {
                        const enr = state.enrollments[p.slug];
                        const status = enr?.status ?? 'LOCKED';
                        const total = p.modules.reduce((s, m) => s + m.lessons.length, 0);
                        const done = enr?.completedLessonIds.length ?? 0;
                        const unlocked = status === 'UNLOCKED' || status === 'COMPLETED';
                        return (
                          <tr key={p.slug} className="hover:bg-[#18181B]/45">
                            <td className="px-4 py-3 font-medium text-[#FAFAFA]">{p.title}</td>
                            <td className="px-4 py-3">
                              <span
                                className={
                                  status === 'COMPLETED'
                                    ? 'text-[#34D399]'
                                    : status === 'UNLOCKED'
                                    ? 'text-[#A3E635]'
                                    : 'text-[#71717A]'
                                }
                              >
                                {status}
                              </span>
                            </td>
                            <td className="px-4 py-3 font-mono text-[#A1A1AA]">
                              {done}/{total}
                            </td>
                            <td className="px-4 py-3 text-right">
                              {unlocked ? (
                                <button
                                  type="button"
                                  onClick={() => revokeEnrollmentAccess(p.slug)}
                                  className="rounded-md border border-[#27272A] px-3 py-1.5 text-[11px] text-[#A1A1AA] hover:border-[#FB7181]/60 hover:text-[#FB7181]"
                                >
                                  Revoke Access
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => grantEnrollmentAccess(p.slug)}
                                  className="rounded-md bg-[#A3E635] px-3 py-1.5 text-[11px] font-semibold text-[#09090B] hover:bg-[#BEF264]"
                                >
                                  Grant Unlock (₹{p.priceInr})
                                </button>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Payment Receipts Ledger */}
              <div>
                <div className="flex items-center justify-between gap-4">
                  <h2 className="font-display text-lg font-bold text-[#FAFAFA]">
                    Payment Receipts Ledger
                  </h2>
                  <button
                    type="button"
                    onClick={handleExportReceiptsCsv}
                    className="inline-flex items-center gap-1.5 rounded-md border border-[#27272A] bg-[#111113] px-3 py-1.5 text-xs font-medium text-[#FAFAFA] hover:border-[#3F3F46]"
                  >
                    <Download className="h-3.5 w-3.5" />
                    <span>Export CSV</span>
                  </button>
                </div>

                <div className="mt-4 overflow-x-auto rounded-xl border border-[#27272A] bg-[#111113]">
                  <table className="w-full min-w-[640px] border-collapse text-left text-xs">
                    <thead>
                      <tr className="border-b border-[#27272A] text-[#71717A]">
                        <th className="px-4 py-3 font-medium">Receipt ID</th>
                        <th className="px-4 py-3 font-medium">Project</th>
                        <th className="px-4 py-3 font-medium">Method</th>
                        <th className="px-4 py-3 font-medium">Date</th>
                        <th className="px-4 py-3 text-right font-medium">Amount</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#27272A]/70 tabular-nums">
                      {state.receipts.length === 0 ? (
                        <tr>
                          <td colSpan={5} className="px-4 py-8 text-center text-[#71717A]">
                            No receipts yet. Grant unlock above or complete a ₹99 checkout.
                          </td>
                        </tr>
                      ) : (
                        state.receipts.map((r) => (
                          <tr key={r.receiptId}>
                            <td className="px-4 py-3 font-mono text-[#FAFAFA]">{r.receiptId}</td>
                            <td className="px-4 py-3 text-[#D4D4D8]">{r.projectTitle}</td>
                            <td className="px-4 py-3 text-[#A1A1AA]">{r.method}</td>
                            <td className="px-4 py-3 text-[#A1A1AA]">{formatDateShort(r.paidAt)}</td>
                            <td className="px-4 py-3 text-right font-mono text-[#34D399]">
                              ₹{r.amountInr}.00
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </motion.div>
          )}

          {tab === 'certificates' && (
            <motion.div
              key="admin-certs"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="space-y-5"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-display text-lg font-bold text-[#FAFAFA]">
                    Issued Completion Notes
                  </h2>
                  <p className="text-xs text-[#A1A1AA]">
                    Manually issue, inspect, or revoke verifiable SKL-2026 credentials.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setCertStudentName(state.profile.fullName);
                    setCertProjectSlug(projects[0]?.slug ?? '');
                    setCertModalOpen(true);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-md bg-[#A3E635] px-4 py-2 text-xs font-semibold text-[#09090B] hover:bg-[#BEF264]"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Issue Certificate</span>
                </button>
              </div>

              <div className="overflow-x-auto rounded-xl border border-[#27272A] bg-[#111113]">
                <table className="w-full min-w-[700px] border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b border-[#27272A] text-[#71717A]">
                      <th className="px-4 py-3 font-medium">Verification ID</th>
                      <th className="px-4 py-3 font-medium">Student</th>
                      <th className="px-4 py-3 font-medium">Project</th>
                      <th className="px-4 py-3 font-medium">Issued</th>
                      <th className="px-4 py-3 text-right font-medium">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#27272A]/70 tabular-nums">
                    {certList.map((cert) => (
                      <tr key={cert.certificateId} className="hover:bg-[#18181B]/45">
                        <td className="px-4 py-3 font-mono text-[#34D399]">{cert.certificateId}</td>
                        <td className="px-4 py-3 text-[#FAFAFA]">{cert.studentName}</td>
                        <td className="px-4 py-3 text-[#A1A1AA]">{cert.projectTitle}</td>
                        <td className="px-4 py-3 text-[#A1A1AA]">{formatDateShort(cert.issuedAt)}</td>
                        <td className="px-4 py-3 text-right">
                          <div className="inline-flex items-center gap-2">
                            <Link
                              to={`/certificate/${cert.certificateId}`}
                              className="rounded-md border border-[#27272A] px-2.5 py-1 text-[11px] text-[#FAFAFA] hover:border-[#A3E635]"
                            >
                              View Note
                            </Link>
                            {!cert.isSample &&
                              (confirmRevokeCertId === cert.certificateId ? (
                                <button
                                  type="button"
                                  onClick={() => {
                                    revokeCertificate(cert.certificateId);
                                    setConfirmRevokeCertId(null);
                                  }}
                                  className="rounded-md bg-[#FB7181] px-2.5 py-1 text-[11px] font-semibold text-[#09090B]"
                                >
                                  Confirm
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => setConfirmRevokeCertId(cert.certificateId)}
                                  className="rounded-md border border-[#27272A] px-2.5 py-1 text-[11px] text-[#A1A1AA] hover:border-[#FB7181] hover:text-[#FB7181]"
                                >
                                  Revoke
                                </button>
                              ))}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Add / Edit Project Modal */}
      <AnimatePresence>
        {projectModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setProjectModalOpen(false)}
              className="absolute inset-0 bg-black/75 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, y: 16, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 10, scale: 0.97 }}
              className="relative z-10 max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-[#27272A] bg-[#111113] p-6 shadow-2xl"
            >
              <div className="flex items-center justify-between border-b border-[#27272A] pb-4">
                <h2 className="font-display text-lg font-bold text-[#FAFAFA]">
                  {editingSlug ? 'Edit Internship Project' : 'Add New Internship Project'}
                </h2>
                <button
                  type="button"
                  onClick={() => setProjectModalOpen(false)}
                  className="rounded-md p-1.5 text-[#71717A] hover:bg-[#18181B] hover:text-[#FAFAFA]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <form onSubmit={handleSaveProject} className="mt-5 space-y-4 text-xs">
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="text-[#A1A1AA]">Project title *</label>
                    <input
                      type="text"
                      required
                      value={formTitle}
                      onChange={(e) => setFormTitle(e.target.value)}
                      placeholder="e.g. Cloud Log Ingestion Pipeline"
                      className="mt-1 w-full rounded-md border border-[#27272A] bg-[#09090B] px-3 py-2 text-sm text-[#FAFAFA] outline-none focus:border-[#A3E635]"
                    />
                  </div>
                  <div>
                    <label className="text-[#A1A1AA]">Short title</label>
                    <input
                      type="text"
                      value={formShortTitle}
                      onChange={(e) => setFormShortTitle(e.target.value)}
                      placeholder="e.g. Log Pipeline"
                      className="mt-1 w-full rounded-md border border-[#27272A] bg-[#09090B] px-3 py-2 text-sm text-[#FAFAFA] outline-none focus:border-[#A3E635]"
                    />
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-4">
                  <div>
                    <label className="text-[#A1A1AA]">Domain</label>
                    <select
                      value={formDomain}
                      onChange={(e) => setFormDomain(e.target.value as ProjectDomain)}
                      className="mt-1 w-full rounded-md border border-[#27272A] bg-[#09090B] px-3 py-2 text-[#FAFAFA] outline-none focus:border-[#A3E635]"
                    >
                      {DOMAIN_OPTIONS.map((d) => (
                        <option key={d} value={d}>{d}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="text-[#A1A1AA]">Difficulty</label>
                    <select
                      value={formDifficulty}
                      onChange={(e) => setFormDifficulty(e.target.value as DifficultyLevel)}
                      className="mt-1 w-full rounded-md border border-[#27272A] bg-[#09090B] px-3 py-2 text-[#FAFAFA] outline-none focus:border-[#A3E635]"
                    >
                      {DIFFICULTY_OPTIONS.map((d) => (
                        <option key={d} value={d}>{d}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="text-[#A1A1AA]">Duration</label>
                    <input
                      type="text"
                      value={formDuration}
                      onChange={(e) => setFormDuration(e.target.value)}
                      className="mt-1 w-full rounded-md border border-[#27272A] bg-[#09090B] px-3 py-2 text-[#FAFAFA] outline-none focus:border-[#A3E635]"
                    />
                  </div>
                  <div>
                    <label className="text-[#A1A1AA]">Price (₹ INR)</label>
                    <input
                      type="number"
                      min={0}
                      value={formPrice}
                      onChange={(e) => setFormPrice(e.target.value)}
                      className="mt-1 w-full rounded-md border border-[#27272A] bg-[#09090B] px-3 py-2 font-mono text-[#FAFAFA] outline-none focus:border-[#A3E635]"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-[#A1A1AA]">Tech stack (comma-separated)</label>
                  <input
                    type="text"
                    value={formTech}
                    onChange={(e) => setFormTech(e.target.value)}
                    className="mt-1 w-full rounded-md border border-[#27272A] bg-[#09090B] px-3 py-2 font-mono text-[#FAFAFA] outline-none focus:border-[#A3E635]"
                  />
                </div>

                <div>
                  <label className="text-[#A1A1AA]">Card artwork</label>
                  <div className="mt-1.5 grid grid-cols-2 gap-2 sm:grid-cols-4">
                    {COVER_OPTIONS.map((opt) => (
                      <button
                        key={opt.url}
                        type="button"
                        onClick={() => setFormCover(opt.url)}
                        className={`overflow-hidden rounded-lg border text-left transition-colors ${
                          formCover === opt.url
                            ? 'border-[#A3E635] ring-1 ring-[#A3E635]'
                            : 'border-[#27272A] opacity-75 hover:opacity-100'
                        }`}
                      >
                        <img src={opt.url} alt={opt.label} className="h-14 w-full object-cover" />
                        <span className="block truncate px-2 py-1 text-[10px] text-[#FAFAFA]">
                          {opt.domain}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="text-[#A1A1AA]">Summary *</label>
                  <textarea
                    rows={2}
                    required
                    value={formSummary}
                    onChange={(e) => setFormSummary(e.target.value)}
                    placeholder="Concise summary shown on catalog cards…"
                    className="mt-1 w-full rounded-md border border-[#27272A] bg-[#09090B] px-3 py-2 text-[#FAFAFA] outline-none focus:border-[#A3E635]"
                  />
                </div>

                <div>
                  <label className="text-[#A1A1AA]">Problem statement</label>
                  <textarea
                    rows={2}
                    value={formProblem}
                    onChange={(e) => setFormProblem(e.target.value)}
                    className="mt-1 w-full rounded-md border border-[#27272A] bg-[#09090B] px-3 py-2 text-[#FAFAFA] outline-none focus:border-[#A3E635]"
                  />
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="text-[#A1A1AA]">Skills gained (one per line)</label>
                    <textarea
                      rows={3}
                      value={formSkills}
                      onChange={(e) => setFormSkills(e.target.value)}
                      className="mt-1 w-full rounded-md border border-[#27272A] bg-[#09090B] px-3 py-2 text-[#FAFAFA] outline-none focus:border-[#A3E635]"
                    />
                  </div>
                  <div>
                    <label className="text-[#A1A1AA]">Recommended repo structure</label>
                    <textarea
                      rows={3}
                      value={formTree}
                      onChange={(e) => setFormTree(e.target.value)}
                      className="mt-1 w-full rounded-md border border-[#27272A] bg-[#09090B] px-3 py-2 font-mono text-[11px] text-[#FAFAFA] outline-none focus:border-[#A3E635]"
                    />
                  </div>
                </div>

                <div className="flex justify-end gap-2.5 border-t border-[#27272A] pt-4">
                  <button
                    type="button"
                    onClick={() => setProjectModalOpen(false)}
                    className="rounded-md border border-[#27272A] px-4 py-2 text-xs text-[#A1A1AA] hover:text-[#FAFAFA]"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1.5 rounded-md bg-[#A3E635] px-5 py-2 text-xs font-semibold text-[#09090B] hover:bg-[#BEF264]"
                  >
                    <Check className="h-3.5 w-3.5" />
                    <span>{editingSlug ? 'Save Changes' : 'Publish Project'}</span>
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Issue Certificate Modal */}
      <AnimatePresence>
        {certModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setCertModalOpen(false)}
              className="absolute inset-0 bg-black/75 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, y: 16, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 10, scale: 0.97 }}
              className="relative z-10 w-full max-w-md rounded-2xl border border-[#27272A] bg-[#111113] p-6 shadow-2xl"
            >
              <div className="flex items-center justify-between border-b border-[#27272A] pb-4">
                <h2 className="font-display text-lg font-bold text-[#FAFAFA]">
                  Issue Completion Note
                </h2>
                <button
                  type="button"
                  onClick={() => setCertModalOpen(false)}
                  className="rounded-md p-1.5 text-[#71717A] hover:text-[#FAFAFA]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <form onSubmit={handleIssueCert} className="mt-5 space-y-3.5 text-xs">
                <div>
                  <label className="text-[#A1A1AA]">Student full name</label>
                  <input
                    type="text"
                    required
                    value={certStudentName}
                    onChange={(e) => setCertStudentName(e.target.value)}
                    className="mt-1 w-full rounded-md border border-[#27272A] bg-[#09090B] px-3 py-2 text-sm text-[#FAFAFA] outline-none focus:border-[#A3E635]"
                  />
                </div>
                <div>
                  <label className="text-[#A1A1AA]">Project</label>
                  <select
                    value={certProjectSlug}
                    onChange={(e) => setCertProjectSlug(e.target.value)}
                    className="mt-1 w-full rounded-md border border-[#27272A] bg-[#09090B] px-3 py-2 text-[#FAFAFA] outline-none focus:border-[#A3E635]"
                  >
                    {projects.map((p) => (
                      <option key={p.slug} value={p.slug}>{p.title}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-[#A1A1AA]">Verified GitHub repository URL</label>
                  <input
                    type="url"
                    required
                    value={certGithubUrl}
                    onChange={(e) => setCertGithubUrl(e.target.value)}
                    className="mt-1 w-full rounded-md border border-[#27272A] bg-[#09090B] px-3 py-2 font-mono text-[#FAFAFA] outline-none focus:border-[#A3E635]"
                  />
                </div>
                <div>
                  <label className="text-[#A1A1AA]">Commit count</label>
                  <input
                    type="number"
                    min={1}
                    value={certCommits}
                    onChange={(e) => setCertCommits(e.target.value)}
                    className="mt-1 w-full rounded-md border border-[#27272A] bg-[#09090B] px-3 py-2 font-mono text-[#FAFAFA] outline-none focus:border-[#A3E635]"
                  />
                </div>
                <button
                  type="submit"
                  className="mt-2 w-full rounded-md bg-[#A3E635] px-4 py-2.5 text-xs font-semibold text-[#09090B] hover:bg-[#BEF264]"
                >
                  Mint Official SKL-2026 Note
                </button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
