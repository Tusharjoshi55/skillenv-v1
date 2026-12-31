import { AnimatePresence, motion } from 'framer-motion';
import {
  Building2,
  CheckCircle2,
  CreditCard,
  Loader2,
  Lock,
  QrCode,
  ShieldCheck,
  X,
} from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { useSkillenv } from '../context/SkillenvContext';
import { Link } from '../lib/router';
import type { PaymentMethod, PaymentReceipt, Project } from '../types/skillenv';

interface CheckoutModalProps {
  project: Project | null;
  open: boolean;
  onClose: () => void;
  onUnlocked: (project: Project, receipt: PaymentReceipt) => void;
}

const BANKS = ['HDFC Bank', 'ICICI Bank', 'State Bank of India', 'Axis Bank', 'Kotak Mahindra', 'Punjab National Bank'];

function MockQrSvg({ seed }: { seed: string }) {
  // Deterministic 11x11 crisp QR matrix for simulated UPI payment
  const size = 11;
  const cells: { x: number; y: number }[] = [];
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const inTopLeft = x < 3 && y < 3;
      const inTopRight = x >= size - 3 && y < 3;
      const inBottomLeft = x < 3 && y >= size - 3;
      if (inTopLeft || inTopRight || inBottomLeft) {
        cells.push({ x, y });
        continue;
      }
      const code = seed.charCodeAt((x * 7 + y * 13) % seed.length);
      if ((code + x * 5 + y * 3) % 2 === 0) {
        cells.push({ x, y });
      }
    }
  }

  return (
    <svg
      viewBox={`0 0 ${size} ${size}`}
      className="h-36 w-36 rounded-md bg-white p-2.5"
      role="img"
      aria-label="Simulated UPI payment QR code"
    >
      {cells.map((c) => (
        <rect key={`${c.x}-${c.y}`} x={c.x} y={c.y} width={0.86} height={0.86} rx={0.1} fill="#09090B" />
      ))}
    </svg>
  );
}

export function CheckoutModal({ project, open, onClose, onUnlocked }: CheckoutModalProps) {
  const { unlockProject } = useSkillenv();
  const [method, setMethod] = useState<PaymentMethod>('UPI');
  const [upiId, setUpiId] = useState('student@okaxis');
  const [cardNumber, setCardNumber] = useState('4532 •••• •••• 8910');
  const [cardExpiry, setCardExpiry] = useState('09/28');
  const [cardCvv, setCardCvv] = useState('418');
  const [selectedBank, setSelectedBank] = useState(BANKS[0]);
  const [stage, setStage] = useState<'form' | 'processing' | 'success'>('form');
  const [error, setError] = useState<string | null>(null);
  const [receipt, setReceipt] = useState<PaymentReceipt | null>(null);

  useEffect(() => {
    if (open) {
      setStage('form');
      setError(null);
      setReceipt(null);
    }
  }, [open, project?.slug]);

  if (!project) return null;

  const handlePay = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (method === 'UPI' && !upiId.includes('@')) {
      setError('Enter a valid UPI ID such as name@okaxis or name@upi.');
      return;
    }
    if (method === 'Card') {
      if (cardNumber.trim().length < 12) {
        setError('Enter a valid card number.');
        return;
      }
      if (!/^\d{2}\/\d{2}$/.test(cardExpiry.trim())) {
        setError('Use MM/YY format for card expiry.');
        return;
      }
      if (cardCvv.trim().length < 3) {
        setError('Enter a valid 3-digit CVV.');
        return;
      }
    }

    setStage('processing');
    window.setTimeout(() => {
      const issued = unlockProject(project.slug, method);
      setReceipt(issued);
      setStage('success');
    }, 950);
  };

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="checkout-modal-title"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={stage === 'processing' ? undefined : onClose}
            className="absolute inset-0 bg-black/75 backdrop-blur-sm"
          />

          <motion.div
            initial={{ opacity: 0, y: 18, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.97 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            className="relative z-10 w-full max-w-lg overflow-hidden rounded-2xl border border-[#27272A] bg-[#111113] shadow-2xl"
          >
            {/* Header */}
            <div className="flex items-start justify-between border-b border-[#27272A] px-6 py-5">
              <div>
                <p className="text-xs font-medium text-[#A3E635]">Simulated Razorpay Checkout</p>
                <h2 id="checkout-modal-title" className="mt-1 font-display text-lg font-bold text-[#FAFAFA]">
                  Unlock {project.shortTitle}
                </h2>
                <p className="mt-1 text-xs text-[#A1A1AA]">
                  Full study modules · Milestone review · Verifiable Completion Note
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                disabled={stage === 'processing'}
                aria-label="Close checkout"
                className="rounded-md p-1.5 text-[#71717A] transition-colors hover:bg-[#18181B] hover:text-[#FAFAFA] disabled:opacity-40"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Body */}
            <div className="p-6">
              {stage === 'form' && (
                <form onSubmit={handlePay}>
                  {/* Price summary strip */}
                  <div className="flex items-center justify-between rounded-lg border border-[#27272A] bg-[#09090B] px-4 py-3">
                    <span className="text-sm text-[#A1A1AA]">One-time project unlock</span>
                    <span className="font-mono text-lg font-semibold text-[#FAFAFA] tabular-nums">
                      ₹{project.priceInr}.00
                    </span>
                  </div>

                  {/* Method switcher */}
                  <div className="mt-5 grid grid-cols-3 gap-1 rounded-lg bg-[#09090B] p-1 border border-[#27272A]">
                    {(
                      [
                        { id: 'UPI', label: 'UPI / QR', icon: QrCode },
                        { id: 'Card', label: 'Card', icon: CreditCard },
                        { id: 'NetBanking', label: 'NetBanking', icon: Building2 },
                      ] as const
                    ).map(({ id, label, icon: Icon }) => {
                      const active = method === id;
                      return (
                        <button
                          key={id}
                          type="button"
                          onClick={() => {
                            setMethod(id);
                            setError(null);
                          }}
                          className={`flex items-center justify-center gap-1.5 rounded-md px-3 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
                            active
                              ? 'bg-[#18181B] text-[#FAFAFA]'
                              : 'text-[#71717A] hover:text-[#FAFAFA]'
                          }`}
                        >
                          <Icon className="h-3.5 w-3.5" />
                          <span>{label}</span>
                        </button>
                      );
                    })}
                  </div>

                  {/* Method panels */}
                  <div className="mt-5 min-h-[168px]">
                    {method === 'UPI' && (
                      <div className="flex flex-col items-center gap-4 sm:flex-row sm:items-start">
                        <MockQrSvg seed={project.slug} />
                        <div className="flex-1 w-full">
                          <label className="block text-xs font-medium text-[#A1A1AA]">
                            Or enter UPI ID
                          </label>
                          <input
                            type="text"
                            value={upiId}
                            onChange={(e) => setUpiId(e.target.value)}
                            placeholder="yourname@okaxis"
                            className="mt-1.5 w-full rounded-md border border-[#27272A] bg-[#09090B] px-3 py-2.5 font-mono text-sm text-[#FAFAFA] outline-none transition-colors focus:border-[#A3E635]"
                          />
                          <p className="mt-2.5 text-xs leading-relaxed text-[#71717A]">
                            Scan with GPay, PhonePe, or Paytm—or click Pay below to simulate instant UPI confirmation.
                          </p>
                        </div>
                      </div>
                    )}

                    {method === 'Card' && (
                      <div className="space-y-3.5">
                        <div>
                          <label className="block text-xs font-medium text-[#A1A1AA]">Card number</label>
                          <input
                            type="text"
                            value={cardNumber}
                            onChange={(e) => setCardNumber(e.target.value)}
                            className="mt-1.5 w-full rounded-md border border-[#27272A] bg-[#09090B] px-3 py-2.5 font-mono text-sm text-[#FAFAFA] outline-none focus:border-[#A3E635]"
                          />
                        </div>
                        <div className="grid grid-cols-2 gap-3">
                          <div>
                            <label className="block text-xs font-medium text-[#A1A1AA]">Expiry (MM/YY)</label>
                            <input
                              type="text"
                              value={cardExpiry}
                              onChange={(e) => setCardExpiry(e.target.value)}
                              className="mt-1.5 w-full rounded-md border border-[#27272A] bg-[#09090B] px-3 py-2.5 font-mono text-sm text-[#FAFAFA] outline-none focus:border-[#A3E635]"
                            />
                          </div>
                          <div>
                            <label className="block text-xs font-medium text-[#A1A1AA]">CVV</label>
                            <input
                              type="password"
                              maxLength={4}
                              value={cardCvv}
                              onChange={(e) => setCardCvv(e.target.value)}
                              className="mt-1.5 w-full rounded-md border border-[#27272A] bg-[#09090B] px-3 py-2.5 font-mono text-sm text-[#FAFAFA] outline-none focus:border-[#A3E635]"
                            />
                          </div>
                        </div>
                        <p className="text-xs text-[#71717A]">
                          Test mode simulation only—no real card charge occurs.
                        </p>
                      </div>
                    )}

                    {method === 'NetBanking' && (
                      <div className="grid grid-cols-2 gap-2">
                        {BANKS.map((bank) => {
                          const active = selectedBank === bank;
                          return (
                            <button
                              key={bank}
                              type="button"
                              onClick={() => setSelectedBank(bank)}
                              className={`rounded-md border px-3 py-2.5 text-left text-xs font-medium transition-colors ${
                                active
                                  ? 'border-[#A3E635] bg-[#A3E635]/10 text-[#FAFAFA]'
                                  : 'border-[#27272A] bg-[#09090B] text-[#A1A1AA] hover:border-[#3F3F46] hover:text-[#FAFAFA]'
                              }`}
                            >
                              {bank}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  {error && (
                    <p className="mt-3 text-xs font-medium text-[#FB7181]">{error}</p>
                  )}

                  <button
                    type="submit"
                    className="mt-6 flex w-full items-center justify-center gap-2 rounded-md bg-[#A3E635] px-4 py-3 text-sm font-semibold text-[#09090B] transition-colors hover:bg-[#BEF264]"
                  >
                    <Lock className="h-4 w-4" />
                    <span className="tabular-nums">Pay ₹{project.priceInr}.00 & Unlock Project</span>
                  </button>

                  <div className="mt-3 flex items-center justify-center gap-1.5 text-xs text-[#71717A]">
                    <ShieldCheck className="h-3.5 w-3.5 text-[#34D399]" />
                    <span>Instant simulated unlock · Receipt stored in Dashboard</span>
                  </div>
                </form>
              )}

              {stage === 'processing' && (
                <div className="flex flex-col items-center justify-center py-12 text-center">
                  <Loader2 className="h-8 w-8 animate-spin text-[#A3E635]" />
                  <p className="mt-4 font-display text-base font-semibold text-[#FAFAFA]">
                    Confirming ₹{project.priceInr} payment via {method}…
                  </p>
                  <p className="mt-1 text-xs text-[#A1A1AA]">
                    Unlocking all curriculum modules and generating your receipt.
                  </p>
                </div>
              )}

              {stage === 'success' && receipt && (
                <div className="py-4 text-center">
                  <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#34D399]/15 text-[#34D399]">
                    <CheckCircle2 className="h-6 w-6" />
                  </div>
                  <h3 className="mt-4 font-display text-xl font-bold text-[#FAFAFA]">
                    Project Unlocked
                  </h3>
                  <p className="mt-1.5 text-sm text-[#A1A1AA]">
                    Receipt <span className="font-mono text-[#FAFAFA]">{receipt.receiptId}</span> saved to your dashboard.
                  </p>
                  <div className="mt-5 rounded-lg border border-[#27272A] bg-[#09090B] p-4 text-left text-xs tabular-nums">
                    <div className="flex justify-between py-1">
                      <span className="text-[#71717A]">Amount paid</span>
                      <span className="font-mono text-[#FAFAFA]">₹{receipt.amountInr}.00</span>
                    </div>
                    <div className="flex justify-between py-1">
                      <span className="text-[#71717A]">Method</span>
                      <span className="text-[#FAFAFA]">{receipt.method}</span>
                    </div>
                    <div className="flex justify-between py-1">
                      <span className="text-[#71717A]">Status</span>
                      <span className="font-medium text-[#34D399]">UNLOCKED</span>
                    </div>
                  </div>
                  <div className="mt-6 space-y-2.5">
                    <button
                      type="button"
                      onClick={() => onUnlocked(project, receipt)}
                      className="w-full rounded-md bg-[#A3E635] px-4 py-3 text-sm font-semibold text-[#09090B] transition-colors hover:bg-[#BEF264]"
                    >
                      Enter Project Workspace
                    </button>
                    <Link
                      to="/dashboard"
                      onClick={onClose}
                      className="flex w-full items-center justify-center rounded-md border border-[#27272A] bg-[#09090B] px-4 py-2.5 text-xs font-medium text-[#FAFAFA] transition-colors hover:border-[#3F3F46]"
                    >
                      View Course Content in Dashboard
                    </Link>
                  </div>
                </div>
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
