import { useEffect, useMemo, useState } from "react";
import { cx } from "../../../components/ui/CommandPrimitives";
import { ProjectDataTreeNode } from "../../../../shared/types";
import { ipcService } from "../../../services/ipc.service";
import { AgentContextMap, AgentMission } from "../constants";

// flat list helper
function flattenFiles(nodes: ProjectDataTreeNode[]): ProjectDataTreeNode[] {
  return nodes.flatMap((n) => {
    if (n.type === "file") return [n];
    return n.children ? flattenFiles(n.children) : [];
  });
}

// Permission label colors (reused here to avoid circular import)
const PERM_COLORS: Record<string, string> = {
  read:   "border-sky-500/30 bg-sky-500/10 text-sky-300",
  write:  "border-emerald-500/30 bg-emerald-500/10 text-emerald-300",
  create: "border-amber-500/30 bg-amber-500/10 text-amber-300"
};

interface RunMissionModalProps {
  agentId:   string;
  agentName: string;
  contextMap: AgentContextMap;
  isNativeLinked: boolean;
  onRun:     (mission: Omit<AgentMission, "agentId" | "startedAt" | "status">) => void;
  onCancel:  () => void;
}

export function RunMissionModal({ agentId, agentName, contextMap, isNativeLinked, onRun, onCancel }: RunMissionModalProps) {
  const [sourceType, setSourceType]       = useState<"prompt" | "file">(isNativeLinked ? "file" : "prompt");
  const [prompt, setPrompt]               = useState("");
  const [fileSearch, setFileSearch]       = useState("");
  const [selectedFile, setSelectedFile]   = useState<string>("");
  const [outputFolder, setOutputFolder]   = useState("Reports");
  const [projectFiles, setProjectFiles]   = useState<ProjectDataTreeNode[]>([]);
  const [loadingTree, setLoadingTree]     = useState(false);

  // Load project file tree when native linked and "file" mode selected
  useEffect(() => {
    if (!isNativeLinked || sourceType !== "file") return;
    setLoadingTree(true);
    ipcService.getProjectDataTree("project_default")
      .then((tree) => { setProjectFiles(flattenFiles(tree)); })
      .catch(() => { setProjectFiles([]); })
      .finally(() => setLoadingTree(false));
  }, [isNativeLinked, sourceType]);

  const filteredFiles = useMemo(() => {
    if (!fileSearch.trim()) return projectFiles;
    const q = fileSearch.toLowerCase();
    return projectFiles.filter((f) => f.path.toLowerCase().includes(q) || f.name.toLowerCase().includes(q));
  }, [projectFiles, fileSearch]);

  const canRun = sourceType === "prompt" ? prompt.trim().length > 0 : selectedFile.length > 0;

  const handleRun = () => {
    if (!canRun) return;
    onRun({
      sourceType,
      sourceFile:  sourceType === "file"   ? selectedFile  : undefined,
      prompt:      sourceType === "prompt" ? prompt.trim() : undefined,
      outputFolder
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-sm p-4" onClick={onCancel}>
      <div className="w-full max-w-lg rounded-2xl border border-white/[0.08] bg-[#0f1115] shadow-2xl" onClick={(e) => e.stopPropagation()}>
        {/* Header */}
        <div className="border-b border-white/[0.05] px-5 py-4">
          <div className="mb-1 text-[10px] uppercase tracking-[0.2em] text-[color:var(--text-muted)]">Mission</div>
          <h3 className="text-sm font-semibold text-zinc-100">Lancer une mission — <span className="text-[color:var(--accent-gold-soft)]">{agentName}</span></h3>
        </div>

        <div className="space-y-4 p-5">
          {/* Source selector */}
          <div>
            <p className="mb-2 text-[11px] uppercase tracking-[0.14em] text-[color:var(--text-muted)]">Source</p>
            <div className="grid grid-cols-2 gap-2">
              {(["prompt", "file"] as const).map((type) => {
                const label = type === "prompt" ? "Prompt manuel" : "Fichier projet";
                const disabled = type === "file" && !isNativeLinked;
                return (
                  <button
                    key={type}
                    type="button"
                    disabled={disabled}
                    className={cx(
                      "rounded-xl border p-3 text-left transition",
                      sourceType === type
                        ? "border-[#8e1f35]/40 bg-[#8e1f35]/12 text-zinc-100"
                        : disabled
                        ? "cursor-not-allowed border-white/[0.03] text-zinc-600"
                        : "border-white/[0.06] text-zinc-400 hover:border-white/[0.10] hover:text-zinc-200"
                    )}
                    onClick={() => !disabled && setSourceType(type)}
                  >
                    <div className="flex items-center gap-2">
                      <span className={cx("h-2 w-2 rounded-full border", sourceType === type ? "border-rose-400 bg-rose-400" : "border-zinc-600 bg-transparent")} />
                      <span className="text-xs font-medium">{label}</span>
                    </div>
                    {type === "file" && disabled && (
                      <p className="mt-1 text-[10px] text-zinc-600">Requiert un dossier natif lié</p>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Source content */}
          {sourceType === "prompt" ? (
            <div>
              <label className="mb-1.5 block text-[11px] uppercase tracking-[0.14em] text-[color:var(--text-muted)]">Consigne</label>
              <textarea
                className="command-input h-24 w-full resize-none"
                placeholder="Décrivez la mission à accomplir…"
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                autoFocus
              />
            </div>
          ) : (
            <div>
              <label className="mb-1.5 block text-[11px] uppercase tracking-[0.14em] text-[color:var(--text-muted)]">Fichier source</label>
              <input
                className="command-input mb-2 w-full"
                placeholder="Filtrer les fichiers…"
                value={fileSearch}
                onChange={(e) => setFileSearch(e.target.value)}
              />
              {loadingTree ? (
                <p className="text-xs text-[color:var(--text-muted)]">Chargement des fichiers…</p>
              ) : filteredFiles.length === 0 ? (
                <p className="text-xs text-[color:var(--text-muted)]">Aucun fichier trouvé.</p>
              ) : (
                <div className="max-h-44 space-y-0.5 overflow-y-auto rounded-xl border border-white/[0.05] bg-[#09090b]/60 p-1.5">
                  {filteredFiles.map((file) => (
                    <button
                      key={file.path}
                      type="button"
                      className={cx(
                        "flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-[11px] transition",
                        selectedFile === file.path
                          ? "bg-[#8e1f35]/20 text-zinc-100"
                          : "text-zinc-400 hover:bg-white/[0.04] hover:text-zinc-200"
                      )}
                      onClick={() => setSelectedFile(file.path)}
                    >
                      <span className={cx("h-1.5 w-1.5 shrink-0 rounded-full", selectedFile === file.path ? "bg-rose-400" : "bg-zinc-600")} />
                      <span className="font-mono">{file.path}</span>
                    </button>
                  ))}
                </div>
              )}
              {selectedFile && (
                <p className="mt-1.5 rounded border border-sky-500/20 bg-sky-500/05 px-2 py-1 font-mono text-[11px] text-sky-300">
                  ✓ {selectedFile}
                </p>
              )}
            </div>
          )}

          {/* Context preview */}
          <div className="rounded-xl border border-white/[0.05] bg-[#09090b]/40 p-3">
            <p className="mb-2 text-[10px] uppercase tracking-[0.14em] text-[color:var(--text-muted)]">Contexte attribué</p>
            <div className="space-y-1.5">
              {(["read", "write", "create"] as const).map((perm) => {
                const folders = contextMap[perm];
                if (folders.length === 0) return null;
                const label = perm === "read" ? "READ" : perm === "write" ? "WRITE" : "CREATE";
                return (
                  <div key={perm} className="flex items-start gap-2">
                    <span className={cx("mt-px shrink-0 rounded border px-1 py-px font-mono text-[9px]", PERM_COLORS[perm])}>{label}</span>
                    <p className="text-[11px] text-zinc-300">{folders.join(" · ")}</p>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Output folder */}
          <div>
            <label className="mb-1.5 block text-[11px] uppercase tracking-[0.14em] text-[color:var(--text-muted)]">
              Dossier de sortie
            </label>
            <div className="flex flex-wrap gap-1.5">
              {contextMap.write.concat(contextMap.create).filter((v, i, a) => a.indexOf(v) === i).map((folder) => (
                <button
                  key={folder}
                  type="button"
                  className={cx(
                    "rounded border px-2.5 py-1 text-xs transition",
                    outputFolder === folder
                      ? "border-[#8e1f35]/40 bg-[#8e1f35]/15 text-zinc-100"
                      : "border-white/[0.06] text-zinc-400 hover:border-white/[0.12]"
                  )}
                  onClick={() => setOutputFolder(folder)}
                >
                  {folder}/
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex gap-2 border-t border-white/[0.05] px-5 py-4">
          <button className="command-button-secondary flex-1" type="button" onClick={onCancel}>
            Annuler
          </button>
          <button
            className={cx("command-button-primary flex-1", !canRun && "opacity-50 cursor-not-allowed")}
            type="button"
            disabled={!canRun}
            onClick={handleRun}
          >
            Simuler la mission
          </button>
        </div>
      </div>
    </div>
  );
}
