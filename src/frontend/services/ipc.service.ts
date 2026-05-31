import {
  Agent,
  HangarAgentDetails,
  HangarData,
  AgentSession,
  DashboardData,
  OpenFileResult,
  ProjectDataFileContent,
  ProjectDataSummary,
  ProjectDataTreeNode,
  ProjectTemplate,
  SaveFileResult,
  TrashItem,
  WorkspaceInfo
} from "../../shared/types";

function getBridge() {
  if (!window.controlTower) {
    throw new Error("Preload bridge is unavailable.");
  }
  return window.controlTower;
}

export const ipcService = {
  getAgents(): Promise<Agent[]> {
    return getBridge().getAllAgents();
  },
  createAgent(agent: Agent): Promise<Agent[]> {
    return getBridge().createAgent(agent);
  },
  updateAgent(agent: Agent): Promise<Agent[]> {
    return getBridge().updateAgent(agent);
  },
  deleteAgent(agentId: string): Promise<Agent[]> {
    return getBridge().deleteAgent(agentId);
  },
  stopAgent(agentId: string): Promise<Agent[]> {
    return getBridge().stopAgent(agentId);
  },
  runAgent(agentId: string, projectId: string): Promise<AgentSession> {
    return getBridge().runAgent(agentId, projectId);
  },
  getHangarData(): Promise<HangarData> {
    return getBridge().getHangarData();
  },
  getHangarAgentDetails(agentId: string): Promise<HangarAgentDetails> {
    return getBridge().getHangarAgentDetails(agentId);
  },
  getProjectDataSummary(projectId: string): Promise<ProjectDataSummary> {
    return getBridge().getProjectDataSummary(projectId);
  },
  getProjectDataTree(projectId: string): Promise<ProjectDataTreeNode[]> {
    return getBridge().getProjectDataTree(projectId);
  },
  readProjectDataFile(projectId: string, path: string): Promise<ProjectDataFileContent> {
    return getBridge().readProjectDataFile(projectId, path);
  },
  writeProjectDataFile(projectId: string, path: string, content: string, encoding?: "utf8" | "base64"): Promise<ProjectDataFileContent> {
    return getBridge().writeProjectDataFile(projectId, path, content, encoding);
  },
  createProjectDataFile(projectId: string, path: string, content?: string): Promise<ProjectDataFileContent> {
    return getBridge().createProjectDataFile(projectId, path, content);
  },
  createProjectDataFolder(projectId: string, path: string): Promise<ProjectDataTreeNode[]> {
    return getBridge().createProjectDataFolder(projectId, path);
  },
  deleteProjectDataPath(projectId: string, path: string): Promise<ProjectDataTreeNode[]> {
    return getBridge().deleteProjectDataPath(projectId, path);
  },
  renameProjectDataPath(projectId: string, sourcePath: string, destinationPath: string): Promise<ProjectDataTreeNode[]> {
    return getBridge().renameProjectDataPath(projectId, sourcePath, destinationPath);
  },
  restoreProjectDataPath(projectId: string, trashedName: string, destinationPath: string): Promise<ProjectDataTreeNode[]> {
    return getBridge().restoreProjectDataPath(projectId, trashedName, destinationPath);
  },
  getDashboardData(): Promise<DashboardData> {
    return getBridge().getDashboardData();
  },
  openNativeFile(filters?: { name: string; extensions: string[] }[]): Promise<OpenFileResult> {
    return getBridge().openNativeFile(filters);
  },
  saveNativeFileAs(defaultName?: string, defaultPath?: string): Promise<SaveFileResult> {
    return getBridge().saveNativeFileAs(defaultName, defaultPath);
  },
  nativeWriteFile(filePath: string, content: string, encoding?: "utf8" | "base64"): Promise<void> {
    return getBridge().nativeWriteFile(filePath, content, encoding);
  },
  setWindowTitle(title: string): Promise<string> {
    return getBridge().setWindowTitle(title);
  },
  listProjectDataTrash(projectId: string): Promise<TrashItem[]> {
    return getBridge().listProjectDataTrash(projectId);
  },
  getProjectWorkspace(projectId: string): Promise<WorkspaceInfo> {
    return getBridge().getProjectWorkspace(projectId);
  },
  linkProjectFolder(projectId: string, copySandbox: boolean): Promise<WorkspaceInfo | null> {
    return getBridge().linkProjectFolder(projectId, copySandbox);
  },
  unlinkProjectFolder(projectId: string): Promise<WorkspaceInfo> {
    return getBridge().unlinkProjectFolder(projectId);
  },
  listProjectTemplates(): Promise<ProjectTemplate[]> {
    return getBridge().listProjectTemplates();
  },
  initProjectFromTemplate(projectId: string, templateId: string): Promise<ProjectDataTreeNode[]> {
    return getBridge().initProjectFromTemplate(projectId, templateId);
  }
};
