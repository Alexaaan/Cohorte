import crypto from "node:crypto";
import { BrowserWindow, ipcMain } from "electron";
import { AppContainer } from "../application/AppContainer";
import { Agent } from "../domain/entities/Agent";
import { NativeFileSystemService } from "../infrastructure/services/NativeFileSystemService";

export function registerIpcHandlers(mainWindow: BrowserWindow, container: AppContainer): () => void {
  const nativeFs = new NativeFileSystemService();
  nativeFs.setActiveWindow(mainWindow);

  const handle = <TArgs extends unknown[], TResult>(
    channel: string,
    listener: (...args: TArgs) => Promise<TResult> | TResult
  ): void => {
    ipcMain.removeHandler(channel);
    ipcMain.handle(channel, (_event, ...args: TArgs) => listener(...args));
  };

  handle("agent:getAll", () => container.configService.getAllAgents());
  handle("agent:run", (agentId: string, projectId: string) => {
    const start = Date.now();
    const agent = container.configService.updateAgentStatus(agentId, "success");
    const session = {
      id: crypto.randomUUID(),
      agentId: agent.id,
      projectId,
      status: "success" as const,
      prUrl: null,
      durationMs: Date.now() - start
    };
    container.databaseService.createAgentSession(session);
    return session;
  });
  handle("project-data-summary", (projectId: string) => container.projectDataService.summary(projectId));
  handle("project-data-tree", (projectId: string) => container.projectDataService.tree(projectId));
  handle("project-data-read", (projectId: string, filePath: string) => container.projectDataService.read(projectId, filePath));
  handle("project-data-write", (projectId: string, filePath: string, content: string, encoding?: "utf8" | "base64") =>
    container.projectDataService.write(projectId, filePath, content, encoding)
  );
  handle("project-data-create-file", (projectId: string, filePath: string, content?: string) =>
    container.projectDataService.createFile(projectId, filePath, content)
  );
  handle("project-data-create-folder", (projectId: string, folderPath: string) =>
    container.projectDataService.createFolder(projectId, folderPath)
  );
  handle("project-data-delete", (projectId: string, targetPath: string) => container.projectDataService.delete(projectId, targetPath));
  handle("project-data-rename", (projectId: string, sourcePath: string, destinationPath: string) =>
    container.projectDataService.rename(projectId, sourcePath, destinationPath)
  );
  handle("project-data-restore", (projectId: string, trashedName: string, destinationPath: string) =>
    container.projectDataService.restore(projectId, trashedName, destinationPath)
  );
  handle("project-data-list-trash", (projectId: string) =>
    container.projectDataService.listTrash(projectId)
  );
  handle("project-data-get-workspace", (projectId: string) =>
    container.projectDataService.getWorkspaceInfo(projectId)
  );
  handle("project-data-link-folder", async (projectId: string, copySandbox: boolean) => {
    const result = await nativeFs.selectFolderDialog("Lier un dossier au projet");
    if (result.canceled || !result.filePath) return null;
    return container.projectDataService.linkNativeFolder(projectId, result.filePath, copySandbox);
  });
  handle("project-data-unlink-folder", (projectId: string) =>
    container.projectDataService.unlinkNativeFolder(projectId)
  );
  handle("project-data-list-templates", () =>
    container.projectDataService.listTemplates()
  );
  handle("project-data-init-template", (projectId: string, templateId: string) =>
    container.projectDataService.initFromTemplate(projectId, templateId)
  );
  handle("native:openFile", (filters?: { name: string; extensions: string[] }[]) => nativeFs.openFileDialog(filters));
  handle("native:saveFileAs", (defaultName?: string, defaultPath?: string) => nativeFs.saveFileDialog(defaultName, defaultPath));
  handle("native:writeFile", (filePath: string, content: string, encoding: "utf8" | "base64" = "utf8") =>
    nativeFs.writeFile(filePath, content, encoding)
  );
  handle("window:setTitle", (title: string) => {
    if (!mainWindow.isDestroyed()) mainWindow.setTitle(title);
    return title;
  });

  handle("agent:create", (agent: Agent) => container.configService.createAgent(agent));
  handle("agent:update", (agent: Agent) => container.configService.updateAgent(agent));
  handle("agent:delete", (agentId: string) => container.configService.deleteAgent(agentId));
  handle("agent:stop", (agentId: string) => {
    container.configService.updateAgentStatus(agentId, "idle");
    return container.configService.getAllAgents();
  });
  handle("hangar:getData", () => {
    const agents = container.configService.getAllAgents();
    const byId = new Map(agents.map((agent) => [agent.id, agent]));
    const latestSessions = container.databaseService.getLatestSessionsByAgent();
    const metrics = {
      totalAgents: agents.length,
      activeAgents: agents.filter((agent) => agent.status === "running").length,
      sessionsInProgress: container.databaseService.getRunningSessionCount(),
      successRateGlobal: container.databaseService.getGlobalSuccessRate(),
      agentsWithoutManager: agents.filter((agent) => !agent.managerId).length
    };

    const hangarAgents = agents.map((agent) => {
      const latest = latestSessions[agent.id];
      const manager = agent.managerId ? byId.get(agent.managerId) : null;
      return {
        id: agent.id,
        name: agent.name,
        role: agent.role,
        managerId: agent.managerId,
        managerName: manager?.name ?? null,
        level: agent.level,
        description: agent.description,
        targetRepo: agent.targetRepo,
        config: agent.config,
        status: agent.status,
        lastSessionStatus: latest?.status ?? null,
        lastSessionDurationMs: latest?.durationMs ?? null,
        lastSessionAt: latest?.createdAt ?? null,
        lastSessionProjectId: latest?.projectId ?? null
      };
    });

    return {
      metrics,
      agents: hangarAgents
    };
  });
  handle("hangar:getAgentDetails", (agentId: string) => {
    const agent = container.configService.getAllAgents().find((item) => item.id === agentId);
    if (!agent) {
      throw new Error(`Agent ${agentId} not found`);
    }
    const metrics = container.databaseService.getAgentMetrics(agentId);
    return {
      agentId,
      description: agent.description ?? "No description provided.",
      successRate: metrics.successRate,
      averageDurationMs: metrics.averageDurationMs,
      totalSessions: metrics.totalSessions
    };
  });
  handle("dashboard:get", async () => {
    const agents = container.configService.getAllAgents();
    const agentsById = new Map(agents.map((agent) => [agent.id, agent]));
    const managerIds = new Set(agents.map((agent) => agent.managerId).filter((value): value is string => Boolean(value)));
    const managerCount = agents.filter((agent) => managerIds.has(agent.id)).length;
    const childAgentCount = agents.filter((agent) => agent.managerId !== null).length;
    const sessionStats = container.databaseService.getSessionStats();
    const projectId = "project_default";
    const [projectSummary, workspaceInfo] = await Promise.all([
      container.projectDataService.summary(projectId),
      container.projectDataService.getWorkspaceInfo(projectId)
    ]);
    const context = projectSummary.context ?? {};

    return {
      totalAgents: agents.length,
      managerCount,
      childAgentCount,
      totalSessions: sessionStats.total,
      successfulSessions: sessionStats.success,
      failedSessions: sessionStats.error,
      lastSessionMinutesAgo: container.databaseService.getLastSessionMinutesAgo(),
      projectData: {
        projectId,
        projectName: typeof context.projectName === "string" ? context.projectName : null,
        exists: projectSummary.exists,
        workspaceMode: workspaceInfo.mode,
        completeness: projectSummary.completeness,
        totalFiles: projectSummary.totalFiles,
        totalFolders: projectSummary.totalFolders,
        lastUpdated: projectSummary.lastUpdated,
        primaryLanguage: typeof context.primaryLanguage === "string" ? context.primaryLanguage : null
      },
      recentSessions: container.databaseService.getRecentAgentSessions(5).map((session) => ({
        ...session,
        agentName: agentsById.get(session.agentId)?.name ?? session.agentId
      }))
    };
  });

  const unsubscribeConfig = container.configService.onChange((agents) => {
    if (!mainWindow.isDestroyed()) {
      mainWindow.webContents.send("agent:changed", agents);
    }
  });

  return () => {
    unsubscribeConfig();
  };
}
