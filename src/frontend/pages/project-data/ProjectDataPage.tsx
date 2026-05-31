import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { MetricTile, PageHeader, Panel } from "../../components/ui/CommandPrimitives";
import { useProjectDataViewModel } from "../../viewmodels/projectData.viewmodel";
import { ipcService } from "../../services/ipc.service";
import { ProjectDataTreeNode } from "../../../shared/types";
import { TreeNode, FileIcon } from "./components/FileTree";
import { WorkspaceBanner } from "./components/WorkspaceBanner";
import { TrashPanel } from "./components/TrashPanel";
import { InlineModal, LinkFolderModal, ModalState } from "./components/Modals";
import { TemplatePickerModal } from "./components/TemplatePickerModal";
import { FOLDER_ROLES, PROJECT_ID, formatBytes } from "./constants";

// ─── Recent files helper ──────────────────────────────────────────────────────

interface RecentFile { name: string; path: string; extension?: string; updatedAt: string; size: number }

function flattenTree(nodes: ProjectDataTreeNode[]): ProjectDataTreeNode[] {
  return nodes.flatMap((n) => [n, ...(n.children ? flattenTree(n.children) : [])]);
}

function getRecentFiles(tree: ProjectDataTreeNode[], limit = 6): RecentFile[] {
  return flattenTree(tree)
    .filter((n) => n.type === "file" && n.updatedAt)
    .sort((a, b) => (b.updatedAt ?? "").localeCompare(a.updatedAt ?? ""))
    .slice(0, limit)
    .map((n) => ({ name: n.name, path: n.path, extension: n.extension, updatedAt: n.updatedAt!, size: n.size ?? 0 }));
}

// ─── Sub-panels ───────────────────────────────────────────────────────────────

function RecentFilesPanel({ files, onOpen }: { files: RecentFile[]; onOpen: (path: string) => void }) {
  if (files.length === 0) return null;
  return (
    <Panel title="Fichiers récents" subtitle="Dernières modifications">
      <div className="space-y-1">
        {files.map((file) => (
          <button
            key={file.path}
            type="button"
            className="flex w-full items-center gap-3 rounded-lg px-2 py-1.5 text-left hover:bg-white/[0.04] transition"
            onClick={() => onOpen(file.path)}
          >
            <FileIcon ext={file.extension} className="h-4 w-4 shrink-0" />
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs text-zinc-200">{file.name}</p>
              <p className="truncate font-mono text-[10px] text-[color:var(--text-muted)]">{file.path}</p>
            </div>
            <div className="shrink-0 text-right">
              <p className="text-[10px] text-[color:var(--text-muted)]">{new Date(file.updatedAt).toLocaleDateString("fr-FR")}</p>
              <p className="font-mono text-[10px] text-[color:var(--text-muted)]">{formatBytes(file.size)}</p>
            </div>
          </button>
        ))}
      </div>
    </Panel>
  );
}

function FolderHealthPanel({ tree, onExpandFolder }: { tree: ProjectDataTreeNode[]; onExpandFolder: (path: string) => void }) {
  const knownFolders = Object.keys(FOLDER_ROLES);

  const treeMap = useMemo(() => {
    const map: Record<string, { count: number; folderPath: string }> = {};
    for (const node of tree) {
      if (node.type === "folder") {
        // Count only real files, exclude .gitkeep placeholders
        const files = flattenTree(node.children ?? []).filter(
          (n) => n.type === "file" && n.name !== ".gitkeep"
        );
        map[node.name] = { count: files.length, folderPath: node.path };
      }
    }
    return map;
  }, [tree]);

  const presentFolders = knownFolders.filter((name) => treeMap[name] !== undefined);
  if (presentFolders.length === 0) return null;

  return (
    <Panel title="Santé du projet" subtitle="Fichiers par dossier sémantique">
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        {presentFolders.map((name) => {
          const { count, folderPath } = treeMap[name];
          const meta = FOLDER_ROLES[name];
          return (
            <button
              key={name}
              type="button"
              className="flex flex-col rounded-lg border border-white/[0.04] bg-white/[0.015] p-2.5 text-left hover:border-white/[0.08] hover:bg-white/[0.03] transition"
              title={`Ouvrir ${name}/ dans l'explorateur`}
              onClick={() => onExpandFolder(folderPath)}
            >
              <div className="mb-1.5 flex items-center justify-between gap-2">
                <span className="truncate text-[11px] font-medium text-zinc-200">{name}</span>
                <span className={`shrink-0 rounded px-1 py-px font-mono text-[9px] uppercase ${
                  count > 0 ? "bg-emerald-500/10 text-emerald-400" : "bg-white/[0.03] text-zinc-600"
                }`}>
                  {count > 0 ? `${count} fichier${count > 1 ? "s" : ""}` : "vide"}
                </span>
              </div>
              <p className="text-[10px] leading-4 text-[color:var(--text-muted)]">{meta?.description ?? ""}</p>
            </button>
          );
        })}
      </div>
    </Panel>
  );
}

// ─── First launch welcome ─────────────────────────────────────────────────────

function FirstLaunchWelcome({ onPickTemplate, onSkip }: { onPickTemplate: () => void; onSkip: () => void }) {
  return (
    <div className="flex min-h-[400px] flex-col items-center justify-center rounded-xl border border-white/[0.07] bg-[#0f1115]/60 p-8 text-center">
      <div className="mb-3 rounded-xl border border-[#a67c52]/20 bg-[#a67c52]/08 p-4">
        <svg viewBox="0 0 48 48" className="mx-auto h-12 w-12 text-[color:var(--accent-gold-soft)]" fill="none" stroke="currentColor" strokeWidth="1.5">
          <path d="M8 12h8l4 4h20v20a4 4 0 0 1-4 4H12a4 4 0 0 1-4-4V12Z" />
          <path d="M24 22v12M18 28h12" />
        </svg>
      </div>
      <h3 className="mb-2 text-base font-semibold text-zinc-100">Bienvenue dans Project Data System</h3>
      <p className="mb-1 max-w-sm text-sm text-[color:var(--text-secondary)]">
        Choisissez un template pour initialiser la structure sémantique de votre projet.
      </p>
      <p className="mb-6 max-w-sm text-xs text-[color:var(--text-muted)]">
        Les dossiers créés définissent ce que les agents peuvent lire et écrire.
      </p>
      <div className="flex flex-col items-center gap-2 w-64">
        <button className="command-button-primary w-full" type="button" onClick={onPickTemplate}>
          Choisir un template
        </button>
        <button className="command-button-secondary w-full text-[color:var(--text-muted)]" type="button" onClick={onSkip}>
          Commencer sans template
        </button>
      </div>
    </div>
  );
}

// ─── Main page ────────────────────────────────────────────────────────────────

export function ProjectDataSystemPage(): JSX.Element {
  const navigate = useNavigate();
  const {
    summary, tree, currentFile, loading, error,
    trash, trashLoading, workspaceInfo, workspaceLoading,
    templates, templatesLoading,
    loadSummary, loadTree, openNativeFileDialog,
    createFile, createFolder, deletePath, renamePath,
    listTrash, restoreFromTrash, loadWorkspace,
    linkFolder, unlinkFolder, loadTemplates, initTemplate,
  } = useProjectDataViewModel();

  const [expandedPaths, setExpandedPaths] = useState<Set<string>>(new Set());
  const [modal, setModal] = useState<ModalState | null>(null);
  const [trashOpen, setTrashOpen] = useState(false);
  const [linkModalOpen, setLinkModalOpen] = useState(false);
  const [templatePickerOpen, setTemplatePickerOpen] = useState(false);
  const [welcomeDismissed, setWelcomeDismissed] = useState(false);

  const isNative = workspaceInfo?.mode === "native";
  const isFirstLaunch = !welcomeDismissed && !loading && workspaceInfo?.mode === "sandbox" && summary !== null && summary.totalFiles === 0;

  // ── Init ──────────────────────────────────────────────────────────────────

  useEffect(() => {
    void loadSummary(PROJECT_ID);
    void loadTree(PROJECT_ID);
    void loadWorkspace(PROJECT_ID);
  }, [loadSummary, loadTree, loadWorkspace]);

  // ── Tree ──────────────────────────────────────────────────────────────────

  const toggleExpanded = useCallback((path: string) => {
    setExpandedPaths((prev) => { const n = new Set(prev); n.has(path) ? n.delete(path) : n.add(path); return n; });
  }, []);

  const openFile = useCallback((filePath: string) => navigate(`/project/${PROJECT_ID}/file/${filePath}`), [navigate]);

  // ── Modals ────────────────────────────────────────────────────────────────

  const openModal = useCallback((type: ModalState["type"], node?: ProjectDataTreeNode, parentPath?: string) => {
    const defaultValue = type === "rename" ? (node?.name ?? "") : type === "createFile" ? "nouveau-fichier" : type === "createFolder" ? "nouveau-dossier" : "";
    setModal({ type, node, parentPath, value: defaultValue });
  }, []);

  const confirmModal = useCallback(async (value: string) => {
    if (!modal) return;
    const v = value.trim();
    if (!v && modal.type !== "delete") return;
    switch (modal.type) {
      case "createFile": {
        const p = modal.parentPath ? `${modal.parentPath}/${v}` : v;
        await createFile(PROJECT_ID, p, "");
        navigate(`/project/${PROJECT_ID}/file/${p}`);
        break;
      }
      case "createFolder": {
        const p = modal.parentPath ? `${modal.parentPath}/${v}` : v;
        await createFolder(PROJECT_ID, p);
        setExpandedPaths((prev) => { const n = new Set(prev); n.add(p); return n; });
        break;
      }
      case "rename": {
        if (!modal.node) break;
        const dir = modal.node.path.includes("/") ? modal.node.path.slice(0, modal.node.path.lastIndexOf("/") + 1) : "";
        await renamePath(PROJECT_ID, modal.node.path, `${dir}${v}`);
        break;
      }
      case "delete":
        if (modal.node) await deletePath(PROJECT_ID, modal.node.path);
        break;
    }
    setModal(null);
  }, [modal, createFile, createFolder, renamePath, deletePath, navigate]);

  // ── Native open ───────────────────────────────────────────────────────────

  const handleOpenNative = useCallback(async () => {
    await openNativeFileDialog(PROJECT_ID);
    const file = useProjectDataViewModel.getState().currentFile;
    if (file) void ipcService.setWindowTitle(`${file.name} — Project Data System`);
  }, [openNativeFileDialog]);

  // ── Workspace ─────────────────────────────────────────────────────────────

  const handleLink = useCallback(async (copy: boolean) => {
    setLinkModalOpen(false);
    await linkFolder(PROJECT_ID, copy);
  }, [linkFolder]);

  const handleUnlink = useCallback(async () => {
    if (!window.confirm("Délier le dossier natif ? Retour en mode sandbox. Vos fichiers natifs ne sont pas supprimés.")) return;
    await unlinkFolder(PROJECT_ID);
  }, [unlinkFolder]);

  // ── Templates ─────────────────────────────────────────────────────────────

  const handleOpenTemplatePicker = useCallback(async () => {
    if (templates.length === 0) await loadTemplates();
    setTemplatePickerOpen(true);
  }, [templates, loadTemplates]);

  const handleSelectTemplate = useCallback(async (templateId: string) => {
    setTemplatePickerOpen(false);
    setWelcomeDismissed(true);
    await initTemplate(PROJECT_ID, templateId);
  }, [initTemplate]);

  // ── Computed ──────────────────────────────────────────────────────────────

  const recentFiles = useMemo(() => getRecentFiles(tree), [tree]);
  const completeness = summary?.completeness ?? 0;
  const statusValue = completeness >= 100 ? "Prêt" : completeness > 0 ? "Partiel" : summary?.exists ? "Vide" : "–";
  const statusTone = completeness >= 100 ? "success" : completeness > 0 ? "warning" : "neutral";

  // ── Render ────────────────────────────────────────────────────────────────

  return (
    <section className="space-y-4">
      <PageHeader
        eyebrow={isNative ? "Filesystem · Mode Natif" : "Filesystem · Mode Sandbox"}
        title="Project Data System"
        description={isNative ? "Dossier natif lié — modifications directement sur votre disque." : "Mode sandbox — fichiers dans l'app, sans impact sur votre disque."}
        actions={
          <>
            <button className="command-button-secondary" type="button" onClick={() => void handleOpenTemplatePicker()}>Templates</button>
            <button className="command-button-secondary" type="button" onClick={() => void handleOpenNative()}>Ouvrir</button>
            <button className="command-button-secondary" type="button" onClick={() => openModal("createFolder", undefined, "")}>+ Dossier</button>
            <button className="command-button-secondary" type="button" onClick={() => openModal("createFile", undefined, "")}>+ Fichier</button>
            <button
              className={trashOpen ? "command-button-secondary border-amber-400/30 text-amber-200" : "command-button-secondary"}
              type="button"
              onClick={async () => { if (!trashOpen) await listTrash(PROJECT_ID); setTrashOpen((v) => !v); }}
            >
              Corbeille {trash.length > 0 ? `(${trash.length})` : ""}
            </button>
          </>
        }
      />

      {error && <p className="rounded-lg border border-[#d6455d]/30 bg-[#d6455d]/10 px-3 py-2 text-sm text-rose-100">{error}</p>}

      {/* Workspace banner */}
      {workspaceInfo && (
        <WorkspaceBanner
          mode={workspaceInfo.mode}
          workspacePath={workspaceInfo.workspacePath}
          workspaceLoading={workspaceLoading}
          onLink={() => setLinkModalOpen(true)}
          onChange={() => setLinkModalOpen(true)}
          onUnlink={() => void handleUnlink()}
        />
      )}

      {/* Metrics */}
      <div className="grid gap-3 sm:grid-cols-4">
        <MetricTile label="Mode" value={isNative ? "Natif" : "Sandbox"} detail={isNative ? "Dossier lié" : "Stockage interne"} tone={isNative ? "success" : "gold"} />
        <MetricTile label="Fichiers" value={String(summary?.totalFiles ?? 0)} detail={`${summary?.totalFolders ?? 0} dossiers`} tone="primary" />
        <MetricTile label="Contexte" value={`${completeness}%`} detail="Fichiers requis" tone={statusTone} />
        <MetricTile label="Statut" value={statusValue} detail={summary?.lastUpdated ? new Date(summary.lastUpdated).toLocaleDateString("fr-FR") : "Jamais mis à jour"} tone={statusTone} />
      </div>

      {/* First launch welcome (sandbox + no files) */}
      {isFirstLaunch ? (
        <FirstLaunchWelcome
          onPickTemplate={() => void handleOpenTemplatePicker()}
          onSkip={() => setWelcomeDismissed(true)}
        />
      ) : (
        <div className="grid gap-4 xl:grid-cols-[300px_1fr]">
          {/* ── Sidebar explorer ── */}
          <div className="space-y-3">
            <Panel
              title="Explorateur"
              subtitle={isNative ? workspaceInfo?.workspacePath ?? "" : `sandbox · ${PROJECT_ID}`}
              className="min-h-[440px]"
            >
              {!isNative && !loading && summary && summary.totalFiles > 0 && (
                <div className="mb-3 flex gap-1.5">
                  <button className="command-button-secondary flex-1 text-[11px]" type="button" onClick={() => void handleOpenTemplatePicker()}>Templates</button>
                  <button className="command-button-secondary flex-1 text-[11px] border-[#a67c52]/30 text-[color:var(--accent-gold-soft)]" type="button" onClick={() => setLinkModalOpen(true)}>⇗ Lier</button>
                </div>
              )}

              {loading && tree.length === 0 ? (
                <p className="text-xs text-[color:var(--text-muted)]">Chargement…</p>
              ) : tree.length === 0 ? (
                <div className="space-y-2">
                  <p className="text-xs text-[color:var(--text-muted)]">Dossier vide.</p>
                  <button className="command-button-secondary w-full text-xs" type="button" onClick={() => void loadTree(PROJECT_ID)}>Actualiser</button>
                </div>
              ) : (
                <div className="-mx-1 space-y-px">
                  {tree.map((node) => (
                    <TreeNode
                      key={node.path}
                      node={node}
                      depth={0}
                      projectId={PROJECT_ID}
                      activeFilePath={currentFile?.path}
                      expandedPaths={expandedPaths}
                      onToggle={toggleExpanded}
                      onOpenFile={openFile}
                      onRequestCreate={(type, parentPath) => openModal(type, undefined, parentPath)}
                      onRequestRename={(n) => openModal("rename", n)}
                      onRequestDelete={(n) => openModal("delete", n)}
                    />
                  ))}
                </div>
              )}

              <div className="mt-3 flex flex-col gap-1.5 border-t border-white/[0.05] pt-3">
                <button className="command-button-secondary w-full text-xs" type="button" onClick={() => void handleOpenNative()}>Ouvrir fichier natif</button>
                <div className="flex gap-1.5">
                  <button className="command-button-secondary flex-1 text-xs" type="button" onClick={() => openModal("createFile", undefined, "")}>+ Fichier</button>
                  <button className="command-button-secondary flex-1 text-xs" type="button" onClick={() => openModal("createFolder", undefined, "")}>+ Dossier</button>
                </div>
              </div>
            </Panel>

          </div>

          {/* ── Right panel ── */}
          <div className="space-y-4">
            {/* Project context */}
            {summary?.context && Object.keys(summary.context).length > 0 && (
              <Panel title="Contexte projet" subtitle="project_context.json">
                <div className="grid grid-cols-2 gap-x-4 gap-y-2 text-xs sm:grid-cols-3">
                  {Object.entries(summary.context)
                    .filter(([, v]) => typeof v === "string" || typeof v === "number")
                    .slice(0, 6)
                    .map(([k, v]) => (
                      <div key={k} className="space-y-0.5">
                        <p className="text-[10px] uppercase tracking-[0.12em] text-[color:var(--text-muted)]">{k}</p>
                        <p className="truncate font-mono text-zinc-100">{String(v)}</p>
                      </div>
                    ))}
                </div>
                <button className="mt-3 rounded border border-white/[0.08] px-2 py-1 text-[11px] text-zinc-300 hover:bg-white/[0.06]" type="button" onClick={() => openFile("project_context.json")}>
                  Modifier le contexte
                </button>
              </Panel>
            )}

            {/* Folder health — onExpandFolder expands the folder in the sidebar tree */}
            <FolderHealthPanel tree={tree} onExpandFolder={toggleExpanded} />

            {/* Recent files */}
            <RecentFilesPanel files={recentFiles} onOpen={openFile} />

            {/* Last opened file */}
            {currentFile && (
              <Panel title={currentFile.name} subtitle={`Dernière ouverture · ${formatBytes(currentFile.size)}`}>
                <div className="flex items-center gap-3">
                  <FileIcon ext={currentFile.extension} className="h-8 w-8" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-mono text-sm text-zinc-100">{currentFile.path}</p>
                    <p className="text-xs text-[color:var(--text-muted)]">
                      Modifié {new Date(currentFile.updatedAt).toLocaleString("fr-FR")}
                    </p>
                  </div>
                  <button className="command-button-primary shrink-0" type="button" onClick={() => openFile(currentFile.path)}>Éditer</button>
                </div>
              </Panel>
            )}

            {/* Trash */}
            {trashOpen && (
              <TrashPanel
                trash={trash}
                loading={trashLoading}
                onRestore={(item) => void restoreFromTrash(PROJECT_ID, item.trashedName, item.originalPath)}
                onRefresh={() => void listTrash(PROJECT_ID)}
              />
            )}
          </div>
        </div>
      )}

      {/* ── Modals ── */}
      {modal && <InlineModal modal={modal} onConfirm={(v) => void confirmModal(v)} onCancel={() => setModal(null)} />}
      {linkModalOpen && <LinkFolderModal onLink={(c) => void handleLink(c)} onCancel={() => setLinkModalOpen(false)} />}
      {templatePickerOpen && (
        <TemplatePickerModal
          templates={templates}
          loading={templatesLoading}
          onSelect={(id) => void handleSelectTemplate(id)}
          onCancel={() => setTemplatePickerOpen(false)}
        />
      )}
    </section>
  );
}
