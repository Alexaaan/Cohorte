import { useEffect } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { NavOrb } from "./NavOrb";
import { NavigationPage, useNavigationViewModel } from "../viewmodels/navigation.viewmodel";
import Cohorte from "../../../Cohorte.png";

interface NavigationItem {
  page: NavigationPage;
  label: string;
  icon: JSX.Element;
  center?: boolean;
}

const orbItems: NavigationItem[] = [
  { page: "agents", label: "Agents Hangar", icon: <AgentsIcon /> },
  { page: "missions", label: "Mission Monitor", icon: <MissionIcon /> },
  { page: "dashboard", label: "Dashboard", icon: <AppLogo />, center: true },
  { page: "projectData", label: "Project Data", icon: <ProjectDataIcon /> },
  { page: "settings", label: "Settings", icon: <SettingsIcon /> }
];

export function TopNavigation(): JSX.Element {
  const navigate = useNavigate();
  const location = useLocation();
  const currentPage = useNavigationViewModel((state) => state.currentPage);
  const syncWithRoute = useNavigationViewModel((state) => state.syncWithRoute);
  const navigateToPage = useNavigationViewModel((state) => state.navigateToPage);

  useEffect(() => {
    syncWithRoute(location.pathname);
  }, [location.pathname, syncWithRoute]);

  return (
    <header className="relative mb-3 pt-3">
      <nav aria-label="Primary" className="relative z-10 flex justify-center pb-9">
        <div className="relative flex items-start gap-2 rounded-2xl border border-white/[0.07] bg-[#0f1115]/88 px-3 py-2 shadow-command backdrop-blur-md sm:gap-4 sm:px-5">
          <span className="pointer-events-none absolute inset-x-4 top-0 h-px bg-gradient-to-r from-transparent via-[#a67c52]/30 to-transparent" />
          {orbItems.map((item) => (
            <NavOrb
              key={item.page}
              icon={item.icon}
              label={item.label}
              active={currentPage === item.page}
              center={item.center}
              onClick={() => navigateToPage(item.page, navigate)}
            />
          ))}
        </div>
      </nav>
    </header>
  );
}

function AppLogo(): JSX.Element {
  return (
    <img
      src={Cohorte}
      alt="Control Tower logo"
      className="h-14 w-14 object-contain drop-shadow-[0_0_18px_rgba(142,31,53,0.34)]"
    />
  );
}

function AgentsIcon(): JSX.Element {
  return (
    <svg viewBox="0 0 24 24" className="h-7 w-7" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
      <path d="M9 11a3 3 0 1 1 0-6 3 3 0 0 1 0 6Zm6 2a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Z" />
      <path d="M3 19a6 6 0 0 1 12 0M13 19a4.5 4.5 0 0 1 8 0" />
    </svg>
  );
}

function MissionIcon(): JSX.Element {
  return (
    <svg viewBox="0 0 24 24" className="h-7 w-7" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
      <path d="m12 3 2.4 4.9L20 10l-4 3.9.95 5.6L12 17.1 7.05 19.5 8 13.9 4 10l5.6-2.1L12 3Z" />
    </svg>
  );
}

function ProjectDataIcon(): JSX.Element {
  return (
    <svg viewBox="0 0 24 24" className="h-7 w-7" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
      <path d="M4 6.5h6l2 2h8v9a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-11Z" />
      <path d="M8 13h8M8 16h5" />
      <path d="M16.5 5.5v3M15 7h3" />
    </svg>
  );
}

function SettingsIcon(): JSX.Element {
  return (
    <svg viewBox="0 0 24 24" className="h-7 w-7" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
      <path d="M12 15.4a3.4 3.4 0 1 0 0-6.8 3.4 3.4 0 0 0 0 6.8Z" />
      <path d="M19.4 15a1 1 0 0 0 .2 1.1l.1.1a1.2 1.2 0 0 1 0 1.7l-1.6 1.6a1.2 1.2 0 0 1-1.7 0l-.1-.1a1 1 0 0 0-1.1-.2 1 1 0 0 0-.6.9V20a1.2 1.2 0 0 1-1.2 1.2h-2.2A1.2 1.2 0 0 1 10 20v-.1a1 1 0 0 0-.6-.9 1 1 0 0 0-1.1.2l-.1.1a1.2 1.2 0 0 1-1.7 0l-1.6-1.6a1.2 1.2 0 0 1 0-1.7l.1-.1A1 1 0 0 0 5.2 15a1 1 0 0 0-.9-.6H4.2A1.2 1.2 0 0 1 3 13.2V11a1.2 1.2 0 0 1 1.2-1.2h.1a1 1 0 0 0 .9-.6 1 1 0 0 0-.2-1.1l-.1-.1a1.2 1.2 0 0 1 0-1.7l1.6-1.6a1.2 1.2 0 0 1 1.7 0l.1.1a1 1 0 0 0 1.1.2 1 1 0 0 0 .6-.9V4.2A1.2 1.2 0 0 1 11.2 3h2.2a1.2 1.2 0 0 1 1.2 1.2v.1a1 1 0 0 0 .6.9 1 1 0 0 0 1.1-.2l.1-.1a1.2 1.2 0 0 1 1.7 0l1.6 1.6a1.2 1.2 0 0 1 0 1.7l-.1.1a1 1 0 0 0-.2 1.1 1 1 0 0 0 .9.6h.1A1.2 1.2 0 0 1 21 11v2.2a1.2 1.2 0 0 1-1.2 1.2h-.1a1 1 0 0 0-.3.6Z" />
    </svg>
  );
}
