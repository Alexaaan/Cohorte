import { useState } from "react";
import { cx } from "../../../components/ui/CommandPrimitives";
import { HangarAgentDetails, HangarAgentListItem } from "../../../../shared/types";
import {
  AgentContextMap, AgentMission,
  ALL_KNOWN_FOLDERS, DEFAULT_CONTEXT_MAP,
  getAgentContextMap, setAgentContextMap
} from "../constants";

// ─── Status badge ──────────────────────────────────────────────────────────────

function StatusBadge({ status }: { status: string }) {
  const cfg: Record<string, { dot: string; text: string; label: string }> = {
    running: { dot: "bg-amber-400 animate-pulse", text: "text-amber-200", label: "En mission" },
    success: { dot: "bg-emerald-400",             text: "text-emerald-200", label: "Succès" },
    error:   { dot: "bg-rose-400",                text: "text-rose-200",   label: "Erreur" },
    blocked: { dot: "bg-orange-400 animate-pulse",text: "text-orange-200", label: "Bloqué" },
    idle:    { dot: "bg-zinc-500",                text: "text-zinc-400",   label: "Inactif" }
  };
  const c = cfg[status] ?? cfg.idle;
  return (
    <span className="flex items-center gap-1.5">
      <span className={cx("h-1.5 w-1.5 rounded-full shrink-0", c.dot)} />
      <span className={cx("text-xs font-medium", c.text)}>{c.label}</span>
    </span>
  );
}

// ─── Section wrapper ───────────────────────────────────────────────────────────

function Section({ label, children, className }: { label: string; children: React.ReactNode; className?: string }) {
  return (
    <div className={cx("rounded-xl border border-white/[0.05] bg-[#0f1115]/70 p-3", className)}>
      <p className="mb-2 font-mono text-[9px] uppercase tracking-[0.2em] text-[color:var(--text-muted)]">{label}</p>
      {children}
    </div>
  );
}

// ─── Context map editor ────────────────────────────────────────────────────────

type Permission = "read" | "write" | "create";

const PERM_CONFIG: Record<Permission, { label: string; color: string }> = {
  read:   { label: "READ",   color: "border-sky-500/30 bg-sky-500/10 text-sky-300" },
  write:  { label: "WRITE",  color: "border-emerald-500/30 bg-emerald-500/10 text-emerald-300" },
  create: { label: "CREATE", color: "border-amber-500/30 bg-amber-500/10 text-amber-300" }
};

function ContextMapEditor({ agentId, map, onChange }: { agentId: string; map: AgentContextMap; onChange: (map: AgentContextMap) => void }) {
  const toggle = (perm: Permission, folder: string) => {
    const current = map[perm];
    const next = current.includes(folder)
      ? current.filter((f) => f !== folder)
      : [...current, folder];
    const updated = { ...map, [perm]: next };
    setAgentContextMap(agentId, updated);
    onChange(updated);
  };

  return (
    <div className="space-y-2">
      {(["read", "write", "create"] as Permission[]).map((perm) => {
        const { label, color } = PERM_CONFIG[perm];
        return (
          <div key={perm}>
            <span className={cx("mb-1.5 inline-block rounded border px-1.5 py-px font-mono text-[9px] uppercase tracking-[0.14em]", color)}>
              {label}
            </span>
            <div className="flex flex-wrap gap-1">
              {ALL_KNOWN_FOLDERS.map((folder) => {
                const active = map[perm].includes(folder);
                return (
                  <button
                    key={folder}
                    type="button"
                    className={cx(
                      "rounded border px-1.5 py-0.5 text-[10px] transition",
                      active
                        ? "border-white/[0.12] bg-white/[0.06] text-zinc-200"
                        : "border-white/[0.04] text-zinc-600 hover:border-white/[0.08] hover:text-zinc-400"
                    )}
                    onClick={() => toggle(perm, folder)}
                  >
                    {active ? "✓ " : "✗ "}{folder}
                  </button>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
}

// ─── Main panel ────────────────────────────────────────────────────────────────

interface AgentWorkspacePanelProps {
  agent: HangarAgentListItem | null;
  details: HangarAgentDetails | null;
  detailsLoading: boolean;
  mission: AgentMission | null;
  isNativeLinked: boolean;
  onRun: (agentId: string) => void;
  onEdit: () => void;
  onDelete: () => void;
  onClone: () => void;
}

export function AgentWorkspacePanel({
  agent, details, detailsLoading, mission, isNativeLinked,
  onRun, onEdit, onDelete, onClone
}: AgentWorkspacePanelProps) {
  const [contextMap, setContextMap] = useState<AgentContextMap>(() =>
    agent ? getAgentContextMap(agent.id) : structuredClone(DEFAULT_CONTEXT_MAP)
  );
  const [contextEditMode, setContextEditMode] = useState(false);

  if (!agent) {
    return (
      <div className="flex min-h-[500px] flex-col items-center justify-center rounded-2xl border border-white/[0.05] bg-[#0f1115]/60 p-8 text-center">
        <svg viewBox="0 0 48 48" className="mb-4 h-12 w-12 text-[color:var(--text-muted)]" fill="none" stroke="currentColor" strokeWidth="1.2">
          <circle cx="20" cy="18" r="6" />
          <circle cx="32" cy="16" r="5" />
          <path d="M6 40a14 14 0 0 1 28 0M26 40a10 10 0 0 1 18 0" />
        </svg>
        <p className="text-sm text-[color:var(--text-secondary)]">Sélectionnez un agent pour voir son espace de travail.</p>
      </div>
    );
  }

  const effectiveStatus = mission?.status ?? (agent.status === "running" ? "running" : agent.lastSessionStatus ?? agent.status);
  const isBlocked = effectiveStatus === "blocked" || effectiveStatus === "error";

  const handleContextChange = (newMap: AgentContextMap) => {
    setContextMap(newMap);
  };

  return (
    <div className="space-y-3">
      {/* ── 1. IDENTITÉ ── */}
      <div className="flex items-start justify-between gap-4 rounded-2xl border border-white/[0.06] bg-[#0f1115]/80 p-4">
        <div className="flex items-start gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-white/[0.06]" style={{ backgroundColor: `${agent.config?.color ?? "#8e1f35"}22` }}>
            <span className="font-mono text-xs font-bold text-zinc-300">{agent.level}</span>
          </div>
          <div>
            <h3 className="text-base font-semibold text-zinc-50">{agent.name}</h3>
            <p className="text-xs text-[color:var(--text-secondary)]">{agent.role}</p>
            {agent.managerName && (
              <p className="mt-0.5 text-[11px] text-[color:var(--text-muted)]">Manager : {agent.managerName}</p>
            )}
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <StatusBadge status={effectiveStatus} />
          <button className="command-button-primary rounded-lg px-3 py-1.5 text-xs" type="button" onClick={() => onRun(agent.id)}>
            Lancer mission
          </button>
        </div>
      </div>

      {/* ── 2+3 MISSION + CONTEXTE ── */}
      <div className="grid gap-3 sm:grid-cols-2">
        {/* 2. Mission actuelle */}
        <Section label="2. Que fait-il ?">
          {mission ? (
            <div className="space-y-1.5">
              <div className="flex items-center gap-1.5">
                <StatusBadge status={mission.status} />
              </div>
              {mission.sourceType === "file" && mission.sourceFile ? (
                <div className="rounded-lg border border-white/[0.05] bg-[#09090b]/60 px-2.5 py-2">
                  <p className="mb-0.5 text-[10px] text-[color:var(--text-muted)]">Source</p>
                  <p className="font-mono text-[11px] text-sky-300">/{mission.sourceFile}</p>
                </div>
              ) : mission.prompt ? (
                <div className="rounded-lg border border-white/[0.05] bg-[#09090b]/60 px-2.5 py-2">
                  <p className="mb-0.5 text-[10px] text-[color:var(--text-muted)]">Prompt</p>
                  <p className="truncate text-[11px] text-zinc-300">"{mission.prompt}"</p>
                </div>
              ) : null}
              {mission.outputFile && (
                <div className="rounded-lg border border-white/[0.05] bg-[#09090b]/60 px-2.5 py-2">
                  <p className="mb-0.5 text-[10px] text-[color:var(--text-muted)]">Output</p>
                  <p className="font-mono text-[11px] text-emerald-300">/{mission.outputFile}</p>
                </div>
              )}
              <p className="font-mono text-[10px] text-[color:var(--text-muted)]">
                {mission.startedAt ? new Date(mission.startedAt).toLocaleString("fr-FR") : ""}
              </p>
            </div>
          ) : (
            <div className="space-y-2">
              <p className="text-xs text-[color:var(--text-muted)]">Aucune mission active.</p>
              {!isNativeLinked && (
                <p className="rounded border border-amber-400/20 bg-amber-400/05 px-2 py-1.5 text-[10px] text-amber-300">
                  Liez un dossier natif pour sélectionner une source de mission.
                </p>
              )}
            </div>
          )}
        </Section>

        {/* 3. Ce qu'il sait */}
        <Section label="3. Ce qu'il sait">
          <button
            type="button"
            className="mb-2 rounded border border-white/[0.07] px-2 py-0.5 text-[10px] text-zinc-400 hover:bg-white/[0.04] transition"
            onClick={() => setContextEditMode((v) => !v)}
          >
            {contextEditMode ? "Fermer" : "Configurer"}
          </button>
          {contextEditMode ? (
            <ContextMapEditor agentId={agent.id} map={contextMap} onChange={handleContextChange} />
          ) : (
            <div className="space-y-1.5">
              {(["read", "write", "create"] as Permission[]).map((perm) => {
                const { label, color } = PERM_CONFIG[perm];
                const folders = contextMap[perm];
                return folders.length > 0 ? (
                  <div key={perm} className="flex items-start gap-2">
                    <span className={cx("mt-px shrink-0 rounded border px-1 py-px font-mono text-[9px]", color)}>{label}</span>
                    <p className="text-[11px] text-zinc-300">{folders.join(" · ")}</p>
                  </div>
                ) : null;
              })}
              {!isNativeLinked && (
                <p className="mt-1 text-[10px] text-[color:var(--text-muted)] italic">
                  Dossier natif requis pour l'accès réel aux fichiers.
                </p>
              )}
            </div>
          )}
        </Section>
      </div>

      {/* ── 4+5 OUTPUTS + PERFORMANCE ── */}
      <div className="grid gap-3 sm:grid-cols-2">
        {/* 4. Ce qu'il produit */}
        <Section label="4. Ce qu'il produit">
          {mission?.outputFile ? (
            <div className="space-y-1">
              <div className="rounded-lg border border-white/[0.05] bg-[#09090b]/60 px-2.5 py-2">
                <p className="font-mono text-[11px] text-emerald-300">/{mission.outputFile}</p>
                <p className="font-mono text-[10px] text-[color:var(--text-muted)]">
                  {mission.completedAt ? new Date(mission.completedAt).toLocaleDateString("fr-FR") : ""}
                </p>
              </div>
              {mission.incidentFile && (
                <div className="rounded-lg border border-rose-500/20 bg-rose-500/05 px-2.5 py-2">
                  <p className="font-mono text-[11px] text-rose-300">/{mission.incidentFile}</p>
                  <p className="text-[10px] text-rose-400">Incident créé</p>
                </div>
              )}
            </div>
          ) : (
            <p className="text-xs text-[color:var(--text-muted)]">
              Aucun output. Lancez une mission pour produire un rapport.
            </p>
          )}
        </Section>

        {/* 5. Performance */}
        <Section label="5. Est-il performant ?">
          {detailsLoading ? (
            <p className="text-xs text-[color:var(--text-muted)]">Chargement…</p>
          ) : details ? (
            <div className="grid grid-cols-2 gap-1.5">
              {[
                ["Succès",   `${details.successRate}%`],
                ["Durée moy", details.averageDurationMs > 0 ? `${(details.averageDurationMs / 1000).toFixed(1)}s` : "-"],
                ["Sessions",  String(details.totalSessions)]
              ].map(([label, value]) => (
                <div key={label} className="rounded-lg border border-white/[0.04] bg-white/[0.02] p-2">
                  <p className="text-[10px] text-[color:var(--text-muted)]">{label}</p>
                  <p className="font-mono text-sm font-semibold text-zinc-100">{value}</p>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs text-[color:var(--text-muted)]">Aucune session enregistrée.</p>
          )}
        </Section>
      </div>

      {/* ── 6. BLOCAGE (conditionnel) ── */}
      {isBlocked && (
        <Section label="6. Est-il bloqué ?" className="border-rose-500/20 bg-rose-500/04">
          <div className="flex items-start gap-3">
            <div className="shrink-0 rounded-lg border border-rose-500/30 bg-rose-500/10 p-2">
              <svg viewBox="0 0 20 20" className="h-4 w-4 text-rose-300" fill="none" stroke="currentColor" strokeWidth="1.8">
                <path d="M10 3v8M10 15v.5" strokeLinecap="round" />
                <circle cx="10" cy="10" r="9" />
              </svg>
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-medium text-rose-200">
                {effectiveStatus === "blocked" ? "Agent bloqué" : "Dernière mission échouée"}
              </p>
              {mission?.error && <p className="mt-0.5 text-[11px] text-rose-300">{mission.error}</p>}
              {mission?.incidentFile && (
                <p className="mt-1 font-mono text-[11px] text-rose-300">
                  Incident : <span className="text-rose-200">/{mission.incidentFile}</span>
                </p>
              )}
            </div>
          </div>
        </Section>
      )}

      {/* ── Description ── */}
      {details?.description && !detailsLoading && (
        <div className="rounded-xl border border-white/[0.04] bg-white/[0.02] p-3 text-xs leading-5 text-[color:var(--text-secondary)]">
          {details.description}
        </div>
      )}

      {/* ── Actions ── */}
      <div className="flex gap-2 pt-1">
        <button className="command-button-secondary flex-1 text-xs" type="button" onClick={onEdit}>Éditer</button>
        <button className="command-button-secondary flex-1 text-xs" type="button" onClick={onClone}>Cloner</button>
        <button className="command-button-secondary flex-1 text-xs text-rose-300 hover:border-rose-500/30" type="button" onClick={onDelete}>Supprimer</button>
      </div>
    </div>
  );
}
