export type ProjectDomain = 'Full-Stack' | 'Backend' | 'Frontend' | 'Data/AI';
export type DifficultyLevel = 'Beginner' | 'Intermediate' | 'Advanced';
export type EnrollmentStatus = 'LOCKED' | 'UNLOCKED' | 'COMPLETED';
export type PaymentMethod = 'UPI' | 'Card' | 'NetBanking';

export interface CodeBlock {
  language: string;
  filename: string;
  code: string;
}

export interface Lesson {
  id: string;
  title: string;
  durationMinutes: number;
  summary: string;
  sections: {
    heading: string;
    paragraphs: string[];
    bullets?: string[];
    codeBlock?: CodeBlock;
    diagram?: {
      caption: string;
      ascii: string;
    };
    callout?: {
      label: string;
      body: string;
    };
  }[];
}

export interface StudyModule {
  id: string;
  number: number;
  title: string;
  description: string;
  isFreePreview: boolean;
  lessons: Lesson[];
}

export interface Milestone {
  id: string;
  title: string;
  description: string;
  expectedArtifacts: string[];
}

export interface Project {
  slug: string;
  title: string;
  shortTitle: string;
  domain: ProjectDomain;
  difficulty: DifficultyLevel;
  duration: string;
  priceInr: number;
  enrolledCount: number;
  techStack: string[];
  summary: string;
  problemStatement: string;
  skillsGained: string[];
  expectedRepoTree: string;
  coverImage: string;
  coverAlt: string;
  imageVariant: 'standard' | 'zoom' | 'offset';
  published?: boolean;
  modules: StudyModule[];
  milestones: Milestone[];
}

export interface StudentProfile {
  fullName: string;
  email: string;
  githubUsername: string;
  roleLabel: string;
}

export interface VerificationCheck {
  id: string;
  label: string;
  detail: string;
  passed: boolean;
}

export interface VerificationReport {
  repoFullName: string;
  branch: string;
  commitCount: number;
  lastCommitLabel: string;
  detectedFiles: string[];
  verifiedAt: string;
  checks: VerificationCheck[];
}

export interface Enrollment {
  projectSlug: string;
  status: EnrollmentStatus;
  completedLessonIds: string[];
  checkedMilestoneIds: string[];
  unlockedAt?: string;
  completedAt?: string;
  githubUrl?: string;
  liveDemoUrl?: string;
  certificateId?: string;
  verificationReport?: VerificationReport;
}

export interface PaymentReceipt {
  receiptId: string;
  projectSlug: string;
  projectTitle: string;
  amountInr: number;
  method: PaymentMethod;
  paidAt: string;
  status: 'PAID';
  referenceCode: string;
}

export interface Certificate {
  certificateId: string;
  projectSlug: string;
  projectTitle: string;
  domain: ProjectDomain;
  difficulty: DifficultyLevel;
  techStack: string[];
  studentName: string;
  githubUrl: string;
  liveDemoUrl?: string;
  issuedAt: string;
  verificationScoreLabel: string;
  commitCount: number;
  completedMilestones: number;
  totalMilestones: number;
  isSample?: boolean;
}

export interface SkillenvPersistedState {
  profile: StudentProfile;
  projects: Project[];
  enrollments: Record<string, Enrollment>;
  receipts: PaymentReceipt[];
  certificates: Record<string, Certificate>;
}
