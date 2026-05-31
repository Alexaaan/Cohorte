import { cx } from "../../../components/ui/CommandPrimitives";
import { ProjectTemplate } from "../../../../shared/types";

const ROLE_DOT: Record<string, string> = {
  context: "bg-blue-400",
  read:    "bg-sky-400",
  write:   "bg-emerald-400",
  both:    "bg-amber-400",
  track:   "bg-rose-400",
};

const LEGEND = [
  ["bg-blue-400",    "CONTEXT — lu au démarrage"],
  ["bg-sky-400",     "READ — référence"],
  ["bg-amber-400",   "R/W — lu + écrit"],
  ["bg-emerald-400", "WRITE — sortie agent"],
  ["bg-rose-400",    "TRACK — suivi"],
] as const;

function TemplateCard({ template, onSelect }: { template: ProjectTemplate; onSelect: () => void }) {
  return (
    <div className="flex flex-col rounded-xl border border-white/[0.07] bg-[#13161b] p-4 hover:border-white/[0.12] transition">
      <h5 className="mb-1 text-sm font-semibold text-zinc-100">{template.name}</h5>
      <p className="mb-1 text-xs text-[color:var(--text-secondary)]">{template.description}</p>
      <p className="mb-3 text-[10px] italic text-[color:var(--text-muted)]">{template.useCase}</p>

      <div className="mb-4 flex-1 space-y-1.5">
        {template.folders.map((folder) => (
          <div key={folder.name} className="flex items-start gap-2">
            <span className={cx("mt-1 h-1.5 w-1.5 shrink-0 rounded-full", ROLE_DOT[folder.role] ?? "bg-zinc-500")} />
            <div className="min-w-0">
              <span className="text-[11px] text-zinc-200">{folder.name}/</span>
              <span className="ml-1.5 text-[10px] text-[color:var(--text-muted)]">{folder.description}</span>
            </div>
          </div>
        ))}
      </div>

      <button className="command-button-primary w-full text-xs" type="button" onClick={onSelect}>
        Utiliser ce template
      </button>
    </div>
  );
}

interface TemplatePickerModalProps {
  templates: ProjectTemplate[];
  loading: boolean;
  onSelect: (templateId: string) => void;
  onCancel: () => void;
}

export function TemplatePickerModal({ templates, loading, onSelect, onCancel }: TemplatePickerModalProps) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/60 backdrop-blur-sm p-6"
      onClick={onCancel}
    >
      <div
        className="w-full max-w-3xl rounded-xl border border-white/[0.08] bg-[#0f1115] p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-1">
          <span className="rounded-full border border-[#a67c52]/30 bg-[#a67c52]/10 px-2 py-0.5 text-[10px] uppercase tracking-[0.18em] text-[color:var(--accent-gold-soft)]">
            Projet · Templates
          </span>
        </div>
        <h4 className="mb-1 text-base font-semibold text-zinc-100">Choisir un template de projet</h4>
        <p className="mb-4 text-xs text-[color:var(--text-secondary)]">
          Structure sémantique auto-générée. Les fichiers existants ne sont pas écrasés.
        </p>

        <div className="mb-5 flex flex-wrap gap-x-4 gap-y-1">
          {LEGEND.map(([color, label]) => (
            <div key={label} className="flex items-center gap-1.5">
              <span className={cx("h-1.5 w-1.5 rounded-full", color)} />
              <span className="text-[10px] text-[color:var(--text-muted)]">{label}</span>
            </div>
          ))}
        </div>

        {loading ? (
          <p className="py-8 text-center text-sm text-[color:var(--text-muted)]">Chargement…</p>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2">
            {templates.map((t) => (
              <TemplateCard key={t.id} template={t} onSelect={() => onSelect(t.id)} />
            ))}
          </div>
        )}

        <button
          className="command-button-secondary mt-4 w-full text-[color:var(--text-muted)]"
          type="button"
          onClick={onCancel}
        >
          Annuler
        </button>
      </div>
    </div>
  );
}
