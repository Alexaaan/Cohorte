import { cx } from "../../../components/ui/CommandPrimitives";

interface WorkspaceBannerProps {
  mode: "sandbox" | "native";
  workspacePath?: string;
  workspaceLoading: boolean;
  onLink: () => void;
  onChange: () => void;
  onUnlink: () => void;
}

export function WorkspaceBanner({ mode, workspacePath, workspaceLoading, onLink, onChange, onUnlink }: WorkspaceBannerProps) {
  if (mode === "native") {
    return (
      <div className="flex flex-wrap items-center gap-3 rounded-lg border border-[#3fa36a]/25 bg-[#3fa36a]/08 px-4 py-3">
        <div className="flex items-center gap-2 min-w-0 flex-1">
          <span className="h-2 w-2 shrink-0 rounded-full bg-[color:var(--success)]" />
          <div className="min-w-0">
            <p className="text-[10px] uppercase tracking-[0.16em] text-[#3fa36a]">Dossier natif lié</p>
            <p className="truncate font-mono text-[11px] text-zinc-300" title={workspacePath}>{workspacePath}</p>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            className="rounded border border-[#5b7fff]/30 bg-[#5b7fff]/10 px-2.5 py-1 text-[11px] text-blue-300 hover:bg-[#5b7fff]/20 transition"
            disabled={workspaceLoading}
            onClick={onChange}
          >
            {workspaceLoading ? "…" : "Changer de dossier"}
          </button>
          <button
            type="button"
            className="rounded border border-white/[0.08] px-2.5 py-1 text-[11px] text-zinc-400 hover:border-rose-500/30 hover:text-rose-300 transition"
            onClick={onUnlink}
          >
            Délier
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-wrap items-center gap-3 rounded-lg border border-[#a67c52]/20 bg-[#a67c52]/06 px-4 py-3">
      <div className="flex items-center gap-2 min-w-0 flex-1">
        <span className="h-2 w-2 shrink-0 rounded-full bg-[color:var(--accent-gold)]" />
        <div>
          <p className="text-[10px] uppercase tracking-[0.16em] text-[color:var(--accent-gold-soft)]">Mode Sandbox</p>
          <p className="text-[11px] text-[color:var(--text-secondary)]">Fichiers stockés dans l'app · aucun impact sur votre disque personnel</p>
        </div>
      </div>
      <button
        type="button"
        className={cx(
          "shrink-0 rounded border border-[#a67c52]/30 px-3 py-1 text-[11px] text-[color:var(--accent-gold-soft)]",
          "hover:bg-[#a67c52]/12 transition",
          workspaceLoading && "opacity-50 pointer-events-none"
        )}
        onClick={onLink}
      >
        {workspaceLoading ? "Liaison…" : "⇗ Lier un dossier natif"}
      </button>
    </div>
  );
}
