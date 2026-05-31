export const PROJECT_ID = "project_default";

export type FolderRole = "context" | "read" | "write" | "both" | "track";

export interface FolderRoleMeta {
  role: FolderRole;
  label: string;
  description: string;
}

export const FOLDER_ROLES: Record<string, FolderRoleMeta> = {
  Context:          { role: "context", label: "CONTEXT",  description: "Relu par tous les agents au démarrage" },
  Knowledge:        { role: "read",    label: "READ",     description: "Documentation et mémoire long terme" },
  Tasks:            { role: "both",    label: "R/W",      description: "Backlog — lu et mis à jour par les agents" },
  Reports:          { role: "write",   label: "WRITE",    description: "Comptes-rendus produits par les agents" },
  Bugs:             { role: "track",   label: "TRACK",    description: "Bugs détectés par les agents QA" },
  Incidents:        { role: "write",   label: "WRITE",    description: "Blocages et échecs auto-générés" },
  Decisions:        { role: "read",    label: "READ",     description: "Décisions consultées avant actions critiques" },
  Logs:             { role: "write",   label: "WRITE",    description: "Traces techniques brutes" },
  Deliverables:     { role: "write",   label: "WRITE",    description: "Livrables finaux" },
  "Agent Outputs":  { role: "write",   label: "WRITE",    description: "Sorties brutes des sessions agents" },
};

export const ROLE_COLORS: Record<FolderRole, string> = {
  context: "border-blue-500/30 bg-blue-500/10 text-blue-300",
  read:    "border-sky-500/30 bg-sky-500/10 text-sky-300",
  write:   "border-emerald-500/30 bg-emerald-500/10 text-emerald-300",
  both:    "border-amber-500/30 bg-amber-500/10 text-amber-300",
  track:   "border-rose-500/30 bg-rose-500/10 text-rose-300",
};

export const ROLE_LABELS: Record<FolderRole, string> = {
  context: "Contexte agent",
  read:    "Lecture seule",
  write:   "Écriture agent",
  both:    "Lecture + Écriture",
  track:   "Suivi / Tracking",
};

export const ALL_ROLES: FolderRole[] = ["context", "read", "write", "both", "track"];

// ─── Custom badge persistence (localStorage) ─────────────────────────────────

const storageKey = (projectId: string) => `pds_folder_roles_${projectId}`;

export function getCustomFolderRoles(projectId: string): Record<string, FolderRole> {
  try {
    const raw = localStorage.getItem(storageKey(projectId));
    return raw ? (JSON.parse(raw) as Record<string, FolderRole>) : {};
  } catch {
    return {};
  }
}

export function setCustomFolderRole(projectId: string, folderName: string, role: FolderRole | null): void {
  const current = getCustomFolderRoles(projectId);
  if (role === null) {
    delete current[folderName];
  } else {
    current[folderName] = role;
  }
  localStorage.setItem(storageKey(projectId), JSON.stringify(current));
}

export function resolveFolderRole(folderName: string, customRoles: Record<string, FolderRole>): FolderRoleMeta | null {
  if (customRoles[folderName]) {
    const role = customRoles[folderName];
    return { role, label: ROLE_LABELS[role].split(" ")[0].toUpperCase(), description: "Badge personnalisé" };
  }
  return FOLDER_ROLES[folderName] ?? null;
}

// ─── Utilities ────────────────────────────────────────────────────────────────

export function formatBytes(value: number): string {
  if (value < 1024) return `${value} B`;
  if (value < 1024 * 1024) return `${(value / 1024).toFixed(1)} KB`;
  return `${(value / 1024 / 1024).toFixed(1)} MB`;
}

export const COMMON_EXTENSIONS = [".md", ".json", ".txt", ".ts", ".tsx", ".js", ".py", ".sh", ".yaml", ".csv"] as const;
