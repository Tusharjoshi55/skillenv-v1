import { AnimatePresence, motion } from 'framer-motion';
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';
import { useSkillenv } from '../context/SkillenvContext';

export function ToastHost() {
  const { toasts, dismissToast } = useSkillenv();

  return (
    <div
      aria-live="polite"
      className="no-print pointer-events-none fixed bottom-5 right-5 z-50 flex w-full max-w-sm flex-col gap-2.5 px-4 sm:px-0"
    >
      <AnimatePresence mode="popLayout">
        {toasts.map((toast) => {
          const Icon =
            toast.tone === 'emerald' || toast.tone === 'lime'
              ? CheckCircle2
              : toast.tone === 'rose'
              ? AlertCircle
              : Info;
          const iconColor =
            toast.tone === 'emerald'
              ? 'text-[#34D399]'
              : toast.tone === 'lime'
              ? 'text-[#A3E635]'
              : toast.tone === 'rose'
              ? 'text-[#FB7181]'
              : 'text-[#A1A1AA]';

          return (
            <motion.div
              key={toast.id}
              initial={{ opacity: 0, y: 18, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 10, scale: 0.96 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              className="pointer-events-auto flex items-start gap-3 rounded-lg border border-[#27272A] bg-[#111113]/95 p-3.5 shadow-2xl backdrop-blur-md"
            >
              <Icon className={`mt-0.5 h-4 w-4 shrink-0 ${iconColor}`} />
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium text-[#FAFAFA]">{toast.title}</p>
                {toast.description && (
                  <p className="mt-0.5 text-xs text-[#A1A1AA]">{toast.description}</p>
                )}
              </div>
              <button
                type="button"
                onClick={() => dismissToast(toast.id)}
                aria-label="Dismiss notification"
                className="text-[#71717A] transition-colors hover:text-[#FAFAFA]"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}
