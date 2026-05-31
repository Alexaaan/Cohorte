import fs from "fs/promises";
import path from "path";

// ─── Public types (re-exported for IPC) ──────────────────────────────────────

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

export interface ProjectDataFileContent {
  path: string;
  name: string;
  extension: string;
  encoding: "utf8" | "base64";
  content: string;
  updatedAt: string;
  size: number;
  history: Array<{ id: string; timestamp: string; size: number; action: string }>;
}

export interface TrashItem {
  trashedName: string;
  originalPath: string;
  trashedAt: string;
  size: number;
  type: "file" | "folder";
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

// ─── Internal ─────────────────────────────────────────────────────────────────

export class ProjectDataNotFoundError extends Error {
  constructor(projectId: string) {
    super(`Project data not found for projectId="${projectId}"`);
    this.name = "ProjectDataNotFoundError";
  }
}

// Files that count toward project completeness (root or anywhere in the tree)
const REQUIRED_FILES = ["project_context.json", "README.md", "Context/vision.md"];

/** Dirs always hidden in sandbox mode (internal bookkeeping). */
const SANDBOX_HIDDEN = new Set([".trash", ".history"]);

/** Dirs hidden when browsing a native workspace (huge/irrelevant). */
const NATIVE_IGNORED = new Set([
  ".trash", ".history",
  "node_modules", ".git", "dist", "build", ".next", ".nuxt",
  "__pycache__", ".venv", "venv", ".cache", "coverage", ".turbo"
]);

const MAX_NATIVE_DEPTH = 5;

// ─── Project Templates ────────────────────────────────────────────────────────

const PROJECT_TEMPLATES: ProjectTemplate[] = [
  {
    id: "simple",
    name: "Projet Simple",
    description: "Structure légère pour démarrer rapidement.",
    useCase: "Idéal pour un projet personnel, une preuve de concept ou un livrable unique.",
    folders: [
      { name: "Context", role: "context", description: "Vision, architecture et stack — lu par tous les agents" },
      { name: "Reports", role: "write", description: "Comptes-rendus produits par les agents" },
      { name: "Deliverables", role: "write", description: "Livrables finaux du projet" }
    ],
    files: [
      { path: "project_context.json", content: JSON.stringify({ projectName: "Mon Projet", version: "0.1.0", status: "active", primaryLanguage: "TypeScript", lastUpdated: new Date().toISOString() }, null, 2) },
      { path: "README.md", content: `# Mon Projet\n\n> Projet initialisé avec le template **Projet Simple**.\n\n## Structure\n\n- **Context/** — Documents de référence pour les agents\n- **Reports/** — Rapports produits automatiquement\n- **Deliverables/** — Livrables finaux\n` },
      { path: "Context/vision.md", content: `# Vision Projet\n\n## Objectif\n[Décrivez l'objectif principal du projet]\n\n## Valeur apportée\n[Décrivez la valeur pour les utilisateurs]\n\n## Vision long terme\n[Décrivez où vous voulez aller dans 12-18 mois]\n` },
      { path: "Context/architecture.md", content: `# Architecture\n\n## Stack technique\n- Frontend :\n- Backend :\n- Base de données :\n\n## Services principaux\n[Décrivez les services clés]\n\n## Intégrations\n[Listez les APIs et services tiers]\n` },
      { path: "Context/stack.md", content: `# Stack & Tooling\n\n## Languages\n- \n\n## Frameworks\n- \n\n## Outils de déploiement\n- \n\n## Conventions\n- \n` },
      { path: "Reports/.gitkeep", content: "" },
      { path: "Deliverables/.gitkeep", content: "" }
    ]
  },
  {
    id: "orchestration-ia",
    name: "Orchestration IA",
    description: "Structure complète pour l'orchestration multi-agents.",
    useCase: "Idéal pour les projets complexes où plusieurs agents collaborent en lisant et écrivant dans des zones définies.",
    folders: [
      { name: "Context", role: "context", description: "Vision, architecture, roadmap — lu par tous les agents au démarrage" },
      { name: "Knowledge", role: "read", description: "Documentation de référence et mémoire long terme" },
      { name: "Tasks", role: "both", description: "Backlog et tâches à effectuer — lu et mis à jour par les agents" },
      { name: "Reports", role: "write", description: "Comptes-rendus daily/weekly produits automatiquement" },
      { name: "Bugs", role: "track", description: "Bugs détectés — alimenté par les agents QA" },
      { name: "Incidents", role: "write", description: "Blocages et échecs — créés automatiquement si un agent échoue" },
      { name: "Decisions", role: "read", description: "Décisions importantes — consultées avant chaque action critique" },
      { name: "Logs", role: "write", description: "Traces techniques brutes" },
      { name: "Deliverables", role: "write", description: "Livrables finaux validés" },
      { name: "Agent Outputs", role: "write", description: "Sorties brutes de chaque agent par session" }
    ],
    files: [
      { path: "project_context.json", content: JSON.stringify({ projectName: "Mon Projet IA", version: "0.1.0", status: "active", primaryLanguage: "TypeScript", orchestrationMode: true, importantFiles: ["Context/vision.md", "Context/architecture.md", "Context/roadmap.md"], lastUpdated: new Date().toISOString() }, null, 2) },
      { path: "README.md", content: `# Mon Projet IA\n\n> Projet initialisé avec le template **Orchestration IA**.\n\n## Structure sémantique\n\n| Dossier | Rôle | Usage agent |\n|---|---|---|\n| Context | Contexte | Lecture au démarrage |\n| Knowledge | Mémoire | Lecture |\n| Tasks | Backlog | Lecture + Écriture |\n| Reports | Rapports | Écriture |\n| Bugs | Suivi bugs | Tracking |\n| Incidents | Blocages | Écriture auto |\n| Decisions | Décisions | Lecture |\n| Deliverables | Livrables | Écriture |\n| Agent Outputs | Sorties | Écriture |\n` },
      { path: "Context/vision.md", content: `# Vision Projet\n\n## Objectif\n[Décrivez l'objectif principal]\n\n## Valeur apportée\n[Valeur utilisateur]\n\n## Vision long terme\n[Où allez-vous dans 12-18 mois]\n` },
      { path: "Context/architecture.md", content: `# Architecture\n\n## Stack technique\n- Frontend :\n- Backend :\n- Base de données :\n\n## Services principaux\n[Services clés]\n\n## Intégrations\n[APIs et services tiers]\n` },
      { path: "Context/stack.md", content: `# Stack & Tooling\n\n## Languages\n\n## Frameworks\n\n## Déploiement\n\n## Conventions\n` },
      { path: "Context/roadmap.md", content: `# Roadmap\n\n## Phase 1 — MVP\n- [ ] \n- [ ] \n\n## Phase 2 — Consolidation\n- [ ] \n\n## Phase 3 — Scale\n- [ ] \n` },
      { path: "Context/constraints.md", content: `# Contraintes\n\n## Contraintes techniques\n- \n\n## Contraintes métier\n- \n\n## Non-goals\n- \n` },
      { path: "Context/glossary.md", content: `# Glossaire\n\n| Terme | Définition |\n|---|---|\n| | |\n` },
      { path: "Knowledge/README.md", content: `# Knowledge Base\n\nCe dossier contient la documentation de référence et la mémoire long terme du projet.\n\nAjoutez ici tout document qu'un agent doit pouvoir consulter.\n` },
      { path: "Tasks/backlog.md", content: `# Backlog\n\n## 🔴 Haute priorité\n- [ ] \n\n## 🟡 Moyenne priorité\n- [ ] \n\n## 🟢 Basse priorité\n- [ ] \n\n## ✅ Terminé\n` },
      { path: "Reports/README.md", content: `# Reports\n\nLes agents déposent leurs rapports ici.\n\nStructure :\n- **daily/** — Rapports journaliers\n- **weekly/** — Synthèses hebdomadaires\n- **investigations/** — Analyses approfondies\n` },
      { path: "Reports/daily/.gitkeep", content: "" },
      { path: "Reports/weekly/.gitkeep", content: "" },
      { path: "Reports/investigations/.gitkeep", content: "" },
      { path: "Bugs/README.md", content: `# Bugs\n\nTraçabilité des bugs détectés par les agents QA.\n\nFormat suggéré : BUG-XXXXX.md\n\n## Ouverture d'un bug\n\n\`\`\`\n# BUG-00001\n\n**Agent :** QA Engineer  \n**Date :** YYYY-MM-DD  \n**Sévérité :** Critical / High / Medium / Low  \n**Status :** Open / In Progress / Resolved  \n\n## Description\n\n## Reproduction\n\n## Contexte\n\`\`\`\n` },
      { path: "Incidents/README.md", content: `# Incidents\n\nCréés automatiquement quand un agent échoue ou est bloqué.\n\nFormat : INC-XXXXX.md\n\n\`\`\`\n# INC-00001\n\n**Agent :** [nom]  \n**Date :** YYYY-MM-DD  \n**Status :** Open / Resolved  \n\n## Erreur\n\n## Cause\n\n## Tentatives\n\n## Actions recommandées\n\`\`\`\n` },
      { path: "Decisions/README.md", content: `# Decisions\n\nEnregistrez ici les décisions importantes du projet.\n\nFormat : YYYY-MM-DD-sujet.md\n\n\`\`\`\n# Décision : [Titre]\n\n**Date :** YYYY-MM-DD  \n**Décideur :** [Qui]  \n**Status :** Active / Superseded  \n\n## Contexte\n\n## Décision\n\n## Conséquences\n\`\`\`\n` },
      { path: "Logs/.gitkeep", content: "" },
      { path: "Deliverables/.gitkeep", content: "" },
      { path: "Agent Outputs/.gitkeep", content: "" }
    ]
  }
];

// ─── Service ──────────────────────────────────────────────────────────────────

export class ProjectDataService {
  constructor(private readonly userDataDir: string) {}

  // ── Paths ──────────────────────────────────────────────────────────────────

  private sandboxPath(projectId: string): string {
    if (!projectId || /[/\\:*?"<>|]/.test(projectId)) throw new Error("Invalid project ID");
    return path.join(this.userDataDir, "project_data", projectId);
  }

  private metaConfigPath(projectId: string): string {
    return path.join(this.userDataDir, "project_meta", projectId, "config.json");
  }

  /** Resolves the effective base directory (sandbox or linked native folder). */
  private async resolveProjectBase(projectId: string): Promise<string> {
    const info = await this.readWorkspaceConfig(projectId);
    if (info.mode === "native" && info.workspacePath) {
      try {
        await fs.access(info.workspacePath);
        return info.workspacePath;
      } catch {
        // Native folder disappeared → revert to sandbox silently
        await this.writeWorkspaceConfig(projectId, { mode: "sandbox" });
      }
    }
    return this.sandboxPath(projectId);
  }

  /** Path-traversal-safe resolve inside base. */
  private async resolveInside(projectId: string, relativePath = ""): Promise<string> {
    if (path.isAbsolute(relativePath) || relativePath.split(/[\\/]/).includes("..")) {
      throw new Error("Invalid project data path");
    }
    const base = path.resolve(await this.resolveProjectBase(projectId));
    const resolved = path.resolve(base, relativePath);
    if (resolved !== base && !resolved.startsWith(`${base}${path.sep}`)) {
      throw new Error("Invalid project data path");
    }
    return resolved;
  }

  // ── Workspace config ───────────────────────────────────────────────────────

  private async readWorkspaceConfig(projectId: string): Promise<WorkspaceInfo> {
    try {
      const raw = await fs.readFile(this.metaConfigPath(projectId), "utf-8");
      return JSON.parse(raw) as WorkspaceInfo;
    } catch {
      return { mode: "sandbox" };
    }
  }

  private async writeWorkspaceConfig(projectId: string, info: WorkspaceInfo): Promise<void> {
    const p = this.metaConfigPath(projectId);
    await fs.mkdir(path.dirname(p), { recursive: true });
    await fs.writeFile(p, JSON.stringify(info, null, 2), "utf-8");
  }

  async getWorkspaceInfo(projectId: string): Promise<WorkspaceInfo> {
    const info = await this.readWorkspaceConfig(projectId);
    if (info.mode === "native" && info.workspacePath) {
      try {
        await fs.access(info.workspacePath);
        return info;
      } catch {
        await this.writeWorkspaceConfig(projectId, { mode: "sandbox" });
        return { mode: "sandbox" };
      }
    }
    return { mode: "sandbox" };
  }

  /**
   * Link a native folder to the project.
   * If copySandbox is true, copies sandbox files that do NOT already exist in the target.
   */
  async linkNativeFolder(projectId: string, nativePath: string, copySandbox = true): Promise<WorkspaceInfo> {
    await fs.access(nativePath); // throws if folder doesn't exist
    if (copySandbox) {
      const sandbox = this.sandboxPath(projectId);
      try {
        await fs.access(sandbox);
        await copyDirMissing(sandbox, nativePath);
      } catch {
        // Sandbox folder not yet initialized — skip copy
      }
    }
    const info: WorkspaceInfo = { mode: "native", workspacePath: nativePath, linkedAt: new Date().toISOString() };
    await this.writeWorkspaceConfig(projectId, info);
    return info;
  }

  /** Revert to sandbox mode (does not delete native files). */
  async unlinkNativeFolder(projectId: string): Promise<WorkspaceInfo> {
    await this.writeWorkspaceConfig(projectId, { mode: "sandbox" });
    return { mode: "sandbox" };
  }

  // ── Seed / bootstrap ───────────────────────────────────────────────────────

  private readonly MOCK_FILES: Record<string, string> = {
    "project_context.json": JSON.stringify(
      {
        id: "ctx_mock",
        projectName: "Mon Projet",
        version: "0.1.0",
        status: "active",
        owner: "team",
        primaryLanguage: "TypeScript",
        importantFiles: ["architecture.md", "business_rules.md"],
        lastUpdated: new Date().toISOString()
      },
      null,
      2
    ),
    "architecture.md": `# Architecture\n\n## Stack\n- Frontend: React + Vite + TailwindCSS\n- Backend: Electron 35\n- Database: SQLite (better-sqlite3)\n\n## Services\nProjectData, Config, Database\n`,
    "business_rules.md": `# Règles métier\n\n- Chaque agent a un ID et un rôle uniques.\n- Les données projet sont stockées localement.\n`,
    "README.md": `# Project Data\n\nGérez vos fichiers projet, notes et documents.\n\n> Ce dossier est en mode **sandbox** — vos fichiers restent dans l'app jusqu'à ce que vous liiez un dossier natif.\n`,
    "notes/todo.md": `# TODO\n\n- [ ] Configurer les agents\n- [ ] Documenter l'architecture\n- [ ] Lier ce projet à un dossier natif\n`
  };

  private async ensureBase(projectId: string): Promise<string> {
    const base = path.resolve(await this.resolveProjectBase(projectId));
    try {
      const stat = await fs.stat(base);
      if (!stat.isDirectory()) throw new ProjectDataNotFoundError(projectId);
      return base;
    } catch (err) {
      if ((err as Error & { code?: string }).code === "ENOENT") {
        await fs.mkdir(base, { recursive: true });
        // Only seed mock files in sandbox mode
        const info = await this.readWorkspaceConfig(projectId);
        if (info.mode !== "native") await this.seedMockData(projectId);
        return base;
      }
      throw err;
    }
  }

  private async seedMockData(projectId: string): Promise<void> {
    for (const [filePath, content] of Object.entries(this.MOCK_FILES)) {
      const resolved = await this.resolveInside(projectId, filePath);
      await fs.mkdir(path.dirname(resolved), { recursive: true });
      try {
        await fs.writeFile(resolved, content, { flag: "wx", encoding: "utf-8" });
      } catch {
        // Skip if already exists
      }
    }
  }

  // ── Templates ──────────────────────────────────────────────────────────────

  listTemplates(): ProjectTemplate[] {
    return PROJECT_TEMPLATES;
  }

  /**
   * Initialise the project from a template.
   * Non-destructive: skips files that already exist.
   */
  async initFromTemplate(projectId: string, templateId: string): Promise<ProjectDataTreeNode[]> {
    const template = PROJECT_TEMPLATES.find((t) => t.id === templateId);
    if (!template) throw new Error(`Unknown template: ${templateId}`);

    const base = await this.ensureBase(projectId);

    // Create folders
    for (const folder of template.folders) {
      await fs.mkdir(path.join(base, folder.name), { recursive: true });
    }

    // Create files (skip if already exists)
    for (const file of template.files) {
      const filePath = path.join(base, ...file.path.split("/"));
      await fs.mkdir(path.dirname(filePath), { recursive: true });
      try {
        await fs.writeFile(filePath, file.content, { flag: "wx", encoding: "utf-8" });
      } catch {
        // File already exists — skip
      }
    }

    return this.tree(projectId);
  }

  // ── Public API ─────────────────────────────────────────────────────────────

  async summary(projectId: string): Promise<ProjectDataSummary> {
    const base = path.resolve(await this.resolveProjectBase(projectId));
    try {
      await fs.access(base);
    } catch {
      return { projectId, exists: false, completeness: 0, lastUpdated: null, totalFiles: 0, totalFolders: 0, files: [], context: null };
    }

    const tree = await this.tree(projectId);
    const flatNodes = flattenTree(tree);
    const files = flatNodes.filter((n) => n.type === "file").map((n) => n.path);
    const totalFolders = flatNodes.filter((n) => n.type === "folder").length;
    const presentRequired = REQUIRED_FILES.filter((f) => files.some((ff) => ff === f || ff.endsWith(`/${f}`))).length;
    const context = await this.readJsonSafe(projectId, "project_context.json");
    const contextRecord = isRecord(context) ? context : null;
    const mtimes = await Promise.all(
      files.slice(0, 50).map((f) =>
        fs.stat(path.join(base, f)).then((s) => s.mtimeMs).catch(() => 0)
      )
    );
    const latestMtime = Math.max(0, ...mtimes);

    return {
      projectId,
      exists: true,
      completeness: Math.round((presentRequired / REQUIRED_FILES.length) * 100),
      lastUpdated:
        typeof contextRecord?.lastUpdated === "string"
          ? contextRecord.lastUpdated
          : latestMtime > 0
          ? new Date(latestMtime).toISOString()
          : null,
      totalFiles: files.length,
      totalFolders,
      files,
      context: contextRecord
    };
  }

  async tree(projectId: string): Promise<ProjectDataTreeNode[]> {
    let base: string;
    try {
      base = await this.ensureBase(projectId);
    } catch (error) {
      if (error instanceof ProjectDataNotFoundError) return [];
      throw error;
    }
    const info = await this.readWorkspaceConfig(projectId);
    const isNative = info.mode === "native";
    return this.readTree(base, "", isNative, 0);
  }

  private async readTree(base: string, relativePath: string, isNative: boolean, depth: number): Promise<ProjectDataTreeNode[]> {
    if (depth > MAX_NATIVE_DEPTH) return [];
    const current = path.join(base, relativePath);
    let entries;
    try {
      entries = await fs.readdir(current, { withFileTypes: true });
    } catch {
      return [];
    }
    const ignored = isNative ? NATIVE_IGNORED : SANDBOX_HIDDEN;
    const nodes: ProjectDataTreeNode[] = [];

    for (const entry of entries.sort((a, b) => Number(b.isDirectory()) - Number(a.isDirectory()) || a.name.localeCompare(b.name))) {
      if (ignored.has(entry.name)) continue;
      const childRelPath = relativePath ? path.join(relativePath, entry.name) : entry.name;
      const normalizedPath = childRelPath.split(path.sep).join("/");
      if (entry.isDirectory()) {
        nodes.push({
          name: entry.name,
          path: normalizedPath,
          type: "folder",
          children: await this.readTree(base, childRelPath, isNative, depth + 1)
        });
      } else {
        const stat = await fs.stat(path.join(base, childRelPath)).catch(() => null);
        nodes.push({
          name: entry.name,
          path: normalizedPath,
          type: "file",
          extension: path.extname(entry.name).toLowerCase(),
          size: stat?.size ?? 0,
          updatedAt: stat?.mtime.toISOString()
        });
      }
    }
    return nodes;
  }

  async read(projectId: string, relativePath: string): Promise<ProjectDataFileContent> {
    await this.ensureBase(projectId);
    const resolved = await this.resolveInside(projectId, relativePath);
    const stat = await fs.stat(resolved);
    if (!stat.isFile()) throw new Error("Path is not a file");
    const extension = path.extname(relativePath).toLowerCase();
    if (extension === ".pdf") {
      const content = await fs.readFile(resolved);
      return {
        path: relativePath, name: path.basename(relativePath), extension,
        encoding: "base64", content: content.toString("base64"),
        updatedAt: stat.mtime.toISOString(), size: stat.size,
        history: await this.history(projectId, relativePath)
      };
    }
    return {
      path: relativePath, name: path.basename(relativePath), extension,
      encoding: "utf8", content: await fs.readFile(resolved, "utf-8"),
      updatedAt: stat.mtime.toISOString(), size: stat.size,
      history: await this.history(projectId, relativePath)
    };
  }

  async write(projectId: string, relativePath: string, content: string, encoding: "utf8" | "base64" = "utf8"): Promise<ProjectDataFileContent> {
    await this.ensureBase(projectId);
    const resolved = await this.resolveInside(projectId, relativePath);
    await fs.mkdir(path.dirname(resolved), { recursive: true });
    await this.recordHistory(projectId, relativePath);
    await fs.writeFile(resolved, encoding === "base64" ? Buffer.from(content, "base64") : content, encoding === "base64" ? undefined : "utf-8");
    return this.read(projectId, relativePath);
  }

  async createFile(projectId: string, relativePath: string, content = ""): Promise<ProjectDataFileContent> {
    await this.ensureBase(projectId);
    const resolved = await this.resolveInside(projectId, relativePath);
    await fs.mkdir(path.dirname(resolved), { recursive: true });
    await fs.writeFile(resolved, content, { flag: "wx", encoding: "utf-8" });
    return this.read(projectId, relativePath);
  }

  async createFolder(projectId: string, relativePath: string): Promise<ProjectDataTreeNode[]> {
    await this.ensureBase(projectId);
    await fs.mkdir(await this.resolveInside(projectId, relativePath), { recursive: true });
    return this.tree(projectId);
  }

  async delete(projectId: string, relativePath: string): Promise<ProjectDataTreeNode[]> {
    await this.ensureBase(projectId);
    const source = await this.resolveInside(projectId, relativePath);
    await fs.access(source);
    // Use the sandbox path for .trash regardless of mode (so trash is always in app storage)
    const trashName = `${Date.now()}_${relativePath.replace(/[\\/]/g, "__")}`;
    const trashDir = path.join(this.sandboxPath(projectId), ".trash");
    await fs.mkdir(trashDir, { recursive: true });
    const trashPath = path.join(trashDir, trashName);
    await fs.rename(source, trashPath);
    return this.tree(projectId);
  }

  async rename(projectId: string, sourcePath: string, destinationPath: string): Promise<ProjectDataTreeNode[]> {
    await this.ensureBase(projectId);
    const source = await this.resolveInside(projectId, sourcePath);
    const destination = await this.resolveInside(projectId, destinationPath);
    await fs.mkdir(path.dirname(destination), { recursive: true });
    await fs.rename(source, destination);
    return this.tree(projectId);
  }

  async restore(projectId: string, trashedName: string, destinationPath: string): Promise<ProjectDataTreeNode[]> {
    // Trash is always in sandbox
    const trashDir = path.join(this.sandboxPath(projectId), ".trash");
    const source = path.resolve(trashDir, trashedName);
    if (!source.startsWith(trashDir + path.sep) && source !== trashDir) throw new Error("Invalid trash path");
    const destination = await this.resolveInside(projectId, destinationPath);
    await fs.mkdir(path.dirname(destination), { recursive: true });
    await fs.rename(source, destination);
    return this.tree(projectId);
  }

  async listTrash(projectId: string): Promise<TrashItem[]> {
    const trashDir = path.join(this.sandboxPath(projectId), ".trash");
    try {
      const entries = await fs.readdir(trashDir, { withFileTypes: true });
      const items: TrashItem[] = [];
      for (const entry of entries) {
        const stat = await fs.stat(path.join(trashDir, entry.name)).catch(() => null);
        if (!stat) continue;
        const underscoreIdx = entry.name.indexOf("_");
        const timestampStr = underscoreIdx >= 0 ? entry.name.slice(0, underscoreIdx) : "0";
        const pathPart = underscoreIdx >= 0 ? entry.name.slice(underscoreIdx + 1).replace(/__/g, "/") : entry.name;
        const ts = parseInt(timestampStr, 10);
        items.push({
          trashedName: entry.name,
          originalPath: pathPart,
          trashedAt: isNaN(ts) ? stat.mtime.toISOString() : new Date(ts).toISOString(),
          size: stat.size,
          type: entry.isDirectory() ? "folder" : "file"
        });
      }
      return items.sort((a, b) => b.trashedAt.localeCompare(a.trashedAt));
    } catch {
      return [];
    }
  }

  // ── History (always in sandbox meta) ──────────────────────────────────────

  private historyDir(projectId: string): string {
    return path.join(this.sandboxPath(projectId), ".history");
  }

  private historyFilePath(projectId: string, relativePath: string): string {
    return path.join(this.historyDir(projectId), `${relativePath.replace(/[\\/]/g, "__")}.json`);
  }

  private async history(projectId: string, relativePath: string): Promise<ProjectDataFileContent["history"]> {
    try {
      const raw = await fs.readFile(this.historyFilePath(projectId, relativePath), "utf-8");
      return JSON.parse(raw) as ProjectDataFileContent["history"];
    } catch {
      return [];
    }
  }

  private async recordHistory(projectId: string, relativePath: string): Promise<void> {
    try {
      const resolved = await this.resolveInside(projectId, relativePath);
      const stat = await fs.stat(resolved);
      if (!stat.isFile()) return;
      const existing = await this.history(projectId, relativePath);
      existing.unshift({ id: `${Date.now()}`, timestamp: new Date().toISOString(), size: stat.size, action: "saved" });
      const hPath = this.historyFilePath(projectId, relativePath);
      await fs.mkdir(path.dirname(hPath), { recursive: true });
      await fs.writeFile(hPath, JSON.stringify(existing.slice(0, 25), null, 2), "utf-8");
    } catch {
      // History must never block writes
    }
  }

  private async readJsonSafe(projectId: string, relativePath: string): Promise<unknown | null> {
    try {
      const file = await this.read(projectId, relativePath);
      if (file.encoding !== "utf8") return null;
      return JSON.parse(file.content);
    } catch {
      return null;
    }
  }
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function flattenTree(nodes: ProjectDataTreeNode[]): ProjectDataTreeNode[] {
  return nodes.flatMap((n) => [n, ...(n.children ? flattenTree(n.children) : [])]);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/**
 * Copies files from src to dest, skipping files that already exist in dest.
 * Does not overwrite existing files.
 */
async function copyDirMissing(src: string, dest: string): Promise<void> {
  let entries;
  try {
    entries = await fs.readdir(src, { withFileTypes: true });
  } catch {
    return;
  }
  for (const entry of entries) {
    if (entry.name.startsWith(".")) continue; // skip hidden/system dirs
    const srcPath = path.join(src, entry.name);
    const destPath = path.join(dest, entry.name);
    if (entry.isDirectory()) {
      await fs.mkdir(destPath, { recursive: true });
      await copyDirMissing(srcPath, destPath);
    } else {
      try {
        await fs.access(destPath);
        // File already exists — skip
      } catch {
        await fs.copyFile(srcPath, destPath);
      }
    }
  }
}
