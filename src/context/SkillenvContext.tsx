import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  buildCertificateRecord,
  generateCertificateId,
  generateReceipt,
  loadPersistedState,
  resetPersistedState,
  savePersistedState,
} from '../services/skillenvService';
import type {
  Certificate,
  Enrollment,
  Lesson,
  Milestone,
  PaymentMethod,
  PaymentReceipt,
  Project,
  SkillenvPersistedState,
  StudentProfile,
  StudyModule,
  VerificationReport,
} from '../types/skillenv';

export interface ToastItem {
  id: string;
  title: string;
  description?: string;
  tone: 'lime' | 'emerald' | 'rose' | 'neutral';
}

interface SkillenvContextValue {
  state: SkillenvPersistedState;
  projects: Project[];
  publishedProjects: Project[];
  toasts: ToastItem[];
  pushToast: (toast: Omit<ToastItem, 'id'>) => void;
  dismissToast: (id: string) => void;
  getProject: (slug: string) => Project | undefined;
  getEnrollment: (slug: string) => Enrollment;
  isProjectUnlocked: (slug: string) => boolean;
  getStudyProgress: (slug: string) => { completed: number; total: number; percent: number };
  updateProfile: (patch: Partial<StudentProfile>) => void;
  unlockProject: (slug: string, method: PaymentMethod) => PaymentReceipt;
  toggleLessonComplete: (slug: string, lessonId: string) => boolean;
  completeAllLessonsForProject: (slug: string) => void;
  toggleMilestone: (slug: string, milestoneId: string) => void;
  completeProjectSubmission: (params: {
    slug: string;
    githubUrl: string;
    liveDemoUrl?: string;
    report: VerificationReport;
  }) => Certificate;
  lookupCertificate: (certificateId: string) => Certificate | undefined;
  // Admin management actions
  addProject: (project: Project) => void;
  updateProject: (slug: string, patch: Partial<Project>) => void;
  deleteProject: (slug: string) => void;
  addModuleToProject: (slug: string, mod: StudyModule) => void;
  deleteModuleFromProject: (slug: string, moduleId: string) => void;
  addLessonToModule: (slug: string, moduleId: string, lesson: Lesson) => void;
  deleteLessonFromModule: (slug: string, moduleId: string, lessonId: string) => void;
  addMilestoneToProject: (slug: string, milestone: Milestone) => void;
  deleteMilestoneFromProject: (slug: string, milestoneId: string) => void;
  grantEnrollmentAccess: (slug: string) => void;
  revokeEnrollmentAccess: (slug: string) => void;
  issueManualCertificate: (params: {
    projectSlug: string;
    studentName: string;
    githubUrl: string;
    liveDemoUrl?: string;
    commitCount?: number;
  }) => Certificate | null;
  revokeCertificate: (certificateId: string) => void;
  resetDemoData: () => void;
}

const SkillenvContext = createContext<SkillenvContextValue | null>(null);

function emptyEnrollment(projectSlug: string): Enrollment {
  return {
    projectSlug,
    status: 'LOCKED',
    completedLessonIds: [],
    checkedMilestoneIds: [],
  };
}

function getAllIds(project: Project): string[] {
  return project.modules.flatMap((m) => m.lessons.map((l) => l.id));
}

export function SkillenvProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<SkillenvPersistedState>(() => loadPersistedState());
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  useEffect(() => {
    savePersistedState(state);
  }, [state]);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const pushToast = useCallback(
    (toast: Omit<ToastItem, 'id'>) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev.slice(-3), { ...toast, id }]);
      window.setTimeout(() => {
        dismissToast(id);
      }, 3400);
    },
    [dismissToast]
  );

  const projects = state.projects;
  const publishedProjects = useMemo(
    () => projects.filter((p) => p.published !== false),
    [projects]
  );

  const getProject = useCallback(
    (slug: string) => projects.find((p) => p.slug === slug),
    [projects]
  );

  const getEnrollment = useCallback(
    (slug: string): Enrollment => state.enrollments[slug] ?? emptyEnrollment(slug),
    [state.enrollments]
  );

  const isProjectUnlocked = useCallback(
    (slug: string): boolean => {
      const enrollment = state.enrollments[slug];
      return enrollment?.status === 'UNLOCKED' || enrollment?.status === 'COMPLETED';
    },
    [state.enrollments]
  );

  const getStudyProgress = useCallback(
    (slug: string) => {
      const project = projects.find((p) => p.slug === slug);
      if (!project) return { completed: 0, total: 0, percent: 0 };
      const allIds = getAllIds(project);
      const completedSet = new Set(state.enrollments[slug]?.completedLessonIds ?? []);
      const completed = allIds.filter((id) => completedSet.has(id)).length;
      const total = allIds.length;
      const percent = total > 0 ? Math.round((completed / total) * 100) : 0;
      return { completed, total, percent };
    },
    [projects, state.enrollments]
  );

  const updateProfile = useCallback(
    (patch: Partial<StudentProfile>) => {
      setState((prev) => ({
        ...prev,
        profile: { ...prev.profile, ...patch },
      }));
      pushToast({
        title: 'Profile updated',
        description: 'Your details will appear on future Completion Notes.',
        tone: 'lime',
      });
    },
    [pushToast]
  );

  const unlockProject = useCallback(
    (slug: string, method: PaymentMethod): PaymentReceipt => {
      const project = state.projects.find((p) => p.slug === slug);
      const receipt = generateReceipt(project, slug, method);
      setState((prev) => {
        const existing = prev.enrollments[slug] ?? emptyEnrollment(slug);
        return {
          ...prev,
          projects: prev.projects.map((p) =>
            p.slug === slug ? { ...p, enrolledCount: p.enrolledCount + 1 } : p
          ),
          enrollments: {
            ...prev.enrollments,
            [slug]: {
              ...existing,
              status: existing.status === 'COMPLETED' ? 'COMPLETED' : 'UNLOCKED',
              unlockedAt: existing.unlockedAt ?? receipt.paidAt,
            },
          },
          receipts: [receipt, ...prev.receipts],
        };
      });
      pushToast({
        title: 'Project unlocked & added to Dashboard',
        description: `Receipt ${receipt.receiptId} · ₹${receipt.amountInr} via ${method}`,
        tone: 'emerald',
      });
      return receipt;
    },
    [pushToast, state.projects]
  );

  const toggleLessonComplete = useCallback((slug: string, lessonId: string): boolean => {
    let becameComplete = false;
    setState((prev) => {
      const existing = prev.enrollments[slug] ?? emptyEnrollment(slug);
      const has = existing.completedLessonIds.includes(lessonId);
      becameComplete = !has;
      const nextLessons = has
        ? existing.completedLessonIds.filter((id) => id !== lessonId)
        : [...existing.completedLessonIds, lessonId];
      return {
        ...prev,
        enrollments: {
          ...prev.enrollments,
          [slug]: {
            ...existing,
            completedLessonIds: nextLessons,
          },
        },
      };
    });
    return becameComplete;
  }, []);

  const completeAllLessonsForProject = useCallback(
    (slug: string) => {
      const project = state.projects.find((p) => p.slug === slug);
      if (!project) return;
      const allIds = getAllIds(project);
      setState((prev) => {
        const existing = prev.enrollments[slug] ?? emptyEnrollment(slug);
        return {
          ...prev,
          enrollments: {
            ...prev.enrollments,
            [slug]: {
              ...existing,
              completedLessonIds: allIds,
            },
          },
        };
      });
      pushToast({
        title: 'All study modules completed',
        description: 'Project Milestones & GitHub Submission tab is now unlocked.',
        tone: 'lime',
      });
    },
    [pushToast, state.projects]
  );

  const toggleMilestone = useCallback((slug: string, milestoneId: string) => {
    setState((prev) => {
      const existing = prev.enrollments[slug] ?? emptyEnrollment(slug);
      const has = existing.checkedMilestoneIds.includes(milestoneId);
      const next = has
        ? existing.checkedMilestoneIds.filter((id) => id !== milestoneId)
        : [...existing.checkedMilestoneIds, milestoneId];
      return {
        ...prev,
        enrollments: {
          ...prev.enrollments,
          [slug]: {
            ...existing,
            checkedMilestoneIds: next,
          },
        },
      };
    });
  }, []);

  const completeProjectSubmission = useCallback(
    (params: {
      slug: string;
      githubUrl: string;
      liveDemoUrl?: string;
      report: VerificationReport;
    }): Certificate => {
      const project = state.projects.find((p) => p.slug === params.slug);
      if (!project) {
        throw new Error('Project not found');
      }
      const totalMilestones = project.milestones.length || 1;
      const existingEnrollment = state.enrollments[params.slug] ?? emptyEnrollment(params.slug);
      const completedMilestones = existingEnrollment.checkedMilestoneIds.length || totalMilestones;

      const cert = buildCertificateRecord({
        project,
        studentName: state.profile.fullName,
        githubUrl: params.githubUrl,
        liveDemoUrl: params.liveDemoUrl,
        report: params.report,
        totalMilestones,
        completedMilestones,
      });

      setState((prev) => {
        const prevEnr = prev.enrollments[params.slug] ?? emptyEnrollment(params.slug);
        return {
          ...prev,
          enrollments: {
            ...prev.enrollments,
            [params.slug]: {
              ...prevEnr,
              status: 'COMPLETED',
              completedAt: cert.issuedAt,
              githubUrl: params.githubUrl,
              liveDemoUrl: params.liveDemoUrl,
              certificateId: cert.certificateId,
              verificationReport: params.report,
            },
          },
          certificates: {
            ...prev.certificates,
            [cert.certificateId]: cert,
          },
        };
      });

      pushToast({
        title: 'Repository verified & Completion Note issued',
        description: `Verification ID ${cert.certificateId}`,
        tone: 'emerald',
      });

      return cert;
    },
    [pushToast, state.enrollments, state.profile.fullName, state.projects]
  );

  const lookupCertificate = useCallback(
    (certificateId: string): Certificate | undefined => {
      const normalized = certificateId.trim().toUpperCase();
      return state.certificates[normalized];
    },
    [state.certificates]
  );

  // Admin actions
  const addProject = useCallback(
    (project: Project) => {
      setState((prev) => ({
        ...prev,
        projects: [{ ...project, published: project.published !== false }, ...prev.projects],
      }));
      pushToast({
        title: 'Project published to catalog',
        description: project.title,
        tone: 'emerald',
      });
    },
    [pushToast]
  );

  const updateProject = useCallback(
    (slug: string, patch: Partial<Project>) => {
      setState((prev) => ({
        ...prev,
        projects: prev.projects.map((p) => (p.slug === slug ? { ...p, ...patch } : p)),
      }));
      pushToast({
        title: 'Project updated',
        tone: 'lime',
      });
    },
    [pushToast]
  );

  const deleteProject = useCallback(
    (slug: string) => {
      setState((prev) => ({
        ...prev,
        projects: prev.projects.filter((p) => p.slug !== slug),
      }));
      pushToast({
        title: 'Project removed from catalog',
        tone: 'neutral',
      });
    },
    [pushToast]
  );

  const addModuleToProject = useCallback(
    (slug: string, mod: StudyModule) => {
      setState((prev) => ({
        ...prev,
        projects: prev.projects.map((p) =>
          p.slug === slug ? { ...p, modules: [...p.modules, mod] } : p
        ),
      }));
      pushToast({
        title: 'Module added',
        description: `Module ${mod.number}: ${mod.title}`,
        tone: 'emerald',
      });
    },
    [pushToast]
  );

  const deleteModuleFromProject = useCallback(
    (slug: string, moduleId: string) => {
      setState((prev) => ({
        ...prev,
        projects: prev.projects.map((p) => {
          if (p.slug !== slug) return p;
          const remaining = p.modules
            .filter((m) => m.id !== moduleId)
            .map((m, idx) => ({ ...m, number: idx + 1 }));
          return { ...p, modules: remaining };
        }),
      }));
      pushToast({ title: 'Module removed', tone: 'neutral' });
    },
    [pushToast]
  );

  const addLessonToModule = useCallback(
    (slug: string, moduleId: string, lesson: Lesson) => {
      setState((prev) => ({
        ...prev,
        projects: prev.projects.map((p) => {
          if (p.slug !== slug) return p;
          return {
            ...p,
            modules: p.modules.map((m) =>
              m.id === moduleId ? { ...m, lessons: [...m.lessons, lesson] } : m
            ),
          };
        }),
      }));
      pushToast({
        title: 'Lesson added to curriculum',
        description: lesson.title,
        tone: 'emerald',
      });
    },
    [pushToast]
  );

  const deleteLessonFromModule = useCallback(
    (slug: string, moduleId: string, lessonId: string) => {
      setState((prev) => ({
        ...prev,
        projects: prev.projects.map((p) => {
          if (p.slug !== slug) return p;
          return {
            ...p,
            modules: p.modules.map((m) =>
              m.id === moduleId
                ? { ...m, lessons: m.lessons.filter((l) => l.id !== lessonId) }
                : m
            ),
          };
        }),
      }));
      pushToast({ title: 'Lesson removed', tone: 'neutral' });
    },
    [pushToast]
  );

  const addMilestoneToProject = useCallback(
    (slug: string, milestone: Milestone) => {
      setState((prev) => ({
        ...prev,
        projects: prev.projects.map((p) =>
          p.slug === slug ? { ...p, milestones: [...p.milestones, milestone] } : p
        ),
      }));
      pushToast({
        title: 'Milestone added',
        description: milestone.title,
        tone: 'emerald',
      });
    },
    [pushToast]
  );

  const deleteMilestoneFromProject = useCallback(
    (slug: string, milestoneId: string) => {
      setState((prev) => ({
        ...prev,
        projects: prev.projects.map((p) =>
          p.slug === slug
            ? { ...p, milestones: p.milestones.filter((ms) => ms.id !== milestoneId) }
            : p
        ),
      }));
      pushToast({ title: 'Milestone removed', tone: 'neutral' });
    },
    [pushToast]
  );

  const grantEnrollmentAccess = useCallback(
    (slug: string) => {
      const project = state.projects.find((p) => p.slug === slug);
      if (!project) return;
      const now = new Date().toISOString();
      const receipt = generateReceipt(project, slug, 'UPI');
      setState((prev) => {
        const existing = prev.enrollments[slug] ?? emptyEnrollment(slug);
        return {
          ...prev,
          enrollments: {
            ...prev.enrollments,
            [slug]: {
              ...existing,
              status: existing.status === 'COMPLETED' ? 'COMPLETED' : 'UNLOCKED',
              unlockedAt: existing.unlockedAt ?? now,
            },
          },
          receipts: [receipt, ...prev.receipts],
        };
      });
      pushToast({
        title: 'Admin granted full access',
        description: `${project.shortTitle} is now unlocked on Student Dashboard.`,
        tone: 'emerald',
      });
    },
    [pushToast, state.projects]
  );

  const revokeEnrollmentAccess = useCallback(
    (slug: string) => {
      setState((prev) => {
        const existing = prev.enrollments[slug];
        if (!existing) return prev;
        return {
          ...prev,
          enrollments: {
            ...prev.enrollments,
            [slug]: {
              ...existing,
              status: 'LOCKED',
            },
          },
        };
      });
      pushToast({
        title: 'Access revoked',
        description: 'Student reverted to Module 1 free preview.',
        tone: 'neutral',
      });
    },
    [pushToast]
  );

  const issueManualCertificate = useCallback(
    (params: {
      projectSlug: string;
      studentName: string;
      githubUrl: string;
      liveDemoUrl?: string;
      commitCount?: number;
    }): Certificate | null => {
      const project = state.projects.find((p) => p.slug === params.projectSlug);
      if (!project) return null;
      const certId = generateCertificateId();
      const cert: Certificate = {
        certificateId: certId,
        projectSlug: project.slug,
        projectTitle: project.title,
        domain: project.domain,
        difficulty: project.difficulty,
        techStack: project.techStack,
        studentName: params.studentName.trim() || state.profile.fullName,
        githubUrl: params.githubUrl.trim(),
        liveDemoUrl: params.liveDemoUrl?.trim() || undefined,
        issuedAt: new Date().toISOString(),
        verificationScoreLabel: `Verified — ${project.milestones.length}/${project.milestones.length} Milestones`,
        commitCount: params.commitCount ?? 14,
        completedMilestones: project.milestones.length,
        totalMilestones: project.milestones.length,
      };
      setState((prev) => ({
        ...prev,
        certificates: {
          ...prev.certificates,
          [cert.certificateId]: cert,
        },
      }));
      pushToast({
        title: 'Certificate issued manually',
        description: `ID ${cert.certificateId} · ${cert.studentName}`,
        tone: 'emerald',
      });
      return cert;
    },
    [pushToast, state.profile.fullName, state.projects]
  );

  const revokeCertificate = useCallback(
    (certificateId: string) => {
      setState((prev) => {
        const next = { ...prev.certificates };
        delete next[certificateId];
        return { ...prev, certificates: next };
      });
      pushToast({
        title: 'Certificate revoked',
        description: `Removed ${certificateId}`,
        tone: 'neutral',
      });
    },
    [pushToast]
  );

  const resetDemoData = useCallback(() => {
    const fresh = resetPersistedState();
    setState(fresh);
    pushToast({
      title: 'Workspace reset',
      description: 'Default 6 projects restored; local progress and receipts cleared.',
      tone: 'neutral',
    });
  }, [pushToast]);

  const value = useMemo(
    () => ({
      state,
      projects,
      publishedProjects,
      toasts,
      pushToast,
      dismissToast,
      getProject,
      getEnrollment,
      isProjectUnlocked,
      getStudyProgress,
      updateProfile,
      unlockProject,
      toggleLessonComplete,
      completeAllLessonsForProject,
      toggleMilestone,
      completeProjectSubmission,
      lookupCertificate,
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
      resetDemoData,
    }),
    [
      state,
      projects,
      publishedProjects,
      toasts,
      pushToast,
      dismissToast,
      getProject,
      getEnrollment,
      isProjectUnlocked,
      getStudyProgress,
      updateProfile,
      unlockProject,
      toggleLessonComplete,
      completeAllLessonsForProject,
      toggleMilestone,
      completeProjectSubmission,
      lookupCertificate,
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
      resetDemoData,
    ]
  );

  return <SkillenvContext.Provider value={value}>{children}</SkillenvContext.Provider>;
}

export function useSkillenv() {
  const ctx = useContext(SkillenvContext);
  if (!ctx) {
    throw new Error('useSkillenv must be used inside SkillenvProvider');
  }
  return ctx;
}
