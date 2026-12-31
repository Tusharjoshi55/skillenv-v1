import { motion } from 'framer-motion';
import {
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  Search,
  Share2,
} from 'lucide-react';
import React, { useState } from 'react';
import { useSkillenv } from '../context/SkillenvContext';
import { SAMPLE_CERTIFICATE_ID } from '../data/projects';
import { useRouter } from '../lib/router';
import { formatDateShort } from '../services/skillenvService';

function SkillenvOfficialSeal() {
  return (
    <svg
      viewBox="0 0 120 120"
      className="h-24 w-24 shrink-0"
      role="img"
      aria-label="Skillenv official verification seal"
    >
      <circle cx="60" cy="60" r="56" fill="#09090B" />
      <circle cx="60" cy="60" r="50" fill="none" stroke="#A3E635" strokeWidth="1.5" strokeDasharray="3 3" />
      <circle cx="60" cy="60" r="41" fill="none" stroke="#FAFAFA" strokeWidth="1" strokeOpacity="0.35" />
      <path
        d="M44 61 L55 72 L77 48"
        fill="none"
        stroke="#A3E635"
        strokeWidth="4.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <text
        x="60"
        y="93"
        textAnchor="middle"
        fill="#FAFAFA"
        fontSize="8.5"
        fontFamily="JetBrains Mono, monospace"
        letterSpacing="2"
      >
        VERIFIED
      </text>
      <text
        x="60"
        y="32"
        textAnchor="middle"
        fill="#A3E635"
        fontSize="8.5"
        fontFamily="JetBrains Mono, monospace"
        letterSpacing="2"
      >
        SKILLENV
      </text>
    </svg>
  );
}

export function CertificatePage({ certificateId }: { certificateId?: string }) {
  const { navigate } = useRouter();
  const { state, lookupCertificate, pushToast } = useSkillenv();

  const resolvedId = (certificateId || SAMPLE_CERTIFICATE_ID).trim().toUpperCase();
  const [queryId, setQueryId] = useState(resolvedId);

  const certificate = lookupCertificate(resolvedId);
  const availableIds = Object.keys(state.certificates);

  const handleLookup = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = queryId.trim().toUpperCase();
    if (!cleaned) return;
    navigate(`/certificate/${encodeURIComponent(cleaned)}`);
  };

  const handlePrintPdf = () => {
    window.print();
  };

  const handleCopyLink = async () => {
    const shareUrl = `${window.location.origin}/certificate/${resolvedId}`;
    try {
      await navigator.clipboard.writeText(shareUrl);
      pushToast({
        title: 'Verification link copied',
        description: shareUrl,
        tone: 'lime',
      });
    } catch {
      pushToast({ title: 'Unable to copy link', tone: 'rose' });
    }
  };

  const linkedInUrl = (() => {
    if (!certificate) return '#';
    const issueDate = new Date(certificate.issuedAt);
    const certUrl = `${window.location.origin}/certificate/${certificate.certificateId}`;
    const url = new URL('https://www.linkedin.com/profile/add');
    url.searchParams.set('startTask', 'CERTIFICATION_NAME');
    url.searchParams.set('name', `Skillenv Internship Project: ${certificate.projectTitle}`);
    url.searchParams.set('organizationName', 'Skillenv');
    url.searchParams.set('issueYear', String(issueDate.getFullYear()));
    url.searchParams.set('issueMonth', String(issueDate.getMonth() + 1));
    url.searchParams.set('certUrl', certUrl);
    url.searchParams.set('certId', certificate.certificateId);
    return url.toString();
  })();

  return (
    <div className="certificate-print-shell mx-auto max-w-5xl px-6 py-10">
      {/* Public Verification Search Bar (hidden when printing) */}
      <div className="no-print mb-8 rounded-2xl border border-[#27272A] bg-[#111113] p-5">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-xs font-medium text-[#A3E635]">Public Certificate Verification</p>
            <h1 className="mt-1 font-display text-lg font-bold text-[#FAFAFA]">
              Verify a Skillenv Completion Note
            </h1>
          </div>

          <form onSubmit={handleLookup} className="flex w-full gap-2 sm:w-auto">
            <div className="relative flex-1 sm:w-56">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#71717A]" />
              <input
                type="text"
                value={queryId}
                onChange={(e) => setQueryId(e.target.value)}
                placeholder="SKL-2026-8942"
                aria-label="Enter Verification ID"
                className="w-full rounded-md border border-[#27272A] bg-[#09090B] py-2 pl-8 pr-3 font-mono text-xs text-[#FAFAFA] uppercase outline-none focus:border-[#A3E635]"
              />
            </div>
            <button
              type="submit"
              className="rounded-md bg-[#A3E635] px-4 py-2 text-xs font-semibold text-[#09090B] hover:bg-[#BEF264] whitespace-nowrap"
            >
              Verify ID
            </button>
          </form>
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-[#71717A]">
          <span>Issued IDs in this browser:</span>
          {availableIds.map((id) => (
            <button
              key={id}
              type="button"
              onClick={() => {
                setQueryId(id);
                navigate(`/certificate/${id}`);
              }}
              className={`font-mono transition-colors hover:text-[#A3E635] ${
                id === resolvedId ? 'text-[#A3E635] underline' : 'text-[#A1A1AA]'
              }`}
            >
              {id}
            </button>
          ))}
        </div>
      </div>

      {!certificate ? (
        <div className="rounded-2xl border border-[#27272A] bg-[#111113] p-14 text-center">
          <h2 className="font-display text-xl font-bold text-[#FAFAFA]">
            No Completion Note found for <span className="font-mono text-[#FB7181]">{resolvedId}</span>
          </h2>
          <p className="mt-2 text-sm text-[#A1A1AA]">
            Double-check the Verification ID or inspect the official sample certificate below.
          </p>
          <button
            type="button"
            onClick={() => {
              setQueryId(SAMPLE_CERTIFICATE_ID);
              navigate(`/certificate/${SAMPLE_CERTIFICATE_ID}`);
            }}
            className="mt-6 rounded-md bg-[#A3E635] px-5 py-2.5 text-xs font-semibold text-[#09090B] hover:bg-[#BEF264]"
          >
            View Sample Note ({SAMPLE_CERTIFICATE_ID})
          </button>
        </div>
      ) : (
        <>
          {/* Action Bar (hidden on print) */}
          <div className="no-print mb-5 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs text-[#34D399]">
              <CheckCircle2 className="h-4 w-4" />
              <span className="font-medium">
                {certificate.isSample
                  ? `Official sample credential · ${certificate.certificateId}`
                  : `Verified Skillenv credential · ${certificate.certificateId}`}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={handleCopyLink}
                className="inline-flex items-center gap-1.5 rounded-md border border-[#27272A] bg-[#111113] px-3.5 py-2 text-xs font-medium text-[#FAFAFA] hover:border-[#3F3F46]"
              >
                <Copy className="h-3.5 w-3.5" />
                <span>Copy link</span>
              </button>
              <a
                href={linkedInUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-md border border-[#27272A] bg-[#111113] px-3.5 py-2 text-xs font-medium text-[#FAFAFA] hover:border-[#3F3F46]"
              >
                <Share2 className="h-3.5 w-3.5" />
                <span>Add to LinkedIn</span>
              </a>
              <button
                type="button"
                onClick={handlePrintPdf}
                className="inline-flex items-center gap-1.5 rounded-md bg-[#A3E635] px-4 py-2 text-xs font-semibold text-[#09090B] hover:bg-[#BEF264]"
              >
                <Download className="h-3.5 w-3.5" />
                <span>Download PDF</span>
              </button>
            </div>
          </div>

          {/* Print-Ready Official Completion Note */}
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
            className="certificate-paper overflow-hidden rounded-2xl border border-[#3F3F46] bg-[#FAFAF8] text-[#09090B] shadow-2xl"
          >
            <div className="h-2 w-full bg-[#09090B]" />

            <div className="p-8 sm:p-12">
              {/* Official Header */}
              <div className="flex flex-col justify-between gap-6 border-b border-[#D4D4D8] pb-8 sm:flex-row sm:items-start">
                <div>
                  <p className="font-display text-2xl font-extrabold tracking-tight text-[#09090B]">
                    Skillenv
                  </p>
                  <p className="mt-1 font-mono text-[11px] uppercase tracking-[0.18em] text-[#52525B]">
                    Official Internship Project Completion Note
                  </p>
                </div>

                <div className="sm:text-right">
                  <p className="text-[11px] uppercase tracking-wider text-[#71717A]">
                    Verification ID
                  </p>
                  <p className="mt-0.5 font-mono text-base font-semibold text-[#09090B] tabular-nums">
                    {certificate.certificateId}
                  </p>
                  <p className="mt-1 text-xs text-[#52525B] tabular-nums">
                    Issued {formatDateShort(certificate.issuedAt)}
                  </p>
                </div>
              </div>

              {/* Core Attestation */}
              <div className="mt-10 flex flex-col gap-8 sm:flex-row sm:items-center sm:justify-between">
                <div className="max-w-2xl">
                  <p className="text-xs font-medium uppercase tracking-[0.14em] text-[#52525B]">
                    This formally certifies that
                  </p>
                  <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-[#09090B] sm:text-4xl">
                    {certificate.studentName}
                  </h2>
                  <p className="mt-4 text-sm leading-relaxed text-[#3F3F46]">
                    has successfully completed the structured study curriculum, satisfied all required engineering milestones, and submitted a verified public GitHub repository for the hands-on internship project:
                  </p>
                  <h3 className="mt-3 font-display text-xl font-bold text-[#09090B] sm:text-2xl">
                    {certificate.projectTitle}
                  </h3>
                  <p className="mt-2 font-mono text-xs text-[#52525B]">
                    {certificate.domain} · {certificate.difficulty} · {certificate.techStack.join(' · ')}
                  </p>
                </div>

                <SkillenvOfficialSeal />
              </div>

              {/* Verified Evidence Strip */}
              <div className="mt-10 grid gap-5 border-t border-b border-[#D4D4D8] py-6 sm:grid-cols-3 tabular-nums">
                <div>
                  <p className="text-[11px] uppercase tracking-wider text-[#71717A]">
                    Verified GitHub Repository
                  </p>
                  <a
                    href={certificate.githubUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-1 inline-flex items-center gap-1 break-all font-mono text-xs font-medium text-[#09090B] underline decoration-[#A1A1AA] underline-offset-2 hover:decoration-[#09090B]"
                  >
                    <span>{certificate.githubUrl.replace(/^https?:\/\//, '')}</span>
                    <ExternalLink className="h-3 w-3 shrink-0" />
                  </a>
                </div>
                <div>
                  <p className="text-[11px] uppercase tracking-wider text-[#71717A]">
                    Milestone Evaluation
                  </p>
                  <p className="mt-1 font-mono text-xs font-semibold text-[#09090B]">
                    {certificate.completedMilestones}/{certificate.totalMilestones} Deliverables Verified
                  </p>
                </div>
                <div>
                  <p className="text-[11px] uppercase tracking-wider text-[#71717A]">
                    Repository Activity Check
                  </p>
                  <p className="mt-1 font-mono text-xs font-semibold text-[#09090B]">
                    {certificate.commitCount} commits confirmed
                  </p>
                </div>
              </div>

              {/* Signature & Live URL Row */}
              <div className="mt-8 flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
                <div>
                  <p className="font-display text-base font-bold italic text-[#09090B]">
                    Skillenv Engineering Review Board
                  </p>
                  <p className="mt-0.5 text-xs text-[#52525B]">
                    Automated Repository & Curriculum Verification Authority
                  </p>
                </div>
                <div className="text-xs text-[#52525B] sm:text-right">
                  {certificate.liveDemoUrl && (
                    <p className="mb-1 font-mono">
                      Demo:{' '}
                      <a
                        href={certificate.liveDemoUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="underline"
                      >
                        {certificate.liveDemoUrl.replace(/^https?:\/\//, '')}
                      </a>
                    </p>
                  )}
                  <p className="font-mono text-[11px]">
                    Verify online at /certificate/{certificate.certificateId}
                  </p>
                </div>
              </div>
            </div>

            <div className="h-1.5 w-full bg-[#A3E635]" />
          </motion.div>
        </>
      )}
    </div>
  );
}
