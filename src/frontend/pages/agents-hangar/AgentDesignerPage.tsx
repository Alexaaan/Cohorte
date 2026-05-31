import { FormEvent, useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Agent } from "../../../shared/types";
import { PageHeader, Panel, StatusPill, cx } from "../../components/ui/CommandPrimitives";
import { ipcService } from "../../services/ipc.service";

type DesignerMode = "create" | "edit";

const DEFAULT_AGENT: Agent = {
  id: "",
  name: "",
  role: "",
  status: "idle",
  level: 1,
  description: "",
  systemPrompt: "",
  managerId: null,
  targetRepo: "local/project",
  config: {
    avatar: "bot_new.png",
    color: "#8e1f35"
  }
};

const PROMPT_STARTER = `Tu es un agent IA spécialisé.

Objectif :
- Décris précisément ce que l'agent doit réussir.

Méthode de travail :
- Lire le contexte projet avant d'agir.
- Produire une réponse structurée, claire et vérifiable.
- Signaler les risques ou blocages au lieu d'inventer.

Format attendu :
- Résumé court
- Actions réalisées
- Fichiers ou dossiers concernés
- Prochaines étapes`;

export function AgentCreatePage(): JSX.Element {
  return <AgentDesignerPage mode="create" />;
}

export function AgentEditPage(): JSX.Element {
  return <AgentDesignerPage mode="edit" />;
}

function AgentDesignerPage({ mode }: { mode: DesignerMode }): JSX.Element {
  const navigate = useNavigate();
  const { agentId } = useParams();
  const [agents, setAgents] = useState<Agent[]>([]);
  const [draft, setDraft] = useState<Agent>(DEFAULT_AGENT);
  const [loading, setLoading] = useState(mode === "edit");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [idTouched, setIdTouched] = useState(false);

  useEffect(() => {
    let canceled = false;

    async function loadAgents(): Promise<void> {
      setLoading(true);
      setError(null);
      try {
        const loadedAgents = await ipcService.getAgents();
        if (canceled) return;
        setAgents(loadedAgents);

        if (mode === "edit") {
          const currentAgent = loadedAgents.find((agent) => agent.id === agentId);
          if (!currentAgent) {
            setError(`Agent introuvable : ${agentId ?? ""}`);
            return;
          }
          setDraft({
            ...DEFAULT_AGENT,
            ...currentAgent,
            systemPrompt: currentAgent.systemPrompt ?? ""
          });
          return;
        }

        setDraft({
          ...DEFAULT_AGENT,
          systemPrompt: PROMPT_STARTER
        });
      } catch (loadError) {
        if (!canceled) setError(loadError instanceof Error ? loadError.message : "Impossible de charger les agents");
      } finally {
        if (!canceled) setLoading(false);
      }
    }

    void loadAgents();
    return () => {
      canceled = true;
    };
  }, [agentId, mode]);

  const managerOptions = useMemo(
    () => agents.filter((agent) => agent.id !== draft.id).map((agent) => ({ id: agent.id, name: agent.name })),
    [agents, draft.id]
  );

  const validation = useMemo(() => {
    if (!draft.id.trim()) return "L'identifiant est obligatoire.";
    if (!/^[a-zA-Z0-9_-]+$/.test(draft.id.trim())) return "L'identifiant accepte seulement lettres, chiffres, tirets et underscores.";
    if (!draft.name.trim()) return "Le nom est obligatoire.";
    if (!draft.role.trim()) return "Le rôle est obligatoire.";
    if (mode === "create" && agents.some((agent) => agent.id === draft.id.trim())) return "Cet identifiant existe déjà.";
    return null;
  }, [agents, draft.id, draft.name, draft.role, mode]);

  const promptQuality = useMemo(() => {
    const prompt = draft.systemPrompt?.trim() ?? "";
    let score = 0;
    if (draft.name.trim()) score += 20;
    if (draft.role.trim()) score += 20;
    if ((draft.description ?? "").trim().length >= 40) score += 20;
    if (prompt.length >= 120) score += 25;
    if (prompt.includes("-")) score += 15;
    return Math.min(score, 100);
  }, [draft]);

  const updateDraft = (next: Partial<Agent>): void => {
    setDraft((current) => ({ ...current, ...next }));
  };

  const updateName = (name: string): void => {
    setDraft((current) => ({
      ...current,
      name,
      id: mode === "create" && !idTouched ? slugifyAgentId(name) : current.id
    }));
  };

  const handleSubmit = async (event: FormEvent): Promise<void> => {
    event.preventDefault();
    if (validation) return;

    const agentToSave: Agent = {
      ...draft,
      id: draft.id.trim(),
      name: draft.name.trim(),
      role: draft.role.trim(),
      description: draft.description?.trim() ?? "",
      systemPrompt: draft.systemPrompt?.trim() ?? "",
      targetRepo: draft.targetRepo.trim() || "local/project",
      level: Math.max(1, Number(draft.level) || 1),
      config: {
        avatar: draft.config.avatar.trim() || "bot_new.png",
        color: draft.config.color || "#8e1f35"
      }
    };

    setSaving(true);
    setError(null);
    try {
      if (mode === "create") {
        await ipcService.createAgent(agentToSave);
      } else {
        await ipcService.updateAgent(agentToSave);
      }
      navigate("/agents");
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Impossible d'enregistrer l'agent");
    } finally {
      setSaving(false);
    }
  };

  const pageTitle = mode === "create" ? "Créer un agent" : `Modifier ${draft.name || agentId || "agent"}`;

  return (
    <form className="space-y-4" onSubmit={(event) => void handleSubmit(event)}>
      <PageHeader
        eyebrow={mode === "create" ? "Agent Designer · Création" : "Agent Designer · Édition"}
        title={pageTitle}
        description="Construisez l'identité, le rôle et le prompt système de l'agent pour qu'il sache clairement quoi faire."
        actions={
          <>
            <button className="command-button-secondary" type="button" onClick={() => navigate("/agents")}>
              ← Hangar
            </button>
            <button className="command-button-primary" type="submit" disabled={saving || Boolean(validation)}>
              {saving ? "Enregistrement..." : mode === "create" ? "Créer l'agent" : "Enregistrer"}
            </button>
          </>
        }
      />

      {error && <p className="rounded-lg border border-[#d6455d]/30 bg-[#d6455d]/10 px-3 py-2 text-sm text-rose-100">{error}</p>}
      {validation && <p className="rounded-lg border border-amber-400/25 bg-amber-400/10 px-3 py-2 text-sm text-amber-100">{validation}</p>}

      {loading ? (
        <Panel>
          <p className="text-sm text-[color:var(--text-secondary)]">Chargement de l'agent...</p>
        </Panel>
      ) : (
        <div className="grid gap-4 xl:grid-cols-[1fr_360px]">
          <div className="space-y-4">
            <Panel title="Identité" subtitle="Ce que l'utilisateur comprend en premier">
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="Nom public">
                  <input className="command-input w-full" value={draft.name} onChange={(event) => updateName(event.target.value)} placeholder="Backend Guardian" />
                </Field>
                <Field label="Identifiant technique">
                  <input
                    className="command-input w-full"
                    value={draft.id}
                    disabled={mode === "edit"}
                    onChange={(event) => {
                      setIdTouched(true);
                      updateDraft({ id: event.target.value });
                    }}
                    placeholder="backend_guardian"
                  />
                </Field>
                <Field label="Rôle">
                  <input className="command-input w-full" value={draft.role} onChange={(event) => updateDraft({ role: event.target.value })} placeholder="Backend Developer" />
                </Field>
                <Field label="Niveau">
                  <input
                    className="command-input w-full"
                    type="number"
                    min={1}
                    max={10}
                    value={draft.level}
                    onChange={(event) => updateDraft({ level: Number(event.target.value) || 1 })}
                  />
                </Field>
                <Field label="Manager">
                  <select
                    className="command-input w-full"
                    value={draft.managerId ?? ""}
                    onChange={(event) => updateDraft({ managerId: event.target.value || null })}
                  >
                    <option value="">Aucun manager</option>
                    {managerOptions.map((manager) => (
                      <option key={manager.id} value={manager.id}>{manager.name}</option>
                    ))}
                  </select>
                </Field>
                <Field label="Projet cible">
                  <input className="command-input w-full" value={draft.targetRepo} onChange={(event) => updateDraft({ targetRepo: event.target.value })} placeholder="local/project" />
                </Field>
              </div>
            </Panel>

            <Panel title="Mission de l'agent" subtitle="Expliquez à quoi il sert, pas juste son nom">
              <textarea
                className="min-h-[120px] w-full resize-y rounded-lg border border-white/[0.06] bg-[#09090b]/90 p-3 text-sm leading-6 text-zinc-100 outline-none focus:border-[#c12b4a]/60"
                value={draft.description ?? ""}
                onChange={(event) => updateDraft({ description: event.target.value })}
                placeholder="Décrivez quand utiliser cet agent, ses responsabilités et ses limites."
              />
            </Panel>

            <Panel title="Prompt système" subtitle="Le comportement interne de l'agent">
              <textarea
                className="min-h-[360px] w-full resize-y rounded-lg border border-white/[0.06] bg-[#09090b]/90 p-3 font-mono text-sm leading-6 text-zinc-100 outline-none focus:border-[#c12b4a]/60"
                value={draft.systemPrompt ?? ""}
                onChange={(event) => updateDraft({ systemPrompt: event.target.value })}
                placeholder={PROMPT_STARTER}
                spellCheck
              />
            </Panel>
          </div>

          <aside className="space-y-4">
            <Panel title="Preview agent" subtitle="Aperçu en direct">
              <div className="rounded-2xl border border-white/[0.06] bg-[#0f1115]/80 p-4">
                <div className="mb-4 flex items-start gap-3">
                  <div
                    className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-white/[0.08] font-mono text-sm font-bold text-zinc-100"
                    style={{ backgroundColor: `${draft.config.color}33` }}
                  >
                    {draft.level || 1}
                  </div>
                  <div className="min-w-0">
                    <h3 className="truncate text-base font-semibold text-zinc-50">{draft.name || "Nouvel agent"}</h3>
                    <p className="truncate text-xs text-[color:var(--text-secondary)]">{draft.role || "Rôle à définir"}</p>
                    <p className="mt-1 font-mono text-[10px] text-[color:var(--text-muted)]">{draft.id || "agent_id"}</p>
                  </div>
                </div>
                <p className="text-xs leading-5 text-[color:var(--text-secondary)]">
                  {(draft.description ?? "").trim() || "Ajoutez une description pour expliquer quand utiliser cet agent."}
                </p>
              </div>
            </Panel>

            <Panel title="Customisation">
              <div className="space-y-3">
                <Field label="Couleur">
                  <div className="flex gap-2">
                    <input
                      className="h-10 w-12 rounded-lg border border-white/[0.08] bg-[#09090b]"
                      type="color"
                      value={draft.config.color}
                      onChange={(event) => updateDraft({ config: { ...draft.config, color: event.target.value } })}
                    />
                    <input
                      className="command-input min-w-0 flex-1"
                      value={draft.config.color}
                      onChange={(event) => updateDraft({ config: { ...draft.config, color: event.target.value } })}
                    />
                  </div>
                </Field>
                <Field label="Avatar">
                  <input
                    className="command-input w-full"
                    value={draft.config.avatar}
                    onChange={(event) => updateDraft({ config: { ...draft.config, avatar: event.target.value } })}
                    placeholder="bot_new.png"
                  />
                </Field>
              </div>
            </Panel>

            <Panel title="Qualité">
              <div className="space-y-3">
                <div>
                  <div className="mb-1 flex items-center justify-between text-xs">
                    <span className="text-[color:var(--text-secondary)]">Score de préparation</span>
                    <span className="font-mono text-zinc-100">{promptQuality}%</span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-white/[0.06]">
                    <div
                      className={cx(
                        "h-full rounded-full transition-all",
                        promptQuality >= 75 ? "bg-emerald-400" : promptQuality >= 45 ? "bg-amber-400" : "bg-rose-400"
                      )}
                      style={{ width: `${promptQuality}%` }}
                    />
                  </div>
                </div>
                <div className="space-y-2 text-xs text-[color:var(--text-secondary)]">
                  <ChecklistItem done={Boolean(draft.name.trim())}>Nom clair</ChecklistItem>
                  <ChecklistItem done={Boolean(draft.role.trim())}>Rôle précis</ChecklistItem>
                  <ChecklistItem done={(draft.description ?? "").trim().length >= 40}>Mission expliquée</ChecklistItem>
                  <ChecklistItem done={(draft.systemPrompt ?? "").trim().length >= 120}>Prompt exploitable</ChecklistItem>
                </div>
              </div>
            </Panel>

            <Panel title="Templates">
              <StatusPill tone="warning">Bientôt</StatusPill>
              <p className="mt-2 text-xs leading-5 text-[color:var(--text-secondary)]">
                Les prochains templates permettront de partir d'un profil type : développeur, QA, product, sécurité ou documentation.
              </p>
            </Panel>
          </aside>
        </div>
      )}
    </form>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }): JSX.Element {
  return (
    <label className="block">
      <span className="mb-1 block text-[11px] uppercase tracking-[0.14em] text-[color:var(--text-muted)]">{label}</span>
      {children}
    </label>
  );
}

function ChecklistItem({ done, children }: { done: boolean; children: React.ReactNode }): JSX.Element {
  return (
    <p className={done ? "text-emerald-200" : "text-[color:var(--text-muted)]"}>
      {done ? "✓" : "○"} {children}
    </p>
  );
}

function slugifyAgentId(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");
}
