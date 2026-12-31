import { PROJECTS as SEED_PROJECTS, SAMPLE_CERTIFICATE, SAMPLE_CERTIFICATE_ID } from '../data/projects';
import type {
  Certificate,
  PaymentMethod,
  PaymentReceipt,
  Project,
  SkillenvPersistedState,
  StudentProfile,
  VerificationReport,
} from '../types/skillenv';

/**
 * Toggle this flag to false when wiring Skillenv to a Spring Boot + PostgreSQL
 * REST API backend (e.g. VITE_API_BASE_URL=/api/v1).
 */
export const USE_MOCK_DATA = true;

const STORAGE_KEY = 'skillenv_platform_state_v3';

const DEFAULT_PROFILE: StudentProfile = {
  fullName: 'Rohan Sharma',
  email: 'rohan.sharma@skillenv.dev',
  githubUsername: 'rohansharma-dev',
  roleLabel: 'Computer Science Undergraduate',
};

function cloneSeedProjects(): Project[] {
  return SEED_PROJECTS.map((p) => ({
    ...p,
    published: p.published !== false,
    modules: p.modules.map((m) => ({
      ...m,
      lessons: m.lessons.map((l) => ({
        ...l,
        sections: l.sections.map((s) => ({ ...s })),
      })),
    })),
    milestones: p.milestones.map((ms) => ({ ...ms })),
  }));
}

function createInitialState(): SkillenvPersistedState {
  return {
    profile: DEFAULT_PROFILE,
    projects: cloneSeedProjects(),
    enrollments: {},
    receipts: [],
    certificates: {
      [SAMPLE_CERTIFICATE_ID]: SAMPLE_CERTIFICATE,
    },
  };
}

export function loadPersistedState(): SkillenvPersistedState {
  if (typeof window === 'undefined') return createInitialState();
  try {
    const rawV3 = window.localStorage.getItem(STORAGE_KEY);
    if (rawV3) {
      const parsed = JSON.parse(rawV3) as Partial<SkillenvPersistedState>;
      const projects =
        Array.isArray(parsed.projects) && parsed.projects.length > 0
          ? parsed.projects
          : cloneSeedProjects();
      return {
        profile: parsed.profile ?? DEFAULT_PROFILE,
        projects,
        enrollments: parsed.enrollments ?? {},
        receipts: Array.isArray(parsed.receipts) ? parsed.receipts : [],
        certificates: {
          [SAMPLE_CERTIFICATE_ID]: SAMPLE_CERTIFICATE,
          ...(parsed.certificates ?? {}),
        },
      };
    }

    // Migrate from v2 or v1: refresh built-in seed projects with enriched curricula
    // while keeping user profile, enrollments, receipts, certificates, and custom projects
    const legacyRaw =
      window.localStorage.getItem('skillenv_platform_state_v2') ||
      window.localStorage.getItem('skillenv_platform_state_v1');
    if (!legacyRaw) return createInitialState();

    const parsed = JSON.parse(legacyRaw) as Partial<SkillenvPersistedState>;
    const freshSeeds = cloneSeedProjects();
    const seedSlugs = new Set(freshSeeds.map((p) => p.slug));
    const savedProjects = Array.isArray(parsed.projects) ? parsed.projects : [];
    const savedBySlug = new Map(savedProjects.map((p) => [p.slug, p]));

    const refreshedSeeds = freshSeeds.map((seed) => {
      const existing = savedBySlug.get(seed.slug);
      return existing
        ? {
            ...seed,
            enrolledCount: Math.max(seed.enrolledCount, existing.enrolledCount ?? 0),
            published: existing.published ?? seed.published,
          }
        : seed;
    });
    const customProjects = savedProjects.filter((p) => !seedSlugs.has(p.slug));

    const migrated: SkillenvPersistedState = {
      profile: parsed.profile ?? DEFAULT_PROFILE,
      projects: [...refreshedSeeds, ...customProjects],
      enrollments: parsed.enrollments ?? {},
      receipts: Array.isArray(parsed.receipts) ? parsed.receipts : [],
      certificates: {
        [SAMPLE_CERTIFICATE_ID]: SAMPLE_CERTIFICATE,
        ...(parsed.certificates ?? {}),
      },
    };
    savePersistedState(migrated);
    return migrated;
  } catch {
    return createInitialState();
  }
}

export function savePersistedState(state: SkillenvPersistedState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors in restricted browsing contexts
  }
}

export function resetPersistedState(): SkillenvPersistedState {
  const fresh = createInitialState();
  savePersistedState(fresh);
  return fresh;
}

export function slugifyTitle(title: string): string {
  return title
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function parseGitHubRepoUrl(url: string): { owner: string; repo: string; normalizedUrl: string } | null {
  const trimmed = url.trim();
  if (!trimmed) return null;

  let candidate = trimmed;
  if (!/^https?:\/\//i.test(candidate)) {
    candidate = `https://${candidate}`;
  }

  try {
    const parsed = new URL(candidate);
    if (parsed.hostname.toLowerCase() !== 'github.com' && parsed.hostname.toLowerCase() !== 'www.github.com') {
      return null;
    }
    const parts = parsed.pathname.split('/').filter(Boolean);
    if (parts.length < 2) return null;
    const owner = parts[0];
    const repo = parts[1].replace(/\.git$/i, '');
    if (!/^[a-zA-Z0-9-]+$/.test(owner) || !/^[a-zA-Z0-9._-]+$/.test(repo)) {
      return null;
    }
    return {
      owner,
      repo,
      normalizedUrl: `https://github.com/${owner}/${repo}`,
    };
  } catch {
    return null;
  }
}

function deterministicNumber(seed: string, min: number, max: number): number {
  let hash = 0;
  for (let i = 0; i < seed.length; i += 1) {
    hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  }
  return min + (hash % (max - min + 1));
}

export function generateReceipt(project: Project | undefined, projectSlug: string, method: PaymentMethod): PaymentReceipt {
  const rand = Math.floor(1000 + Math.random() * 8999);
  const ref = `PAY${Date.now().toString().slice(-8)}${rand}`;
  return {
    receiptId: `RCP-2026-${rand}`,
    projectSlug,
    projectTitle: project?.title ?? projectSlug,
    amountInr: project?.priceInr ?? 99,
    method,
    paidAt: new Date().toISOString(),
    status: 'PAID',
    referenceCode: ref,
  };
}

export function generateCertificateId(): string {
  const num = Math.floor(1000 + Math.random() * 8999);
  return `SKL-2026-${num}`;
}

export async function simulateGitHubVerification(
  project: Project | undefined,
  githubUrl: string,
  completedMilestones: number,
  totalMilestones: number
): Promise<VerificationReport> {
  const parsed = parseGitHubRepoUrl(githubUrl);
  if (!parsed) {
    throw new Error('Enter a valid public GitHub repository URL (https://github.com/username/repository).');
  }

  const repoFullName = `${parsed.owner}/${parsed.repo}`;
  const commitCount = deterministicNumber(repoFullName, 8, 29);
  const daysAgo = deterministicNumber(`${repoFullName}-days`, 1, 5);
  const detectedFiles = project
    ? ['README.md', ...project.milestones.flatMap((m) => m.expectedArtifacts.slice(0, 1))]
    : ['README.md', 'src/', 'package.json'];

  const uniqueFiles = Array.from(new Set(detectedFiles));

  return {
    repoFullName,
    branch: 'main',
    commitCount,
    lastCommitLabel: `${daysAgo} day${daysAgo === 1 ? '' : 's'} ago`,
    detectedFiles: uniqueFiles,
    verifiedAt: new Date().toISOString(),
    checks: [
      {
        id: 'repo-exists',
        label: 'Public repository reachable',
        detail: `${repoFullName} verified on branch main`,
        passed: true,
      },
      {
        id: 'commit-activity',
        label: 'Commit history validated',
        detail: `${commitCount} commits detected · last pushed ${daysAgo} day${daysAgo === 1 ? '' : 's'} ago`,
        passed: true,
      },
      {
        id: 'structure-readme',
        label: 'Folder structure & README present',
        detail: `Matched ${uniqueFiles.join(', ')}`,
        passed: true,
      },
      {
        id: 'milestones',
        label: 'Project milestones signed off',
        detail: `${completedMilestones}/${totalMilestones} deliverables confirmed`,
        passed: completedMilestones === totalMilestones,
      },
    ],
  };
}

export function buildCertificateRecord(params: {
  project: Project;
  studentName: string;
  githubUrl: string;
  liveDemoUrl?: string;
  report: VerificationReport;
  totalMilestones: number;
  completedMilestones: number;
}): Certificate {
  const { project } = params;
  return {
    certificateId: generateCertificateId(),
    projectSlug: project.slug,
    projectTitle: project.title,
    domain: project.domain,
    difficulty: project.difficulty,
    techStack: project.techStack,
    studentName: params.studentName.trim() || DEFAULT_PROFILE.fullName,
    githubUrl: params.githubUrl,
    liveDemoUrl: params.liveDemoUrl?.trim() || undefined,
    issuedAt: new Date().toISOString(),
    verificationScoreLabel: `Verified — ${params.completedMilestones}/${params.totalMilestones} Milestones`,
    commitCount: params.report.commitCount,
    completedMilestones: params.completedMilestones,
    totalMilestones: params.totalMilestones,
  };
}

export function formatDateShort(isoDate: string): string {
  const d = new Date(isoDate);
  if (Number.isNaN(d.getTime())) return isoDate;
  return d.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function formatCurrencyInr(amount: number): string {
  return `₹${amount}`;
}
