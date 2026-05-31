import { create } from "zustand";
import { DashboardData } from "../../shared/types";
import { ipcService } from "../services/ipc.service";

interface DashboardViewModel {
  dashboardData: DashboardData;
  loading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
}

const EMPTY_DASHBOARD_DATA: DashboardData = {
  totalAgents: 0,
  managerCount: 0,
  childAgentCount: 0,
  totalSessions: 0,
  successfulSessions: 0,
  failedSessions: 0,
  lastSessionMinutesAgo: null,
  projectData: {
    projectId: "project_default",
    projectName: null,
    exists: false,
    workspaceMode: "sandbox",
    completeness: 0,
    totalFiles: 0,
    totalFolders: 0,
    lastUpdated: null,
    primaryLanguage: null
  },
  recentSessions: []
};

export const useDashboardViewModel = create<DashboardViewModel>((set) => ({
  dashboardData: EMPTY_DASHBOARD_DATA,
  loading: false,
  error: null,
  refresh: async () => {
    set({ loading: true, error: null });
    try {
      const dashboardData = await ipcService.getDashboardData();
      set({ dashboardData, loading: false });
    } catch (error) {
      set({
        loading: false,
        error: error instanceof Error ? error.message : "Unable to load dashboard"
      });
    }
  }
}));
