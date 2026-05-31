import { contextBridge, ipcRenderer } from "electron";

const controlTowerApi = {
  getAllAgents: () => ipcRenderer.invoke("agent:getAll"),
  createAgent: (agent: unknown) => ipcRenderer.invoke("agent:create", agent),
  updateAgent: (agent: unknown) => ipcRenderer.invoke("agent:update", agent),
  deleteAgent: (agentId: string) => ipcRenderer.invoke("agent:delete", agentId),
  stopAgent: (agentId: string) => ipcRenderer.invoke("agent:stop", agentId),
  runAgent: (agentId: string, projectId: string) => ipcRenderer.invoke("agent:run", agentId, projectId),
  getHangarData: () => ipcRenderer.invoke("hangar:getData"),
  getHangarAgentDetails: (agentId: string) => ipcRenderer.invoke("hangar:getAgentDetails", agentId),
  getProjectDataSummary: (projectId: string) => ipcRenderer.invoke("project-data-summary", projectId),
  getProjectDataTree: (projectId: string) => ipcRenderer.invoke("project-data-tree", projectId),
  readProjectDataFile: (projectId: string, filePath: string) => ipcRenderer.invoke("project-data-read", projectId, filePath),
  writeProjectDataFile: (projectId: string, filePath: string, content: string, encoding?: "utf8" | "base64") =>
    ipcRenderer.invoke("project-data-write", projectId, filePath, content, encoding),
  createProjectDataFile: (projectId: string, filePath: string, content?: string) =>
    ipcRenderer.invoke("project-data-create-file", projectId, filePath, content),
  createProjectDataFolder: (projectId: string, folderPath: string) =>
    ipcRenderer.invoke("project-data-create-folder", projectId, folderPath),
  deleteProjectDataPath: (projectId: string, targetPath: string) => ipcRenderer.invoke("project-data-delete", projectId, targetPath),
  renameProjectDataPath: (projectId: string, sourcePath: string, destinationPath: string) =>
    ipcRenderer.invoke("project-data-rename", projectId, sourcePath, destinationPath),
  restoreProjectDataPath: (projectId: string, trashedName: string, destinationPath: string) =>
    ipcRenderer.invoke("project-data-restore", projectId, trashedName, destinationPath),
  getDashboardData: () => ipcRenderer.invoke("dashboard:get"),
  openNativeFile: (filters?: { name: string; extensions: string[] }[]) =>
    ipcRenderer.invoke("native:openFile", filters),
  saveNativeFileAs: (defaultName?: string, defaultPath?: string) =>
    ipcRenderer.invoke("native:saveFileAs", defaultName, defaultPath),
  nativeWriteFile: (filePath: string, content: string, encoding?: "utf8" | "base64") =>
    ipcRenderer.invoke("native:writeFile", filePath, content, encoding),
  setWindowTitle: (title: string) =>
    ipcRenderer.invoke("window:setTitle", title),
  listProjectDataTrash: (projectId: string) =>
    ipcRenderer.invoke("project-data-list-trash", projectId),
  getProjectWorkspace: (projectId: string) =>
    ipcRenderer.invoke("project-data-get-workspace", projectId),
  linkProjectFolder: (projectId: string, copySandbox: boolean) =>
    ipcRenderer.invoke("project-data-link-folder", projectId, copySandbox),
  unlinkProjectFolder: (projectId: string) =>
    ipcRenderer.invoke("project-data-unlink-folder", projectId),
  listProjectTemplates: () =>
    ipcRenderer.invoke("project-data-list-templates"),
  initProjectFromTemplate: (projectId: string, templateId: string) =>
    ipcRenderer.invoke("project-data-init-template", projectId, templateId)
};

contextBridge.exposeInMainWorld("controlTower", controlTowerApi);
