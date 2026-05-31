export type AgentStatus = "idle" | "running" | "success" | "error";

export interface AgentConfig {
  avatar: string;
  color: string;
}

export interface Agent {
  id: string;
  name: string;
  role: string;
  status: AgentStatus;
  level: number;
  description?: string;
  systemPrompt?: string;
  managerId: string | null;
  targetRepo: string;
  config: AgentConfig;
}

export interface ProjectDataTreeNode {
  name: string;
  path: string;
  type: "file" | "folder";
  extension?: string;
  size?: number;
  updatedAt?: string;
  children?: ProjectDataTreeNode[];
}

export interface ProjectDataSummary {
  projectId: string;
  exists: boolean;
  completeness: number;
  lastUpdated: string | null;
  totalFiles: number;
  totalFolders: number;
  files: string[];
  context: Record<string, unknown> | null;
}

export interface ProjectDataFileHistoryEntry {
  id: string;
  timestamp: string;
  size: number;
  action: string;
}

export interface ProjectDataFileContent {
  path: string;
  name: string;
  extension: string;
  encoding: "utf8" | "base64";
  content: string;
  updatedAt: string;
  size: number;
  history: ProjectDataFileHistoryEntry[];
}

export interface AgentSession {
  id: string;
  agentId: string;
  projectId: string;
  status: "success" | "error";
  prUrl: string | null;
  durationMs: number;
}

export interface DashboardData {
  totalAgents: number;
  managerCount: number;
  childAgentCount: number;
  totalSessions: number;
  successfulSessions: number;
  failedSessions: number;
  lastSessionMinutesAgo: number | null;
  projectData: {
    projectId: string;
    projectName: string | null;
    exists: boolean;
    workspaceMode: "sandbox" | "native";
    completeness: number;
    totalFiles: number;
    totalFolders: number;
    lastUpdated: string | null;
    primaryLanguage: string | null;
  };
  recentSessions: Array<{
    agentId: string;
    agentName: string;
    status: "success" | "error";
    durationMs: number;
  }>;
}

export interface HangarMetrics {
  totalAgents: number;
  activeAgents: number;
  sessionsInProgress: number;
  successRateGlobal: number;
  agentsWithoutManager: number;
}

export interface HangarAgentListItem {
  id: string;
  name: string;
  role: string;
  managerId: string | null;
  managerName: string | null;
  level: number;
  description?: string;
  targetRepo: string;
  config: AgentConfig;
  status: AgentStatus;
  lastSessionStatus: "success" | "error" | null;
  lastSessionDurationMs: number | null;
  lastSessionAt: string | null;
  lastSessionProjectId: string | null;
}

export interface HangarData {
  metrics: HangarMetrics;
  agents: HangarAgentListItem[];
}

export interface HangarAgentDetails {
  agentId: string;
  description: string;
  successRate: number;
  averageDurationMs: number;
  totalSessions: number;
}

export interface WorkspaceInfo {
  mode: "sandbox" | "native";
  workspacePath?: string;
  linkedAt?: string;
}

export interface ProjectTemplateFolder {
  name: string;
  role: "read" | "write" | "both" | "track" | "context";
  description: string;
}

export interface ProjectTemplate {
  id: string;
  name: string;
  description: string;
  useCase: string;
  folders: ProjectTemplateFolder[];
  files: Array<{ path: string; content: string }>;
}

export interface TrashItem {
  trashedName: string;
  originalPath: string;
  trashedAt: string;
  size: number;
  type: "file" | "folder";
}

export interface OpenFileResult {
  canceled: boolean;
  filePath?: string;
  content?: string;
  encoding?: "utf8" | "base64";
}

export interface SaveFileResult {
  canceled: boolean;
  filePath?: string;
}

export interface ControlTowerAPI {
  getAllAgents: () => Promise<Agent[]>;
  createAgent: (agent: Agent) => Promise<Agent[]>;
  updateAgent: (agent: Agent) => Promise<Agent[]>;
  deleteAgent: (agentId: string) => Promise<Agent[]>;
  runAgent: (agentId: string, projectId: string) => Promise<AgentSession>;
  getProjectDataSummary: (projectId: string) => Promise<ProjectDataSummary>;
  getProjectDataTree: (projectId: string) => Promise<ProjectDataTreeNode[]>;
  readProjectDataFile: (projectId: string, path: string) => Promise<ProjectDataFileContent>;
  writeProjectDataFile: (projectId: string, path: string, content: string, encoding?: "utf8" | "base64") => Promise<ProjectDataFileContent>;
  createProjectDataFile: (projectId: string, path: string, content?: string) => Promise<ProjectDataFileContent>;
  createProjectDataFolder: (projectId: string, path: string) => Promise<ProjectDataTreeNode[]>;
  deleteProjectDataPath: (projectId: string, path: string) => Promise<ProjectDataTreeNode[]>;
  renameProjectDataPath: (projectId: string, sourcePath: string, destinationPath: string) => Promise<ProjectDataTreeNode[]>;
  restoreProjectDataPath: (projectId: string, trashedName: string, destinationPath: string) => Promise<ProjectDataTreeNode[]>;
  getDashboardData: () => Promise<DashboardData>;
  getHangarData: () => Promise<HangarData>;
  getHangarAgentDetails: (agentId: string) => Promise<HangarAgentDetails>;
  stopAgent: (agentId: string) => Promise<Agent[]>;
  listProjectDataTrash: (projectId: string) => Promise<TrashItem[]>;
  getProjectWorkspace: (projectId: string) => Promise<WorkspaceInfo>;
  linkProjectFolder: (projectId: string, copySandbox: boolean) => Promise<WorkspaceInfo | null>;
  unlinkProjectFolder: (projectId: string) => Promise<WorkspaceInfo>;
  listProjectTemplates: () => Promise<ProjectTemplate[]>;
  initProjectFromTemplate: (projectId: string, templateId: string) => Promise<ProjectDataTreeNode[]>;
  openNativeFile: (filters?: { name: string; extensions: string[] }[]) => Promise<OpenFileResult>;
  saveNativeFileAs: (defaultName?: string, defaultPath?: string) => Promise<SaveFileResult>;
  nativeWriteFile: (filePath: string, content: string, encoding?: "utf8" | "base64") => Promise<void>;
  setWindowTitle: (title: string) => Promise<string>;
}
