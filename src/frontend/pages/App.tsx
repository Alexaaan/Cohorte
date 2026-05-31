import { AnimatePresence, motion } from "framer-motion";
import { Navigate, Route, Routes, useLocation } from "react-router-dom";
import { TopNavigation } from "../components/TopNavigation";
import { AgentsHangarPage } from "./agents-hangar/AgentsHangarPage";
import { AgentCreatePage, AgentEditPage } from "./agents-hangar/AgentDesignerPage";
import { DashboardPage } from "./DashboardPage";
import { MissionMonitorPage } from "./MissionMonitorPage";
import { ProjectFilePage } from "./ProjectFilePage";
import { ProjectDataSystemPage } from "./project-data/ProjectDataPage";
import { SettingsPage } from "./SettingsPage";

export function App(): JSX.Element {
  const location = useLocation();

  return (
    <div className="min-h-screen px-3 pb-5 pt-2 sm:px-4 lg:px-6">
      <TopNavigation />

      <main className="mx-auto w-full max-w-[1480px]">
        <AnimatePresence mode="wait">
          <motion.div
            key={location.pathname}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.3, ease: "easeOut" }}
          >
            <Routes location={location}>
              <Route path="/" element={<DashboardPage />} />
              <Route path="/agents" element={<AgentsHangarPage />} />
              <Route path="/agents/new" element={<AgentCreatePage />} />
              <Route path="/agents/:agentId/edit" element={<AgentEditPage />} />
              <Route path="/missions" element={<MissionMonitorPage />} />
              <Route path="/projects" element={<Navigate to="/project-data" replace />} />
              <Route path="/project-data" element={<ProjectDataSystemPage />} />
              <Route path="/project/:projectId/file/*" element={<ProjectFilePage />} />
              <Route path="/settings" element={<SettingsPage />} />
            </Routes>
          </motion.div>
        </AnimatePresence>
      </main>
    </div>
  );
}
