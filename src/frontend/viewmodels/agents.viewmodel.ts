import { create } from "zustand";
import { Agent, HangarAgentDetails, HangarAgentListItem, HangarMetrics } from "../../shared/types";
import { ipcService } from "../services/ipc.service";

export type AgentSortKey = "name" | "role" | "level" | "status" | "lastSession";
export type SortDirection = "asc" | "desc";

export interface AgentsFilters {
  query: string;
  role: string;
  status: string;
  level: string;
  project: string;
}

interface AgentsViewModel {
  agents: HangarAgentListItem[];
  metrics: HangarMetrics;
  selectedAgentId: string | null;
  selectedAgentDetails: HangarAgentDetails | null;
  selectedAgentIds: string[];
  filters: AgentsFilters;
  sortKey: AgentSortKey;
  sortDirection: SortDirection;
  loading: boolean;
  detailsLoading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
  selectAgent: (agentId: string | null) => Promise<void>;
  toggleAgentSelection: (agentId: string) => void;
  clearSelection: () => void;
  setFilters: (next: Partial<AgentsFilters>) => void;
  resetFilters: () => void;
  setSorting: (key: AgentSortKey) => void;
  runAgent: (agentId: string, projectId: string) => Promise<void>;
  stopAgent: (agentId: string) => Promise<void>;
  runAgentsBulk: (agentIds: string[], projectId: string) => Promise<void>;
  stopAgentsBulk: (agentIds: string[]) => Promise<void>;
  createAgent: (agent: Agent) => Promise<void>;
  updateAgent: (agent: Agent) => Promise<void>;
  deleteAgent: (agentId: string) => Promise<void>;
  cloneAgent: (agentId: string) => Promise<void>;
}

const EMPTY_METRICS: HangarMetrics = {
  totalAgents: 0,
  activeAgents: 0,
  sessionsInProgress: 0,
  successRateGlobal: 0,
  agentsWithoutManager: 0
};

const EMPTY_FILTERS: AgentsFilters = {
  query: "",
  role: "all",
  status: "all",
  level: "all",
  project: "all"
};

export const useAgentsViewModel = create<AgentsViewModel>((set, get) => ({
  agents: [],
  metrics: EMPTY_METRICS,
  selectedAgentId: null,
  selectedAgentDetails: null,
  selectedAgentIds: [],
  filters: EMPTY_FILTERS,
  sortKey: "name",
  sortDirection: "asc",
  loading: false,
  detailsLoading: false,
  error: null,

  refresh: async () => {
    set({ loading: true, error: null });
    try {
      const hangarData = await ipcService.getHangarData();
      const selectedAgentId = get().selectedAgentId;
      set({
        agents: hangarData.agents,
        metrics: hangarData.metrics,
        loading: false,
        selectedAgentIds: get().selectedAgentIds.filter((id) => hangarData.agents.some((agent) => agent.id === id))
      });
      if (selectedAgentId && hangarData.agents.some((agent) => agent.id === selectedAgentId)) {
        await get().selectAgent(selectedAgentId);
      } else {
        set({ selectedAgentId: null, selectedAgentDetails: null });
      }
    } catch (error) {
      set({
        loading: false,
        error: error instanceof Error ? error.message : "Unable to load agents hangar"
      });
    }
  },

  selectAgent: async (agentId) => {
    if (!agentId) {
      set({ selectedAgentId: null, selectedAgentDetails: null, detailsLoading: false });
      return;
    }

    set({ selectedAgentId: agentId, detailsLoading: true, error: null });
    try {
      const details = await ipcService.getHangarAgentDetails(agentId);
      set({ selectedAgentDetails: details, detailsLoading: false });
    } catch (error) {
      set({
        detailsLoading: false,
        error: error instanceof Error ? error.message : "Unable to load agent details"
      });
    }
  },

  toggleAgentSelection: (agentId) => {
    const selected = get().selectedAgentIds;
    if (selected.includes(agentId)) {
      set({ selectedAgentIds: selected.filter((id) => id !== agentId) });
      return;
    }
    set({ selectedAgentIds: [...selected, agentId] });
  },

  clearSelection: () => set({ selectedAgentIds: [] }),

  setFilters: (next) => set({ filters: { ...get().filters, ...next } }),

  resetFilters: () => set({ filters: EMPTY_FILTERS }),

  setSorting: (key) => {
    if (get().sortKey === key) {
      set({ sortDirection: get().sortDirection === "asc" ? "desc" : "asc" });
      return;
    }
    set({ sortKey: key, sortDirection: "asc" });
  },

  runAgent: async (agentId, projectId) => {
    try {
      await ipcService.runAgent(agentId, projectId);
      await get().refresh();
    } catch (error) {
      set({ error: error instanceof Error ? error.message : "Agent run failed" });
    }
  },

  stopAgent: async (agentId) => {
    try {
      await ipcService.stopAgent(agentId);
      await get().refresh();
    } catch (error) {
      set({ error: error instanceof Error ? error.message : "Agent stop failed" });
    }
  },

  runAgentsBulk: async (agentIds, projectId) => {
    for (const agentId of agentIds) {
      // Sequential execution keeps feedback predictable for the demo.
      await get().runAgent(agentId, projectId);
    }
    set({ selectedAgentIds: [] });
  },

  stopAgentsBulk: async (agentIds) => {
    for (const agentId of agentIds) {
      await get().stopAgent(agentId);
    }
    set({ selectedAgentIds: [] });
  },

  createAgent: async (agent) => {
    try {
      await ipcService.createAgent(agent);
      await get().refresh();
    } catch (error) {
      set({ error: error instanceof Error ? error.message : "Agent creation failed" });
    }
  },

  updateAgent: async (agent) => {
    try {
      await ipcService.updateAgent(agent);
      await get().refresh();
    } catch (error) {
      set({ error: error instanceof Error ? error.message : "Agent update failed" });
    }
  },

  deleteAgent: async (agentId) => {
    try {
      await ipcService.deleteAgent(agentId);
      await get().refresh();
    } catch (error) {
      set({ error: error instanceof Error ? error.message : "Agent deletion failed" });
    }
  },

  cloneAgent: async (agentId) => {
    const source = get().agents.find((agent) => agent.id === agentId);
    if (!source) {
      set({ error: `Agent ${agentId} not found` });
      return;
    }

    const baseAgent = (await ipcService.getAgents()).find((agent) => agent.id === agentId);
    if (!baseAgent) {
      set({ error: `Agent ${agentId} not found in configuration` });
      return;
    }

    const cloneSuffix = Math.floor(Math.random() * 10_000)
      .toString()
      .padStart(4, "0");

    await get().createAgent({
      ...baseAgent,
      id: `${baseAgent.id}_clone_${cloneSuffix}`,
      name: `${baseAgent.name} Clone`,
      status: "idle"
    });
  }
}));
