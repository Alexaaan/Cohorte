import { Panel } from "../../../components/ui/CommandPrimitives";
import { TrashItem } from "../../../../shared/types";
import { formatBytes } from "../constants";

interface TrashPanelProps {
  trash: TrashItem[];
  loading: boolean;
  onRestore: (item: TrashItem) => void;
  onRefresh: () => void;
}

export function TrashPanel({ trash, loading, onRestore, onRefresh }: TrashPanelProps) {
  return (
    <Panel
      title="Corbeille"
      subtitle="Fichiers supprimés récupérables"
      actions={
        <button
          className="rounded border border-white/[0.08] px-1.5 py-0.5 text-[11px] text-zinc-300 hover:bg-white/[0.06]"
          type="button"
          onClick={onRefresh}
        >
          Actualiser
        </button>
      }
    >
      {loading ? (
        <p className="text-xs text-[color:var(--text-muted)]">Chargement…</p>
      ) : trash.length === 0 ? (
        <p className="text-xs text-[color:var(--text-muted)]">Corbeille vide.</p>
      ) : (
        <div className="space-y-1">
          {trash.map((item) => (
            <div
              key={item.trashedName}
              className="flex items-center justify-between rounded-lg border border-white/[0.04] bg-white/[0.015] px-3 py-2"
            >
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs text-zinc-300">{item.originalPath}</p>
                <p className="font-mono text-[10px] text-[color:var(--text-muted)]">
                  {new Date(item.trashedAt).toLocaleString("fr-FR")} · {formatBytes(item.size)}
                </p>
              </div>
              <button
                type="button"
                className="ml-3 shrink-0 rounded border border-[#3fa36a]/30 px-2 py-0.5 text-[11px] text-emerald-300 hover:bg-[#3fa36a]/15 transition"
                onClick={() => onRestore(item)}
              >
                Restaurer
              </button>
            </div>
          ))}
        </div>
      )}
    </Panel>
  );
}
