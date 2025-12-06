import { ReactNode, useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import {
  buildAppUrl,
  APP_HOME_PATH,
  isAppAreaPath,
  isAppHostConfigured,
  normalizeAppPath,
  isOnAppHost,
  redirectToAppHostIfNeeded
} from "@/lib/appDomain";

interface AppDomainGuardProps {
  children: ReactNode;
}

const AppDomainGuard = ({ children }: AppDomainGuardProps) => {
  const location = useLocation();
  const [redirecting, setRedirecting] = useState(false);

  useEffect(() => {
    if (!isAppHostConfigured) {
      setRedirecting(false);
      return;
    }

    const pathWithSearch = `${location.pathname}${location.search}${location.hash}`;
    const inAppArea = isAppAreaPath(location.pathname);
    const onAppHost = isOnAppHost();

    if (!onAppHost) {
      if (inAppArea) {
        setRedirecting(true);
        redirectToAppHostIfNeeded(pathWithSearch);
        return;
      }
      setRedirecting(false);
      return;
    }

    const normalizedPath = normalizeAppPath(location.pathname);

    if (location.pathname !== normalizedPath) {
      setRedirecting(true);
      window.location.replace(`${normalizedPath}${location.search}${location.hash}`);
      return;
    }

    if (!inAppArea && onAppHost) {
      setRedirecting(true);
      window.location.replace(buildAppUrl(APP_HOME_PATH));
      return;
    }

    setRedirecting(false);
  }, [location]);

  if (redirecting) {
    return (
      <div className="flex h-screen items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-brand-200 border-t-brand-600" />
      </div>
    );
  }

  return <>{children}</>;
};

export default AppDomainGuard;
