import { memo, type ReactNode, useCallback, useEffect, useRef, useState } from "react";
import { cx } from "../../../components/ui/CommandPrimitives";
import { ProjectDataTreeNode } from "../../../../shared/types";
import {
  ALL_ROLES, FolderRole, ROLE_COLORS, ROLE_LABELS,
  formatBytes, getCustomFolderRoles, resolveFolderRole, setCustomFolderRole
} from "../constants";

// ─── Icons ────────────────────────────────────────────────────────────────────

export function FileIcon({ ext, className = "h-4 w-4 shrink-0" }: { ext?: string; className?: string }) {
  switch (ext) {
    case ".md":
      return <svg viewBox="0 0 24 24" className={cx(className, "text-sky-400")} fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8l-6-6Z" /><path d="M14 2v6h6M9 13l2 2 4-4" /></svg>;
    case ".json":
      return <svg viewBox="0 0 24 24" className={cx(className, "text-amber-400")} fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8l-6-6Z" /><path d="M14 2v6h6M9 15h.01M12 15h.01M15 15h.01" /></svg>;
    case ".pdf":
      return <svg viewBox="0 0 24 24" className={cx(className, "text-rose-400")} fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8l-6-6Z" /><path d="M14 2v6h6M9 13h6M9 17h4" /></svg>;
    case ".ts":
    case ".tsx":
      return <svg viewBox="0 0 24 24" className={cx(className, "text-blue-400")} fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8l-6-6Z" /><path d="M14 2v6h6" /></svg>;
    default:
      return <svg viewBox="0 0 24 24" className={cx(className, "text-zinc-500")} fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8l-6-6Z" /><path d="M14 2v6h6M9 13h6M9 17h4" /></svg>;
  }
}

export function FolderIcon({ open, className = "h-4 w-4 shrink-0" }: { open?: boolean; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={cx(className, "text-[color:var(--accent-gold-soft)]")} fill={open ? "rgba(166,124,82,0.15)" : "none"} stroke="currentColor" strokeWidth="1.8">
      <path d="M4 6.5h6l2 2h8v9a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-11Z" />
    </svg>
  );
}

// ─── Badge role dropdown ──────────────────────────────────────────────────────

interface FolderRoleBadgeProps {
  folderName: string;
  projectId: string;
  /** Force a refresh after role change */
  onRoleChange?: () => void;
}

export function FolderRoleBadge({ folderName, projectId, onRoleChange }: FolderRoleBadgeProps) {
  const [customRoles, setCustomRoles] = useState(() => getCustomFolderRoles(projectId));
  const [editOpen, setEditOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const meta = resolveFolderRole(folderName, customRoles);

  // Close on outside click
  useEffect(() => {
    if (!editOpen) return;
    const handler = (e: MouseEvent) => {
      if (!dropdownRef.current?.contains(e.target as Node)) setEditOpen(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [editOpen]);

  const handleSetRole = useCallback((role: FolderRole | null) => {
    setCustomFolderRole(projectId, folderName, role);
    const updated = getCustomFolderRoles(projectId);
    setCustomRoles(updated);
    setEditOpen(false);
    onRoleChange?.();
  }, [projectId, folderName, onRoleChange]);

  return (
    <div ref={dropdownRef} className="relative flex items-center gap-0.5" onClick={(e) => e.stopPropagation()}>
      {/* Badge — always visible */}
      {meta ? (
        <span
          className={cx("rounded border px-1 py-px font-mono text-[9px] uppercase tracking-[0.12em] cursor-default", ROLE_COLORS[meta.role])}
          title={meta.description}
        >
          {meta.label}
        </span>
      ) : (
        <span className="rounded border border-dashed border-white/[0.12] px-1 py-px text-[9px] text-[color:var(--text-muted)]">–</span>
      )}

      {/* Edit button — visible on hover only */}
      <button
        type="button"
        title="Changer le badge"
        className="rounded p-0.5 text-zinc-500 opacity-0 transition-opacity group-hover:opacity-100 hover:text-zinc-300"
        onClick={() => setEditOpen((v) => !v)}
      >
        <svg viewBox="0 0 12 12" className="h-2.5 w-2.5" fill="none" stroke="currentColor" strokeWidth="1.5">
          <path d="M8 1.5l2.5 2.5-7 7H1v-2.5l7-7z" />
        </svg>
      </button>

      {/* Dropdown */}
      {editOpen && (
        <div className="absolute left-0 top-6 z-50 min-w-[180px] rounded-lg border border-white/[0.08] bg-[#0f1115] p-1.5 shadow-2xl">
          <p className="mb-1 px-2 text-[9px] uppercase tracking-[0.16em] text-[color:var(--text-muted)]">Rôle du dossier</p>
          {ALL_ROLES.map((role) => (
            <button
              key={role}
              type="button"
              className={cx(
                "flex w-full items-center gap-2 rounded px-2 py-1 text-left text-[11px] transition hover:bg-white/[0.05]",
                meta?.role === role && "bg-white/[0.04]"
              )}
              onClick={() => handleSetRole(role)}
            >
              <span className={cx("rounded border px-1 py-px font-mono text-[9px] uppercase tracking-[0.1em]", ROLE_COLORS[role])}>
                {role === "context" ? "CTX" : role === "both" ? "R/W" : role.slice(0, 5).toUpperCase()}
              </span>
              <span className="text-zinc-300">{ROLE_LABELS[role]}</span>
            </button>
          ))}
          {meta && (
            <button
              type="button"
              className="mt-1 flex w-full items-center gap-1.5 rounded border-t border-white/[0.06] px-2 py-1 pt-2 text-[11px] text-zinc-500 hover:bg-white/[0.05] hover:text-zinc-300 transition"
              onClick={() => handleSetRole(null)}
            >
              Supprimer le badge
            </button>
          )}
        </div>
      )}
    </div>
  );
}

// ─── Action button ────────────────────────────────────────────────────────────

export function ActionBtn({ onClick, children, title, danger }: {
  onClick: () => void; children: ReactNode; title?: string; danger?: boolean;
}) {
  return (
    <button
      type="button"
      title={title}
      onClick={(e) => { e.stopPropagation(); onClick(); }}
      className={cx(
        "rounded border p-0.5 transition",
        danger
          ? "border-[#d6455d]/30 text-rose-300 hover:bg-[#d6455d]/15"
          : "border-white/[0.08] text-zinc-400 hover:bg-white/[0.07] hover:text-zinc-200"
      )}
    >
      {children}
    </button>
  );
}

// ─── Tree node ────────────────────────────────────────────────────────────────

interface TreeNodeProps {
  node: ProjectDataTreeNode;
  depth: number;
  projectId: string;
  activeFilePath?: string;
  expandedPaths: Set<string>;
  onToggle: (path: string) => void;
  onOpenFile: (path: string) => void;
  onRequestCreate: (type: "createFile" | "createFolder", parentPath: string) => void;
  onRequestRename: (node: ProjectDataTreeNode) => void;
  onRequestDelete: (node: ProjectDataTreeNode) => void;
}

export const TreeNode = memo(function TreeNode({
  node, depth, projectId, activeFilePath, expandedPaths,
  onToggle, onOpenFile, onRequestCreate, onRequestRename, onRequestDelete
}: TreeNodeProps) {
  const isExpanded = expandedPaths.has(node.path);
  const isActive = activeFilePath === node.path;
  const paddingLeft = 8 + depth * 14;

  if (node.type === "folder") {
    return (
      <div>
        <div className="group flex items-center gap-1.5 rounded-md py-1 pr-2 text-sm hover:bg-white/[0.04]" style={{ paddingLeft }}>
          <button
            type="button"
            className="shrink-0 text-[color:var(--text-muted)] transition-transform"
            style={{ transform: isExpanded ? "rotate(90deg)" : "rotate(0deg)" }}
            onClick={() => onToggle(node.path)}
          >
            <svg viewBox="0 0 10 10" className="h-2.5 w-2.5"><path d="M3 2l4 3-4 3" stroke="currentColor" strokeWidth="1.5" fill="none" strokeLinecap="round" /></svg>
          </button>
          <button type="button" className="flex min-w-0 flex-1 items-center gap-1.5 truncate" onClick={() => onToggle(node.path)}>
            <FolderIcon open={isExpanded} />
            <span className="truncate text-[13px] text-zinc-200">{node.name}</span>
          </button>
          {/* Badge always visible, edit on hover */}
          <FolderRoleBadge folderName={node.name} projectId={projectId} />
          {/* Actions on hover */}
          <div className="flex shrink-0 items-center gap-0.5 opacity-0 group-hover:opacity-100">
            <ActionBtn title="Nouveau fichier" onClick={() => onRequestCreate("createFile", node.path)}>
              <svg viewBox="0 0 16 16" className="h-3 w-3" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M8 3v10M3 8h10" /></svg>
            </ActionBtn>
            <ActionBtn title="Renommer" onClick={() => onRequestRename(node)}>
              <svg viewBox="0 0 16 16" className="h-3 w-3" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M11 2l3 3-8 8H3v-3l8-8z" /></svg>
            </ActionBtn>
            <ActionBtn title="Supprimer" danger onClick={() => onRequestDelete(node)}>
              <svg viewBox="0 0 16 16" className="h-3 w-3" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M3 4h10M6 4V2h4v2M5 4v9h6V4" /></svg>
            </ActionBtn>
          </div>
        </div>

        {isExpanded && (
          <div>
            {node.children && node.children.length > 0 ? (
              node.children.map((child) => (
                <TreeNode
                  key={child.path}
                  node={child}
                  depth={depth + 1}
                  projectId={projectId}
                  activeFilePath={activeFilePath}
                  expandedPaths={expandedPaths}
                  onToggle={onToggle}
                  onOpenFile={onOpenFile}
                  onRequestCreate={onRequestCreate}
                  onRequestRename={onRequestRename}
                  onRequestDelete={onRequestDelete}
                />
              ))
            ) : (
              <p className="py-1 text-[11px] text-[color:var(--text-muted)]" style={{ paddingLeft: paddingLeft + 20 }}>
                Dossier vide
              </p>
            )}
          </div>
        )}
      </div>
    );
  }

  return (
    <div
      className={cx(
        "group flex items-center gap-1.5 rounded-md py-1 pr-2 text-[13px]",
        isActive ? "bg-[#8e1f35]/20 border border-[#8e1f35]/25" : "hover:bg-white/[0.04]"
      )}
      style={{ paddingLeft: paddingLeft + 14 }}
    >
      <FileIcon ext={node.extension} />
      <button type="button" className="min-w-0 flex-1 truncate text-left text-zinc-300 hover:text-zinc-100" onClick={() => onOpenFile(node.path)}>
        {node.name}
      </button>
      {node.size != null && (
        <span className="shrink-0 font-mono text-[10px] text-[color:var(--text-muted)] opacity-0 group-hover:opacity-100">{formatBytes(node.size)}</span>
      )}
      <div className="flex shrink-0 items-center gap-0.5 opacity-0 group-hover:opacity-100">
        <ActionBtn title="Renommer" onClick={() => onRequestRename(node)}>
          <svg viewBox="0 0 16 16" className="h-3 w-3" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M11 2l3 3-8 8H3v-3l8-8z" /></svg>
        </ActionBtn>
        <ActionBtn title="Supprimer" danger onClick={() => onRequestDelete(node)}>
          <svg viewBox="0 0 16 16" className="h-3 w-3" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M3 4h10M6 4V2h4v2M5 4v9h6V4" /></svg>
        </ActionBtn>
      </div>
    </div>
  );
});
