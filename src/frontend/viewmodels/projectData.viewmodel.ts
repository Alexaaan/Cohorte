import { create } from "zustand";
import { ProjectDataFileContent, ProjectDataSummary, ProjectDataTreeNode, ProjectTemplate, TrashItem, WorkspaceInfo } from "../../shared/types";
import { ipcService } from "../services/ipc.service";

export interface NativeFileItem {
  name: string;
  path: string;
  type: "file" | "folder";
  size?: number;
  updatedAt?: string;
  extension?: string;
  projectId?: string;
}

interface ProjectDataViewModel {
  summary: ProjectDataSummary | null;
  tree: ProjectDataTreeNode[];
  currentFile: ProjectDataFileContent | null;
  currentFileContent: string;
  loading: boolean;
  saving: boolean;
  error: string | null;
  trash: TrashItem[];
  trashLoading: boolean;
  workspaceInfo: WorkspaceInfo | null;
  workspaceLoading: boolean;
  templates: ProjectTemplate[];
  templatesLoading: boolean;

  loadSummary: (projectId: string) => Promise<void>;
  loadTree: (projectId: string) => Promise<void>;
  openFile: (projectId: string, filePath: string) => Promise<void>;
  saveFile: (projectId: string, filePath: string, content: string, encoding?: "utf8" | "base64") => Promise<void>;
  saveFileNativeAs: (content: string, defaultName?: string) => Promise<void>;
  createFile: (projectId: string, filePath: string, content?: string) => Promise<void>;
  createFolder: (projectId: string, folderPath: string) => Promise<void>;
  deletePath: (projectId: string, filePath: string) => Promise<void>;
  renamePath: (projectId: string, sourcePath: string, destinationPath: string) => Promise<void>;
  openNativeFileDialog: (projectId: string) => Promise<void>;
  listTrash: (projectId: string) => Promise<void>;
  restoreFromTrash: (projectId: string, trashedName: string, destinationPath: string) => Promise<void>;
  loadWorkspace: (projectId: string) => Promise<void>;
  linkFolder: (projectId: string, copySandbox: boolean) => Promise<void>;
  unlinkFolder: (projectId: string) => Promise<void>;
  loadTemplates: () => Promise<void>;
  initTemplate: (projectId: string, templateId: string) => Promise<void>;
  clearFile: () => void;
  setCurrentFileContent: (content: string) => void;
}

function errorMessage(error: unknown, fallback: string): string {
  return error instanceof Error ? error.message : fallback;
}

export const useProjectDataViewModel = create<ProjectDataViewModel>((set, get) => ({
  summary: null,
  tree: [],
  currentFile: null,
  currentFileContent: "",
  loading: false,
  saving: false,
  error: null,
  trash: [],
  trashLoading: false,
  workspaceInfo: null,
  workspaceLoading: false,
  templates: [],
  templatesLoading: false,

  loadSummary: async (projectId: string) => {
    set({ loading: true, error: null });
    try {
      const summary = await ipcService.getProjectDataSummary(projectId);
      set({ summary, loading: false });
    } catch (error) {
      set({ loading: false, error: errorMessage(error, "Impossible de charger le résumé") });
    }
  },

  loadTree: async (projectId: string) => {
    set({ loading: true, error: null });
    try {
      const tree = await ipcService.getProjectDataTree(projectId);
      set({ tree, loading: false });
    } catch (error) {
      set({ loading: false, tree: [], error: errorMessage(error, "Impossible de charger l'arborescence") });
    }
  },

  openFile: async (projectId: string, filePath: string) => {
    set({ loading: true, error: null });
    try {
      const file = await ipcService.readProjectDataFile(projectId, filePath);
      set({ currentFile: file, currentFileContent: file.content, loading: false });
    } catch (error) {
      set({ loading: false, error: errorMessage(error, "Impossible d'ouvrir le fichier") });
    }
  },

  saveFile: async (projectId: string, filePath: string, content: string, encoding: "utf8" | "base64" = "utf8") => {
    set({ saving: true, error: null });
    try {
      const file = await ipcService.writeProjectDataFile(projectId, filePath, content, encoding);
      set({ currentFile: file, currentFileContent: file.content, saving: false });
      await get().loadSummary(projectId);
      await get().loadTree(projectId);
    } catch (error) {
      set({ saving: false, error: errorMessage(error, "Impossible d'enregistrer le fichier") });
    }
  },

  saveFileNativeAs: async (content: string, defaultName?: string) => {
    try {
      const result = await ipcService.saveNativeFileAs(defaultName);
      if (result.canceled || !result.filePath) return;
      await ipcService.nativeWriteFile(result.filePath, content, "utf8");
    } catch (error) {
      set({ error: errorMessage(error, "Impossible d'enregistrer le fichier") });
    }
  },

  createFile: async (projectId: string, filePath: string, content = "") => {
    set({ saving: true, error: null });
    try {
      const file = await ipcService.createProjectDataFile(projectId, filePath, content);
      set({ currentFile: file, currentFileContent: file.content, saving: false });
      await get().loadSummary(projectId);
      await get().loadTree(projectId);
    } catch (error) {
      set({ saving: false, error: errorMessage(error, "Impossible de créer le fichier") });
    }
  },

  createFolder: async (projectId: string, folderPath: string) => {
    set({ saving: true, error: null });
    try {
      const tree = await ipcService.createProjectDataFolder(projectId, folderPath);
      set({ tree, saving: false });
      await get().loadSummary(projectId);
    } catch (error) {
      set({ saving: false, error: errorMessage(error, "Impossible de créer le dossier") });
    }
  },

  deletePath: async (projectId: string, filePath: string) => {
    set({ saving: true, error: null });
    try {
      const tree = await ipcService.deleteProjectDataPath(projectId, filePath);
      const currentFile = get().currentFile;
      set({
        tree,
        saving: false,
        currentFile: currentFile?.path === filePath ? null : currentFile,
        currentFileContent: currentFile?.path === filePath ? "" : get().currentFileContent
      });
      await get().loadSummary(projectId);
    } catch (error) {
      set({ saving: false, error: errorMessage(error, "Impossible de déplacer dans la corbeille") });
    }
  },

  renamePath: async (projectId: string, sourcePath: string, destinationPath: string) => {
    set({ saving: true, error: null });
    try {
      const tree = await ipcService.renameProjectDataPath(projectId, sourcePath, destinationPath);
      set({ tree, saving: false });
      await get().loadSummary(projectId);
    } catch (error) {
      set({ saving: false, error: errorMessage(error, "Impossible de renommer") });
    }
  },

  openNativeFileDialog: async (projectId: string) => {
    set({ loading: true, error: null });
    try {
      const result = await ipcService.openNativeFile([
        { name: "Text & Markdown", extensions: ["md", "txt", "json", "ts", "tsx", "js", "jsx", "html", "css", "yaml", "yml", "csv"] },
        { name: "Tous les fichiers", extensions: ["*"] }
      ]);
      if (result.canceled || !result.filePath) {
        set({ loading: false });
        return;
      }
      const name = result.filePath.split(/[/\\]/).pop() ?? result.filePath;
      const ext = name.includes(".") ? `.${name.split(".").pop()}` : "";
      const fakeFile: ProjectDataFileContent = {
        path: result.filePath,
        name,
        extension: ext,
        encoding: result.encoding ?? "utf8",
        content: result.content ?? "",
        updatedAt: new Date().toISOString(),
        size: result.content?.length ?? 0,
        history: []
      };
      set({ currentFile: fakeFile, currentFileContent: result.content ?? "", loading: false });
      void ipcService.setWindowTitle(`${name} — Project Data System`);
    } catch (error) {
      set({ loading: false, error: errorMessage(error, "Impossible d'ouvrir le fichier") });
    }
  },

  listTrash: async (projectId: string) => {
    set({ trashLoading: true });
    try {
      const trash = await ipcService.listProjectDataTrash(projectId);
      set({ trash, trashLoading: false });
    } catch {
      set({ trash: [], trashLoading: false });
    }
  },

  restoreFromTrash: async (projectId: string, trashedName: string, destinationPath: string) => {
    set({ saving: true, error: null });
    try {
      const tree = await ipcService.restoreProjectDataPath(projectId, trashedName, destinationPath);
      set({ tree, saving: false });
      await get().loadSummary(projectId);
      await get().listTrash(projectId);
    } catch (error) {
      set({ saving: false, error: errorMessage(error, "Impossible de restaurer") });
    }
  },

  loadWorkspace: async (projectId: string) => {
    set({ workspaceLoading: true });
    try {
      const workspaceInfo = await ipcService.getProjectWorkspace(projectId);
      set({ workspaceInfo, workspaceLoading: false });
    } catch {
      set({ workspaceLoading: false });
    }
  },

  linkFolder: async (projectId: string, copySandbox: boolean) => {
    set({ workspaceLoading: true, error: null });
    try {
      const workspaceInfo = await ipcService.linkProjectFolder(projectId, copySandbox);
      if (!workspaceInfo) { set({ workspaceLoading: false }); return; }
      set({ workspaceInfo, workspaceLoading: false });
      await get().loadTree(projectId);
      await get().loadSummary(projectId);
    } catch (error) {
      set({ workspaceLoading: false, error: errorMessage(error, "Impossible de lier le dossier") });
    }
  },

  unlinkFolder: async (projectId: string) => {
    set({ workspaceLoading: true, error: null });
    try {
      const workspaceInfo = await ipcService.unlinkProjectFolder(projectId);
      set({ workspaceInfo, workspaceLoading: false, currentFile: null, currentFileContent: "" });
      await get().loadTree(projectId);
      await get().loadSummary(projectId);
    } catch (error) {
      set({ workspaceLoading: false, error: errorMessage(error, "Impossible de délier le dossier") });
    }
  },

  loadTemplates: async () => {
    set({ templatesLoading: true });
    try {
      const templates = await ipcService.listProjectTemplates();
      set({ templates, templatesLoading: false });
    } catch {
      set({ templatesLoading: false });
    }
  },

  initTemplate: async (projectId: string, templateId: string) => {
    set({ saving: true, error: null });
    try {
      const tree = await ipcService.initProjectFromTemplate(projectId, templateId);
      set({ tree, saving: false });
      await get().loadSummary(projectId);
    } catch (error) {
      set({ saving: false, error: errorMessage(error, "Impossible d'initialiser le template") });
    }
  },

  clearFile: () => set({ currentFile: null, currentFileContent: "" }),

  setCurrentFileContent: (content: string) => set({ currentFileContent: content })
}));
