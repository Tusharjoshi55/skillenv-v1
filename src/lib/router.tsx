import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

export interface RouteMatch {
  pathname: string;
  name: 'landing' | 'projects' | 'project-detail' | 'workspace' | 'dashboard' | 'admin' | 'certificate' | 'verify';
  params: Record<string, string>;
  search: string;
}

interface RouterContextValue {
  route: RouteMatch;
  navigate: (to: string, options?: { replace?: boolean }) => void;
}

const RouterContext = createContext<RouterContextValue | null>(null);

function parsePath(rawUrl: string): RouteMatch {
  const [pathPart, queryPart = ''] = rawUrl.split('?');
  const cleaned = pathPart === '/' ? '/' : pathPart.replace(/\/+$/, '') || '/';
  const search = queryPart ? `?${queryPart}` : '';

  if (cleaned === '/') {
    return { pathname: cleaned, name: 'landing', params: {}, search };
  }
  if (cleaned === '/projects') {
    return { pathname: cleaned, name: 'projects', params: {}, search };
  }
  if (cleaned === '/dashboard') {
    return { pathname: cleaned, name: 'dashboard', params: {}, search };
  }
  if (cleaned === '/admin') {
    return { pathname: cleaned, name: 'admin', params: {}, search };
  }
  if (cleaned === '/verify' || cleaned === '/certificate') {
    return { pathname: cleaned, name: 'verify', params: {}, search };
  }

  const projectMatch = cleaned.match(/^\/projects\/([^/]+)$/);
  if (projectMatch) {
    return {
      pathname: cleaned,
      name: 'project-detail',
      params: { slug: decodeURIComponent(projectMatch[1]) },
      search,
    };
  }

  const workspaceMatch = cleaned.match(/^\/workspace\/([^/]+)$/);
  if (workspaceMatch) {
    return {
      pathname: cleaned,
      name: 'workspace',
      params: { slug: decodeURIComponent(workspaceMatch[1]) },
      search,
    };
  }

  const certMatch = cleaned.match(/^\/certificate\/([^/]+)$/);
  if (certMatch) {
    return {
      pathname: cleaned,
      name: 'certificate',
      params: { certificateId: decodeURIComponent(certMatch[1]) },
      search,
    };
  }

  return { pathname: '/', name: 'landing', params: {}, search };
}

export function RouterProvider({ children }: { children: React.ReactNode }) {
  const [currentUrl, setCurrentUrl] = useState<string>(() => {
    if (typeof window === 'undefined') return '/';
    return `${window.location.pathname}${window.location.search}`;
  });

  useEffect(() => {
    const handlePop = () => {
      setCurrentUrl(`${window.location.pathname}${window.location.search}`);
    };
    window.addEventListener('popstate', handlePop);
    return () => window.removeEventListener('popstate', handlePop);
  }, []);

  const navigate = useCallback((to: string, options?: { replace?: boolean }) => {
    if (to.startsWith('#')) {
      const target = document.querySelector(to);
      if (target) {
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
      return;
    }

    const hashIdx = to.indexOf('#');
    const urlPart = hashIdx >= 0 ? to.slice(0, hashIdx) || '/' : to;
    const hashPart = hashIdx >= 0 ? to.slice(hashIdx) : '';

    if (options?.replace) {
      window.history.replaceState({}, '', `${urlPart}${hashPart}`);
    } else {
      window.history.pushState({}, '', `${urlPart}${hashPart}`);
    }

    setCurrentUrl(urlPart);

    if (hashPart) {
      window.setTimeout(() => {
        const el = document.querySelector(hashPart);
        if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 120);
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, []);

  const route = useMemo(() => parsePath(currentUrl), [currentUrl]);

  return (
    <RouterContext.Provider value={{ route, navigate }}>
      {children}
    </RouterContext.Provider>
  );
}

export function useRouter() {
  const ctx = useContext(RouterContext);
  if (!ctx) {
    throw new Error('useRouter must be used inside RouterProvider');
  }
  return ctx;
}

interface LinkProps extends React.AnchorHTMLAttributes<HTMLAnchorElement> {
  to: string;
  replace?: boolean;
}

export function Link({ to, replace, onClick, children, ...rest }: LinkProps) {
  const { navigate } = useRouter();

  const handleClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (onClick) onClick(e);
    if (
      e.defaultPrevented ||
      e.button !== 0 ||
      e.metaKey ||
      e.altKey ||
      e.ctrlKey ||
      e.shiftKey ||
      rest.target === '_blank'
    ) {
      return;
    }
    e.preventDefault();
    navigate(to, { replace });
  };

  return (
    <a href={to} onClick={handleClick} {...rest}>
      {children}
    </a>
  );
}
