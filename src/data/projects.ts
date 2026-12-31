import type { Certificate, DifficultyLevel, Project, ProjectDomain } from '../types/skillenv';
import { PROJECTS_PART_1 } from './projectsPart1';
import { PROJECTS_PART_2 } from './projectsPart2';

export { HERO_IMAGE } from './projectsPart1';

export const PROJECTS: Project[] = [...PROJECTS_PART_1, ...PROJECTS_PART_2];

export const ALL_DOMAINS: ('All' | ProjectDomain)[] = [
  'All',
  'Full-Stack',
  'Backend',
  'Frontend',
  'Data/AI',
];

export const ALL_DIFFICULTIES: ('All' | DifficultyLevel)[] = [
  'All',
  'Beginner',
  'Intermediate',
  'Advanced',
];

export const ALL_TECH_STACK: string[] = Array.from(
  new Set(PROJECTS.flatMap((p) => p.techStack))
).sort();

export const SAMPLE_CERTIFICATE_ID = 'SKL-2026-8942';

export const SAMPLE_CERTIFICATE: Certificate = {
  certificateId: SAMPLE_CERTIFICATE_ID,
  projectSlug: 'distributed-task-scheduler',
  projectTitle: 'Distributed Task Scheduler & Rate Limiter',
  domain: 'Backend',
  difficulty: 'Intermediate',
  techStack: ['Java', 'Spring Boot', 'Redis', 'PostgreSQL'],
  studentName: 'Aarav Kulkarni',
  githubUrl: 'https://github.com/aaravkulkarni/distributed-task-scheduler',
  liveDemoUrl: 'https://scheduler-demo.skillenv.dev',
  issuedAt: '2026-11-18T10:30:00.000Z',
  verificationScoreLabel: 'Verified — 4/4 Milestones',
  commitCount: 18,
  completedMilestones: 4,
  totalMilestones: 4,
  isSample: true,
};

export function getProjectBySlug(slug: string): Project | undefined {
  return PROJECTS.find((p) => p.slug === slug);
}

export function getAllLessonIds(project: Project): string[] {
  return project.modules.flatMap((m) => m.lessons.map((l) => l.id));
}

export function getFreeLessonIds(project: Project): string[] {
  return project.modules
    .filter((m) => m.isFreePreview)
    .flatMap((m) => m.lessons.map((l) => l.id));
}

export function getTotalLessonsCount(project: Project): number {
  return getAllLessonIds(project).length;
}

export function getTotalDurationMinutes(project: Project): number {
  return project.modules.reduce(
    (sum, m) => sum + m.lessons.reduce((ls, l) => ls + l.durationMinutes, 0),
    0
  );
}
