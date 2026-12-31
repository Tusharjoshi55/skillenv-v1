import { AnimatePresence, motion } from 'framer-motion';
import {
  Check,
  CheckCircle2,
  Copy,
  Download,
  FileArchive,
  FolderGit2,
  Loader2,
  Lock,
  Terminal,
  X,
} from 'lucide-react';
import { useState } from 'react';
import { useSkillenv } from '../context/SkillenvContext';
import {
  downloadProjectStarterKit,
  getLocalSetupCommands,
  getStarterKitSummary,
} from '../services/downloadStarterKit';
import type { Project } from '../types/skillenv';

export function DownloadProjectModal({
  project,
  open,
  unlocked,
  onClose,
}: {
  project: Project;
  open: boolean;
  unlocked: boolean;
  onClose: () => void;
}) {
  const { state, pushToast } = useSkillenv();
  const [downloading, setDownloading] = useState(false);
  const [downloadedFile, setDownloadedFile] = useState<string | null>(null);
  const [copiedCmds, setCopiedCmds] = useState(false);

  const summary = getStarterKitSummary(project, unlocked);
  const setupCommands = getLocalSetupCommands(project, state.profile.githubUsername);

  const handleDownload = async () => {
    setDownloading(true);
    try {
      const filename = await downloadProjectStarterKit(project, {
        unlocked,
        studentName: state.profile.fullName,
        githubUsername: state.profile.githubUsername,
      });
      setDownloadedFile(filename);
      pushToast({
        title: 'Starter kit downloaded',
        description: `${filename} is ready to unzip and build locally.`,
        tone: 'emerald',
      });
    } catch {
      pushToast({
        title: 'Download failed',
        description: 'Please try generating the starter kit again.',
        tone: 'rose',
      });
    } finally {
      setDownloading(false);
    }
  };

  const handleCopyCommands = async () => {
    try {
      await navigator.clipboard.writeText(setupCommands);
      setCopiedCmds(true);
      pushToast({ title: 'Setup commands copied', tone: 'lime' });
      window.setTimeout(() => setCopiedCmds(false), 1800);
    } catch {
      pushToast({ title: 'Could not copy automatically', tone: 'rose' });
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="download-modal-title"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-[#09090B]/80 backdrop-blur-sm"
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 12 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            className="relative z-10 flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-[#27272A] bg-[#111113] shadow-2xl"
          >
            {/* Header */}
            <div className="flex items-start justify-between gap-4 border-b border-[#27272A] px-6 py-5">
              <div className="min-w-0">
                <div className="flex items-center gap-2 text-xs text-[#A3E635]">
                  <FileArchive className="h-3.5 w-3.5" />
                  <span className="font-mono">{summary.zipFilename}</span>
                </div>
                <h2
                  id="download-modal-title"
                  className="mt-1.5 font-display text-xl font-bold text-[#FAFAFA]"
                >
                  Download Project & Run Locally
                </h2>
                <p className="mt-1 text-xs text-[#A1A1AA]">{project.title}</p>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close download guide"
                className="rounded-md p-1.5 text-[#71717A] transition-colors hover:bg-[#18181B] hover:text-[#FAFAFA]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Body */}
            <div className="overflow-y-auto px-6 py-5 space-y-6">
              {/* Included files summary */}
              <div className="rounded-xl border border-[#27272A] bg-[#09090B] p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[#FAFAFA]">
                    What&apos;s inside your Starter Kit (.zip)
                  </span>
                  <span className="font-mono text-[11px] text-[#34D399] tabular-nums">
                    {summary.includedModuleCount}/{summary.totalModuleCount} modules ·{' '}
                    {summary.codeFileCount} starter code files
                  </span>
                </div>

                <div className="mt-3 grid gap-2 text-xs text-[#A1A1AA] sm:grid-cols-2">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#A3E635]" />
                    <span className="font-mono text-[#D4D4D8]">README.md</span>
                    <span className="text-[#71717A]">— scope & layout</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#A3E635]" />
                    <span className="font-mono text-[#D4D4D8]">ARCHITECTURE.md</span>
                    <span className="text-[#71717A]">— full notes</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#A3E635]" />
                    <span className="font-mono text-[#D4D4D8]">CHECKLIST.md</span>
                    <span className="text-[#71717A]">— milestone tasks</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#A3E635]" />
                    <span className="font-mono text-[#D4D4D8]">starter-files/</span>
                    <span className="text-[#71717A]">— {summary.codeFileCount} files</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#A3E635]" />
                    <span className="font-mono text-[#D4D4D8]">SETUP.sh</span>
                    <span className="text-[#71717A]">— quick Git init</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#A3E635]" />
                    <span className="font-mono text-[#D4D4D8]">.gitignore</span>
                    <span className="text-[#71717A]">— safe defaults</span>
                  </div>
                </div>

                {summary.hasLockedModules && (
                  <p className="mt-3 flex items-start gap-2 border-t border-[#27272A] pt-3 text-[11px] leading-relaxed text-[#FBBF24]">
                    <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                    <span>
                      Free preview mode: Module 1 docs and code files are included. Unlock this
                      project for ₹99 to export all {summary.totalModuleCount} modules and complete
                      production snippets inside the ZIP.
                    </span>
                  </p>
                )}

                <div className="mt-4 flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    disabled={downloading}
                    onClick={handleDownload}
                    className="inline-flex items-center gap-2 rounded-md bg-[#A3E635] px-4 py-2.5 text-xs font-semibold text-[#09090B] transition-colors hover:bg-[#BEF264] disabled:opacity-60"
                  >
                    {downloading ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        <span>Building zip…</span>
                      </>
                    ) : (
                      <>
                        <Download className="h-4 w-4" />
                        <span>
                          {downloadedFile
                            ? 'Download Starter Kit Again (.zip)'
                            : 'Download Starter Kit (.zip)'}
                        </span>
                      </>
                    )}
                  </button>
                  {downloadedFile && (
                    <span className="inline-flex items-center gap-1.5 text-xs text-[#34D399]">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      <span>Saved {downloadedFile}</span>
                    </span>
                  )}
                </div>
              </div>

              {/* Terminal Guide */}
              <div>
                <div className="flex items-center justify-between gap-2">
                  <h3 className="flex items-center gap-2 font-display text-sm font-semibold text-[#FAFAFA]">
                    <Terminal className="h-4 w-4 text-[#A3E635]" />
                    <span>How to Run Locally & Push to GitHub</span>
                  </h3>
                  <button
                    type="button"
                    onClick={handleCopyCommands}
                    className="inline-flex items-center gap-1.5 rounded-md border border-[#27272A] bg-[#09090B] px-2.5 py-1 text-[11px] font-medium text-[#A1A1AA] transition-colors hover:border-[#3F3F46] hover:text-[#FAFAFA]"
                  >
                    {copiedCmds ? (
                      <>
                        <Check className="h-3 w-3 text-[#34D399]" />
                        <span className="text-[#34D399]">Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3 w-3" />
                        <span>Copy commands</span>
                      </>
                    )}
                  </button>
                </div>

                <pre className="mt-2.5 overflow-x-auto rounded-xl border border-[#27272A] bg-[#09090B] p-4 font-mono text-xs leading-relaxed text-[#D4D4D8]">
                  <code>{setupCommands}</code>
                </pre>
              </div>

              {/* Final Submission Steps */}
              <div className="flex items-start gap-3 rounded-xl border border-[#27272A] bg-[#18181B]/60 p-4 text-xs leading-relaxed text-[#A1A1AA]">
                <FolderGit2 className="mt-0.5 h-4 w-4 shrink-0 text-[#A3E635]" />
                <div>
                  <p className="font-semibold text-[#FAFAFA]">Submit back to earn your Completion Note</p>
                  <p className="mt-1">
                    After pushing your finished solution to a public GitHub repository, open your{' '}
                    <span className="text-[#FAFAFA]">Skillenv Workspace → Project Milestones & GitHub Submission</span>{' '}
                    tab, check off each milestone, paste your repo URL, and run verification to mint your verifiable certificate ID.
                  </p>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
