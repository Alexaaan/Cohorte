import { useEffect, useRef, useState } from "react";
import { cx } from "../../../components/ui/CommandPrimitives";
import { ProjectDataTreeNode } from "../../../../shared/types";
import { COMMON_EXTENSIONS } from "../constants";

// ─── Inline file/folder/rename/delete modal ───────────────────────────────────

export type ModalType = "createFile" | "createFolder" | "rename" | "delete";

export interface ModalState {
  type: ModalType;
  node?: ProjectDataTreeNode;
  parentPath?: string;
  value: string;
}

const MODAL_TITLES: Record<ModalType, (node?: ProjectDataTreeNode) => string> = {
  createFile:   () => "Nouveau fichier",
  createFolder: () => "Nouveau dossier",
  rename:       (n) => `Renommer "${n?.name ?? ""}"`,
  delete:       (n) => `Supprimer "${n?.name ?? ""}" ?`,
};

interface InlineModalProps {
  modal: ModalState;
  onConfirm: (value: string) => void;
  onCancel: () => void;
}

export function InlineModal({ modal, onConfirm, onCancel }: InlineModalProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const isDelete = modal.type === "delete";
  const isCreateFile = modal.type === "createFile";

  // For createFile: split basename and extension
  const defaultExt = ".md";
  const [baseName, setBaseName] = useState(() => {
    if (!isCreateFile) return modal.value;
    const lastDot = modal.value.lastIndexOf(".");
    return lastDot > 0 ? modal.value.slice(0, lastDot) : modal.value.replace(/\.[^.]+$/, "") || "nouveau-fichier";
  });
  const [selectedExt, setSelectedExt] = useState(defaultExt);

  // For other modals: simple string
  const [localValue, setLocalValue] = useState(modal.value);

  useEffect(() => {
    inputRef.current?.focus();
    inputRef.current?.select();
  }, []);

  const handleConfirm = () => {
    if (isCreateFile) {
      const finalName = baseName.trim() ? `${baseName.trim()}${selectedExt}` : "";
      if (finalName) onConfirm(finalName);
    } else if (isDelete) {
      onConfirm("");
    } else {
      if (localValue.trim()) onConfirm(localValue.trim());
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm" onClick={onCancel}>
      <div className="w-80 rounded-xl border border-white/[0.08] bg-[#0f1115] p-5 shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <h4 className="mb-3 text-sm font-semibold text-zinc-100">{MODAL_TITLES[modal.type](modal.node)}</h4>

        {isDelete ? (
          <p className="mb-4 text-xs leading-5 text-[color:var(--text-secondary)]">
            L'élément sera déplacé dans la corbeille locale et pourra être restauré.
          </p>
        ) : isCreateFile ? (
          // ── Extension picker UI ──────────────────────────────────────────
          <div className="mb-4 space-y-2">
            <input
              ref={inputRef}
              className="command-input w-full"
              placeholder="nom-du-fichier"
              value={baseName}
              onChange={(e) => setBaseName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") { e.preventDefault(); handleConfirm(); }
                if (e.key === "Escape") onCancel();
              }}
            />
            <div className="space-y-1">
              <p className="text-[10px] uppercase tracking-[0.14em] text-[color:var(--text-muted)]">Extension</p>
              <div className="flex flex-wrap gap-1">
                {COMMON_EXTENSIONS.map((ext) => (
                  <button
                    key={ext}
                    type="button"
                    className={cx(
                      "rounded border px-2 py-0.5 font-mono text-[11px] transition",
                      selectedExt === ext
                        ? "border-[#c12b4a]/50 bg-[#8e1f35]/25 text-rose-200"
                        : "border-white/[0.08] text-zinc-400 hover:border-white/[0.15] hover:text-zinc-200"
                    )}
                    onClick={() => setSelectedExt(ext)}
                  >
                    {ext}
                  </button>
                ))}
              </div>
            </div>
            <p className="rounded bg-white/[0.03] px-2 py-1 font-mono text-[11px] text-zinc-400">
              → {baseName.trim() || "nom-du-fichier"}<span className="text-rose-300">{selectedExt}</span>
            </p>
          </div>
        ) : (
          // ── Rename / createFolder ────────────────────────────────────────
          <input
            ref={inputRef}
            className="command-input mb-4 w-full"
            value={localValue}
            onChange={(e) => setLocalValue(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") { e.preventDefault(); handleConfirm(); }
              if (e.key === "Escape") onCancel();
            }}
          />
        )}

        <div className="flex justify-end gap-2">
          <button className="command-button-secondary" type="button" onClick={onCancel}>Annuler</button>
          <button
            className={cx("command-button border", isDelete ? "bg-[#8e1f35] border-[#8e1f35]/50 text-zinc-50" : "command-button-primary")}
            type="button"
            onClick={handleConfirm}
          >
            {isDelete ? "Supprimer" : "Créer"}
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Link folder modal ────────────────────────────────────────────────────────

export function LinkFolderModal({ onLink, onCancel }: { onLink: (copySandbox: boolean) => void; onCancel: () => void }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm" onClick={onCancel}>
      <div className="w-96 rounded-xl border border-white/[0.08] bg-[#0f1115] p-6 shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="mb-2">
          <span className="rounded-full border border-[#a67c52]/30 bg-[#a67c52]/10 px-2 py-0.5 text-[10px] uppercase tracking-[0.18em] text-[color:var(--accent-gold-soft)]">
            Sandbox → Natif
          </span>
        </div>
        <h4 className="mb-2 text-sm font-semibold text-zinc-100">Lier un dossier natif</h4>
        <p className="mb-4 text-xs leading-5 text-[color:var(--text-secondary)]">
          Un dialogue OS va s'ouvrir. Une fois lié, l'explorateur affiche les fichiers réels.
          Toutes les opérations de sauvegarde et de suppression agiront directement sur votre disque.
        </p>
        <div className="mb-4 rounded-lg border border-white/[0.06] bg-[#09090b]/60 p-3 text-xs text-[color:var(--text-secondary)]">
          <p className="mb-1 font-medium text-zinc-200">Copier les fichiers sandbox ?</p>
          <p>Les fichiers actuels seront copiés dans le dossier cible s'ils n'existent pas déjà.</p>
        </div>
        <div className="flex flex-col gap-2">
          <button className="command-button-primary w-full" type="button" onClick={() => onLink(true)}>
            Choisir un dossier — et copier les fichiers sandbox
          </button>
          <button className="command-button-secondary w-full" type="button" onClick={() => onLink(false)}>
            Choisir un dossier — dossier vierge
          </button>
          <button className="command-button-secondary w-full text-[color:var(--text-muted)]" type="button" onClick={onCancel}>
            Annuler
          </button>
        </div>
      </div>
    </div>
  );
}
