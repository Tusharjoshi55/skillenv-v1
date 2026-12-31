import { AnimatePresence, MotionConfig, motion } from 'framer-motion';
import { Suspense, lazy } from 'react';
import { Footer } from './components/Footer';
import { Navbar } from './components/Navbar';
import { ToastHost } from './components/ToastHost';
import { SkillenvProvider } from './context/SkillenvContext';
import { RouterProvider, useRouter } from './lib/router';
import { LandingPage } from './pages/LandingPage';

// Lazy-load secondary routes so initial paint stays lightweight and fast
const ProjectsPage = lazy(() =>
  import('./pages/ProjectsPage').then((m) => ({ default: m.ProjectsPage }))
);
const ProjectDetailPage = lazy(() =>
  import('./pages/ProjectDetailPage').then((m) => ({ default: m.ProjectDetailPage }))
);
const WorkspacePage = lazy(() =>
  import('./pages/WorkspacePage').then((m) => ({ default: m.WorkspacePage }))
);
const DashboardPage = lazy(() =>
  import('./pages/DashboardPage').then((m) => ({ default: m.DashboardPage }))
);
const AdminPage = lazy(() =>
  import('./pages/AdminPage').then((m) => ({ default: m.AdminPage }))
);
const CertificatePage = lazy(() =>
  import('./pages/CertificatePage').then((m) => ({ default: m.CertificatePage }))
);

function RouteSkeleton() {
  return (
    <div className="mx-auto max-w-6xl px-6 py-12">
      <div className="h-4 w-28 animate-pulse rounded bg-[#18181B]" />
      <div className="mt-3 h-9 w-80 max-w-full animate-pulse rounded-md bg-[#18181B]" />
      <div className="mt-8 grid gap-5 md:grid-cols-3">
        <div className="h-56 animate-pulse rounded-xl border border-[#27272A] bg-[#111113]" />
        <div className="h-56 animate-pulse rounded-xl border border-[#27272A] bg-[#111113]" />
        <div className="h-56 animate-pulse rounded-xl border border-[#27272A] bg-[#111113]" />
      </div>
    </div>
  );
}

function RouteOutlet() {
  const { route } = useRouter();

  const renderPage = () => {
    switch (route.name) {
      case 'projects':
        return <ProjectsPage />;
      case 'project-detail':
        return <ProjectDetailPage slug={route.params.slug} />;
      case 'workspace':
        return <WorkspacePage slug={route.params.slug} />;
      case 'dashboard':
        return <DashboardPage />;
      case 'admin':
        return <AdminPage />;
      case 'certificate':
        return <CertificatePage certificateId={route.params.certificateId} />;
      case 'verify':
        return <CertificatePage />;
      case 'landing':
      default:
        return <LandingPage />;
    }
  };

  return (
    <AnimatePresence mode="wait">
      <motion.main
        key={route.pathname}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.14, ease: 'easeOut' }}
        className="flex-1"
      >
        <Suspense fallback={<RouteSkeleton />}>{renderPage()}</Suspense>
      </motion.main>
    </AnimatePresence>
  );
}

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <SkillenvProvider>
        <RouterProvider>
          <div className="flex min-h-screen flex-col bg-[#09090B] text-[#FAFAFA]">
            <Navbar />
            <RouteOutlet />
            <Footer />
            <ToastHost />
          </div>
        </RouterProvider>
      </SkillenvProvider>
    </MotionConfig>
  );
}
