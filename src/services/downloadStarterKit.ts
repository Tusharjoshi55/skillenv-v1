import JSZip from 'jszip';
import type { Project, StudyModule } from '../types/skillenv';

export interface StarterKitOptions {
  unlocked?: boolean;
  studentName?: string;
  githubUsername?: string;
}

export interface StarterKitSummary {
  codeFileCount: number;
  includedModuleCount: number;
  totalModuleCount: number;
  hasLockedModules: boolean;
  zipFilename: string;
}

function getAccessibleModules(project: Project, unlocked: boolean): StudyModule[] {
  return project.modules.filter((m) => unlocked || m.isFreePreview);
}

function buildStarterCodeFiles(modules: StudyModule[]): { path: string; content: string; language: string }[] {
  const files: { path: string; content: string; language: string }[] = [];
  const usedPaths = new Set<string>();

  for (const mod of modules) {
    for (const lesson of mod.lessons) {
      for (const section of lesson.sections) {
        if (!section.codeBlock) continue;
        const rawName = section.codeBlock.filename.trim().replace(/^\/+/, '');
        if (!rawName) continue;

        let targetPath = rawName;
        if (usedPaths.has(targetPath)) {
          const dotIdx = rawName.lastIndexOf('.');
          const base = dotIdx > 0 ? rawName.slice(0, dotIdx) : rawName;
          const ext = dotIdx > 0 ? rawName.slice(dotIdx) : '';
          let counter = 2;
          while (usedPaths.has(`${base}_${counter}${ext}`)) {
            counter += 1;
          }
          targetPath = `${base}_${counter}${ext}`;
        }

        usedPaths.add(targetPath);
        files.push({
          path: targetPath,
          content: section.codeBlock.code,
          language: section.codeBlock.language,
        });
      }
    }
  }

  return files;
}

export function getStarterKitSummary(project: Project, unlocked: boolean): StarterKitSummary {
  const accessible = getAccessibleModules(project, unlocked);
  const codeFiles = buildStarterCodeFiles(accessible);
  return {
    codeFileCount: codeFiles.length,
    includedModuleCount: accessible.length,
    totalModuleCount: project.modules.length,
    hasLockedModules: accessible.length < project.modules.length,
    zipFilename: `${project.slug}-starter-kit.zip`,
  };
}

function detectStackHints(project: Project): {
  usesDockerInfra: boolean;
  usesNode: boolean;
  usesPython: boolean;
  usesJava: boolean;
} {
  const joined = project.techStack.join(' ').toLowerCase();
  return {
    usesDockerInfra:
      joined.includes('postgres') ||
      joined.includes('redis') ||
      joined.includes('pgvector') ||
      joined.includes('docker') ||
      joined.includes('spring'),
    usesNode:
      joined.includes('react') ||
      joined.includes('next') ||
      joined.includes('typescript') ||
      joined.includes('node') ||
      joined.includes('vite'),
    usesPython: joined.includes('python') || joined.includes('fastapi'),
    usesJava: joined.includes('java') || joined.includes('spring'),
  };
}

export function getLocalSetupCommands(project: Project, githubUsername: string): string {
  const safeUser = (githubUsername || 'your-username').trim().replace(/^@/, '') || 'your-username';
  const hints = detectStackHints(project);
  const lines: string[] = [
    `# 1. Unzip and enter your project starter kit`,
    `unzip ${project.slug}-starter-kit.zip`,
    `cd ${project.slug}`,
    ``,
    `# 2. Initialize Git repository on main branch`,
    `git init -b main`,
  ];

  if (hints.usesDockerInfra) {
    lines.push(
      ``,
      `# 3. Start local database / cache services (if docker-compose.yml is included)`,
      `docker compose up -d`
    );
  }
  if (hints.usesNode) {
    lines.push(
      ``,
      `# Install frontend / Node dependencies once you scaffold your app`,
      `npm install`
    );
  }
  if (hints.usesPython) {
    lines.push(
      ``,
      `# Create Python virtual environment and install dependencies`,
      `python3 -m venv .venv && source .venv/bin/activate`,
      `pip install -r requirements.txt`
    );
  }
  if (hints.usesJava) {
    lines.push(
      ``,
      `# Run Java / Spring Boot build & tests`,
      `./mvnw test`
    );
  }

  lines.push(
    ``,
    `# Create an empty PUBLIC repo named "${project.slug}" on github.com, then push:`,
    `git remote add origin https://github.com/${safeUser}/${project.slug}.git`,
    `git add .`,
    `git commit -m "chore: initial Skillenv starter kit setup"`,
    `git push -u origin main`
  );

  return lines.join('\n');
}

function buildReadmeMarkdown(
  project: Project,
  unlocked: boolean,
  studentName: string | undefined,
  githubUsername: string | undefined,
  codeFiles: { path: string; language: string }[]
): string {
  const setupCmds = getLocalSetupCommands(project, githubUsername || 'your-username');
  const lines: string[] = [
    `# ${project.title}`,
    ``,
    `> Built with **Skillenv** — Hands-on Internship Project Starter Kit`,
    studentName ? `> Prepared for: **${studentName}**` : `>`,
    ``,
    `- **Domain:** ${project.domain}`,
    `- **Difficulty:** ${project.difficulty}`,
    `- **Estimated Duration:** ${project.duration}`,
    `- **Tech Stack:** ${project.techStack.join(', ')}`,
    `- **Access Level:** ${
      unlocked
        ? 'Full Curriculum Included (All Modules)'
        : 'Free Preview Kit (Module 1 Included — Unlock on Skillenv for Modules 2+)'
    }`,
    ``,
    `## Problem Statement`,
    ``,
    project.problemStatement,
    ``,
    `## Skills You Will Build`,
    ``,
    ...project.skillsGained.map((s) => `- ${s}`),
    ``,
    `## Recommended Repository Layout`,
    ``,
    '```text',
    project.expectedRepoTree,
    '```',
    ``,
    `## Included Starter Code Files (${codeFiles.length})`,
    ``,
    ...(codeFiles.length > 0
      ? codeFiles.map((f) => `- \`starter-files/${f.path}\` (${f.language})`)
      : ['- No code snippets were found in the currently accessible modules.']),
    ``,
    `## Local Setup & GitHub Upload`,
    ``,
    '```bash',
    setupCmds,
    '```',
    ``,
    `## Engineering Milestones`,
    ``,
    ...project.milestones.flatMap((ms, i) => [
      `### ${i + 1}. ${ms.title}`,
      ``,
      ms.description,
      ``,
      `**Expected artifacts:** ${ms.expectedArtifacts.map((a) => `\`${a}\``).join(', ')}`,
      ``,
    ]),
    `## Next Step: Verify & Earn Your Completion Note`,
    ``,
    `1. Complete all study modules and implement every milestone above.`,
    `2. Push your working code to a **public** GitHub repository with a clear \`README.md\`.`,
    `3. Return to your Skillenv Workspace → **Project Milestones & GitHub Submission** tab.`,
    `4. Paste your GitHub repository URL and run verification to receive your official Completion Note ID.`,
    ``,
  ];
  return lines.join('\n');
}

function buildArchitectureMarkdown(project: Project, accessible: StudyModule[], unlocked: boolean): string {
  const lines: string[] = [
    `# ${project.title} — Study & Architecture Guide`,
    ``,
    unlocked
      ? `Complete offline reference containing all ${accessible.length} study modules.`
      : `Preview offline reference containing Module 1. Unlock the full project on Skillenv for ₹99 to export Modules 2–${project.modules.length}.`,
    ``,
  ];

  for (const mod of accessible) {
    lines.push(`---`, ``, `## Module ${mod.number}: ${mod.title}`, ``, mod.description, ``);
    for (const lesson of mod.lessons) {
      lines.push(
        `### ${lesson.title} (${lesson.durationMinutes} min)`,
        ``,
        `> ${lesson.summary}`,
        ``
      );
      for (const section of lesson.sections) {
        lines.push(`#### ${section.heading}`, ``);
        for (const p of section.paragraphs) {
          lines.push(p, ``);
        }
        if (section.bullets && section.bullets.length > 0) {
          for (const b of section.bullets) {
            lines.push(`- ${b}`);
          }
          lines.push(``);
        }
        if (section.diagram) {
          lines.push(`*${section.diagram.caption}*`, ``, '```text', section.diagram.ascii, '```', ``);
        }
        if (section.codeBlock) {
          lines.push(
            `**File:** \`${section.codeBlock.filename}\``,
            ``,
            `\`\`\`${section.codeBlock.language}`,
            section.codeBlock.code,
            '```',
            ``
          );
        }
        if (section.callout) {
          lines.push(`> **${section.callout.label}:** ${section.callout.body}`, ``);
        }
      }
    }
  }

  return lines.join('\n');
}

function buildChecklistMarkdown(project: Project): string {
  const lines: string[] = [
    `# ${project.shortTitle} — Submission Checklist`,
    ``,
    `Check off each item as you implement and commit your solution to GitHub.`,
    ``,
    `## Engineering Milestones`,
    ``,
    ...project.milestones.flatMap((ms) => [
      `- [ ] **${ms.title}** — ${ms.description}`,
      ...ms.expectedArtifacts.map((art) => `  - [ ] Commit artifact: \`${art}\``),
    ]),
    ``,
    `## Repository Hygiene & Verification Readiness`,
    ``,
    `- [ ] Public GitHub repository created with clean commit history`,
    `- [ ] \`README.md\` updated with architecture summary, setup commands, and screenshots/API samples`,
    `- [ ] No secrets, API keys, or \`.env\` files committed`,
    `- [ ] All unit/integration tests pass locally`,
    `- [ ] GitHub Repository URL submitted in Skillenv Workspace`,
    ``,
  ];
  return lines.join('\n');
}

function buildSetupScript(project: Project): string {
  return [
    `#!/usr/bin/env bash`,
    `set -euo pipefail`,
    ``,
    `echo "==> Skillenv Starter Kit: ${project.shortTitle}"`,
    `if [ ! -d ".git" ]; then`,
    `  git init -b main`,
    `  echo "Initialized local Git repository on branch 'main'."`,
    `else`,
    `  echo "Git repository already initialized."`,
    `fi`,
    ``,
    `echo ""`,
    `echo "Next steps:"`,
    `echo "  1. Review README.md and ARCHITECTURE.md"`,
    `echo "  2. Copy starter files from starter-files/ into your project structure"`,
    `echo "  3. Push to a public GitHub repo named '${project.slug}'"`,
    `echo "  4. Submit your GitHub URL in Skillenv to verify & earn your Completion Note"`,
    ``,
  ].join('\n');
}

const DEFAULT_GITIGNORE = `# Dependencies
node_modules/
.venv/
venv/
target/
build/
dist/

# Environment & secrets
.env
.env.local
.env.*.local
*.pem
*.key

# IDE & OS
.DS_Store
.idea/
.vscode/
*.log
__pycache__/
*.pyc
`;

export async function downloadProjectStarterKit(
  project: Project,
  options: StarterKitOptions = {}
): Promise<string> {
  const unlocked = Boolean(options.unlocked);
  const accessible = getAccessibleModules(project, unlocked);
  const codeFiles = buildStarterCodeFiles(accessible);
  const zipFilename = `${project.slug}-starter-kit.zip`;

  const zip = new JSZip();
  const root = zip.folder(project.slug);
  if (!root) {
    throw new Error('Could not initialize starter kit archive.');
  }

  root.file(
    'README.md',
    buildReadmeMarkdown(project, unlocked, options.studentName, options.githubUsername, codeFiles)
  );
  root.file('ARCHITECTURE.md', buildArchitectureMarkdown(project, accessible, unlocked));
  root.file('CHECKLIST.md', buildChecklistMarkdown(project));
  root.file('.gitignore', DEFAULT_GITIGNORE);
  root.file('SETUP.sh', buildSetupScript(project));

  const starterFolder = root.folder('starter-files');
  if (starterFolder) {
    for (const file of codeFiles) {
      starterFolder.file(file.path, file.content);
    }
  }

  const blob = await zip.generateAsync({ type: 'blob', compression: 'DEFLATE' });
  const objectUrl = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = objectUrl;
  link.download = zipFilename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);

  window.setTimeout(() => {
    URL.revokeObjectURL(objectUrl);
  }, 1500);

  return zipFilename;
}
