import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { HangarAgentListItem } from "../../../shared/types";
import { MetricTile, PageHeader, cx } from "../../components/ui/CommandPrimitives";
import { ConfirmModal, ToastItem, ToastStack } from "../../components/agents/Overlays";
import { useAgentsViewModel } from "../../viewmodels/agents.viewmodel";
import { useProjectDataViewModel } from "../../viewmodels/projectData.viewmodel";
import { ipcService } from "../../services/ipc.service";
import { AgentWorkspacePanel } from "./components/AgentWorkspacePanel";
import { RunMissionModal } from "./components/RunMissionModal";
import {
  AgentMission, getAgentContextMap, getAgentMission, setAgentMission,
  generateReportContent, generateIncidentContent, nextIncidentId
} from "./constants";

// ─── Status badge (compact) ──────────────────────────────────────────────────────

function AgentStatusDot({ status }: { status: string }) {
  const color =
    status === "running" ? "bg-amber-400 animate-pulse" :
    status === "success" ? "bg-emerald-400" :
    status === "error"   ? "bg-rose-400" :
    status === "blocked" ? "bg-orange-400 animate-pulse" :
    "bg-zinc-600";
  return <span className={cx("inline-block h-2 w-2 shrink-0 rounded-full", color)} />;
}

function statusLabel(status: string): string {
  return status === "running" ? "Mission en cours" :
         status === "success" ? "Succès" :
         status === "error"   ? "Erreur" :
         status === "blocked" ? "Bloqué" : "Inactif";
}

// ─── Agent list row ──────────────────────────────────────────────────────────────

function AgentRow({
  agent, isSelected, mission,
  onSelect, onRun
}: {
  agent: HangarAgentListItem;
  isSelected: boolean;
  mission: AgentMission | null;
  onSelect: () => void;
  onRun: (id: string) => void;
}) {
  const effectiveStatus = mission?.status ?? (agent.status === "running" ? "running" : agent.lastSessionStatus ?? agent.status);

  return (
    <div
      className={cx(
        "group flex cursor-pointer items-center gap-3 rounded-xl border p-3 transition",
        isSelected
          ? "border-[#8e1f35]/35 bg-[#8e1f35]/10"
          : "border-white/[0.05] hover:border-white/[0.09] hover:bg-white/[0.02]"
      )}
      onClick={onSelect}
    >
      {/* Level / color indicator */}
      <div
        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-white/[0.06] font-mono text-xs font-bold text-zinc-300"
        style={{ backgroundColor: `${agent.config?.color ?? "#8e1f35"}22` }}
      >
        {agent.level}
      </div>

      {/* Info */}
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1.5">
          <AgentStatusDot status={effectiveStatus} />
          <p className="truncate text-sm font-medium text-zinc-100">{agent.name}</p>
        </div>
        <p className="truncate text-[11px] text-[color:var(--text-muted)]">{agent.role}</p>
      </div>

      {/* Mission source chip (if active) */}
      {mission?.sourceFile && (
        <span className="hidden shrink-0 rounded border border-sky-500/20 bg-sky-500/08 px-1.5 py-0.5 font-mono text-[9px] text-sky-400 xl:block">
          {mission.sourceFile.split("/").pop()}
        </span>
      )}

      {/* Run button */}
      <button
        type="button"
        className="shrink-0 rounded-lg bg-[#8e1f35]/70 px-2.5 py-1 text-xs font-medium text-zinc-100 opacity-0 transition group-hover:opacity-100 hover:bg-[#a61e3b]"
        onClick={(e) => { e.stopPropagation(); onRun(agent.id); }}
      >
        Run
      </button>
    </div>
  );
}

// ─── Main page ────────────────────────────────────────────────────────────────────

export function AgentsHangarPage(): JSX.Element {
  const navigate = useNavigate();
  const {
    agents, metrics, selectedAgentId, selectedAgentDetails, detailsLoading,
    loading, error, filters,
    refresh, selectAgent, setFilters, deleteAgent, cloneAgent,
    runAgent, stopAgent
  } = useAgentsViewModel();

  const { workspaceInfo, loadWorkspace } = useProjectDataViewModel();

  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [runModalAgentId, setRunModalAgentId] = useState<string | null>(null);
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  // Local missions state (from localStorage, refreshed when agent changes)
  const [missions, setMissions] = useState<Record<string, AgentMission>>({});

  const isNativeLinked = workspaceInfo?.mode === "native";

  useEffect(() => {
    void refresh();
    void loadWorkspace("project_default");
  }, [refresh, loadWorkspace]);

  // Refresh missions from localStorage whenever agents load
  useEffect(() => {
    const map: Record<string, AgentMission> = {};
    for (const agent of agents) {
      const m = getAgentMission(agent.id);
      if (m) map[agent.id] = m;
    }
    setMissions(map);
  }, [agents]);

  const pushToast = (tone: ToastItem["tone"], message: string) => {
    const id = `${Date.now()}_${Math.random()}`;
    setToasts((s) => [...s, { id, tone, message }]);
    setTimeout(() => setToasts((s) => s.filter((t) => t.id !== id)), 2800);
  };

  const selectedAgent = useMemo(() => agents.find((a) => a.id === selectedAgentId) ?? null, [agents, selectedAgentId]);

  const filteredAgents = useMemo(() => {
    const q = filters.query.trim().toLowerCase();
    return agents.filter((a) =>
      !q || a.name.toLowerCase().includes(q) || a.role.toLowerCase().includes(q)
    );
  }, [agents, filters.query]);

  // ── Agent CRUD ──────────────────────────────────────────────────────────────

  const handleDelete = async () => {
    if (!selectedAgent) return;
    await deleteAgent(selectedAgent.id);
    setDeleteModalOpen(false);
    pushToast("success", `${selectedAgent.name} supprimé.`);
  };

  const handleClone = async () => {
    if (!selectedAgent) return;
    await cloneAgent(selectedAgent.id);
    pushToast("success", `${selectedAgent.name} cloné.`);
  };

  // ── Mission simulation ──────────────────────────────────────────────────────

  const handleRunMission = async (
    agentId: string,
    missionInput: Omit<AgentMission, "agentId" | "startedAt" | "status">
  ) => {
    setRunModalAgentId(null);
    const agentName = agents.find((a) => a.id === agentId)?.name ?? agentId;
    const startedAt = new Date().toISOString();

    const mission: AgentMission = { agentId, ...missionInput, startedAt, status: "running" };
    setAgentMission(agentId, mission);
    setMissions((prev) => ({ ...prev, [agentId]: mission }));
    pushToast("info", `Mission lancée pour ${agentName}…`);

    // Call backend run (simulation mode)
    try {
      await runAgent(agentId, "project_default");
    } catch {
      // Ignore simulation errors - we handle output ourselves
    }

    // Simulate execution delay (1.5s)
    await new Promise((r) => setTimeout(r, 1500));

    const now = new Date();
    const date = now.toISOString().slice(0, 10);
    const time = now.toTimeString().slice(0, 8).replace(/:/g, "-");
    const slug = agentName.replace(/\s+/g, "-").toLowerCase();
    const outputFileName = `${missionInput.outputFolder}/report_${date}_${time}_${slug}.md`;
    let completedMission: AgentMission;

    // Write mock report to project if native folder linked
    if (isNativeLinked) {
      try {
        const content = generateReportContent(agentName, mission);
        await ipcService.createProjectDataFile("project_default", outputFileName, content);
        completedMission = { ...mission, status: "success", completedAt: new Date().toISOString(), outputFile: outputFileName };
        pushToast("success", `Rapport déposé : ${outputFileName}`);
      } catch {
        // File might already exist — still mark as success
        completedMission = { ...mission, status: "success", completedAt: new Date().toISOString(), outputFile: outputFileName };
        pushToast("success", `Mission terminée.`);
      }
    } else {
      completedMission = { ...mission, status: "success", completedAt: new Date().toISOString() };
      pushToast("success", `Mission simulée (aucun dossier lié).`);
    }

    setAgentMission(agentId, completedMission);
    setMissions((prev) => ({ ...prev, [agentId]: completedMission }));
  };

  const handleStop = async (agentId: string) => {
    await stopAgent(agentId);
    const m = getAgentMission(agentId);
    if (m) {
      let stopped: AgentMission = { ...m, status: "error", error: "Mission arrêtée manuellement", completedAt: new Date().toISOString() };
      // Create incident in project if native linked
      if (isNativeLinked) {
        const incidentId = nextIncidentId();
        const incidentPath = `Incidents/${incidentId}.md`;
        try {
          const agentName = agents.find((a) => a.id === agentId)?.name ?? agentId;
          await ipcService.createProjectDataFile("project_default", incidentPath, generateIncidentContent(agentName, "Mission arrêtée manuellement", incidentId));
          stopped = { ...stopped, incidentFile: incidentPath, status: "blocked" };
        } catch { /* ignore */ }
      }
      setAgentMission(agentId, stopped);
      setMissions((prev) => ({ ...prev, [agentId]: stopped }));
    }
    pushToast("info", `Agent ${agentId} arrêté.`);
  };

  // ── Computed ─────────────────────────────────────────────────────────────────

  const runningCount = Object.values(missions).filter((m) => m.status === "running").length;
  const blockedCount = Object.values(missions).filter((m) => m.status === "blocked" || m.status === "error").length;

  const runModalAgent = agents.find((a) => a.id === runModalAgentId) ?? null;
  const runModalContextMap = runModalAgentId ? getAgentContextMap(runModalAgentId) : { read: [], write: [], create: [] };

  // ── Render ─────────────────────────────────────────────────────────────────────

  return (
    <section className="space-y-4">
      <PageHeader
        eyebrow="Agents · Hangar"
        title="Agents Hangar"
        description="Supervisez vos agents, assignez des missions depuis le Project Data Folder et suivez leur production."
        actions={
          <>
            <input
              className="command-input"
              value={filters.query}
              onChange={(e) => setFilters({ query: e.target.value })}
              placeholder="Rechercher un agent…"
            />
            <button className="command-button-primary" type="button" onClick={() => navigate("/agents/new")}>
              + Nouvel agent
            </button>
          </>
        }
      />

      {error && <p className="rounded-lg border border-[#d6455d]/30 bg-[#d6455d]/10 px-3 py-2 text-sm text-rose-100">{error}</p>}

      {/* Native folder warning */}
      {!isNativeLinked && (
        <div className="flex items-center gap-3 rounded-lg border border-amber-400/20 bg-amber-400/05 px-4 py-2.5">
          <span className="h-1.5 w-1.5 rounded-full bg-amber-400" />
          <p className="text-xs text-amber-200">
            Aucun dossier natif lié — les missions ne peuvent pas lire/écrire dans le Project Data Folder.
            <a href="#/project-data" className="ml-2 underline hover:text-amber-100">Lier un dossier →</a>
          </p>
        </div>
      )}

      {/* Metrics */}
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
        <MetricTile label="Agents"         value={String(metrics.totalAgents)}        detail="Enregistrés"       tone="primary" />
        <MetricTile label="En mission"     value={String(runningCount)}                detail="En cours"          tone="warning" />
        <MetricTile label="Succès global"  value={`${metrics.successRateGlobal}%`}    detail="Toutes sessions"   tone="gold" />
        <MetricTile label="Bloqués"        value={String(blockedCount)}               detail="Nécessitent attention" tone={blockedCount > 0 ? "error" : "neutral"} />
        <MetricTile label="Sans manager"   value={String(metrics.agentsWithoutManager)} detail="Chaîne de commande" tone={metrics.agentsWithoutManager > 0 ? "warning" : "neutral"} />
      </div>

      {/* Main layout */}
      <div className="grid gap-4 xl:grid-cols-[340px_1fr]">
        {/* ── Agent list ── */}
        <div className="space-y-2">
          {loading && agents.length === 0 ? (
            <p className="text-sm text-[color:var(--text-muted)]">Chargement des agents…</p>
          ) : filteredAgents.length === 0 ? (
            <p className="text-sm text-[color:var(--text-muted)]">Aucun agent trouvé.</p>
          ) : (
            filteredAgents.map((agent) => (
              <AgentRow
                key={agent.id}
                agent={agent}
                isSelected={agent.id === selectedAgentId}
                mission={missions[agent.id] ?? null}
                onSelect={() => void selectAgent(agent.id)}
                onRun={(id) => setRunModalAgentId(id)}
              />
            ))
          )}

          {/* Stop + bulk actions for running agents */}
          {Object.entries(missions).filter(([, m]) => m.status === "running").map(([agentId]) => {
            const agent = agents.find((a) => a.id === agentId);
            if (!agent) return null;
            return (
              <button
                key={agentId}
                type="button"
                className="flex w-full items-center justify-between gap-2 rounded-xl border border-amber-400/20 bg-amber-400/05 px-3 py-2 text-xs text-amber-200 hover:bg-amber-400/10 transition"
                onClick={() => void handleStop(agentId)}
              >
                <span className="flex items-center gap-2">
                  <span className="h-1.5 w-1.5 rounded-full bg-amber-400 animate-pulse" />
                  {agent.name} — en mission
                </span>
                <span className="rounded border border-amber-400/30 px-1.5 py-0.5">Arrêter</span>
              </button>
            );
          })}
        </div>

        {/* ── Workspace panel ── */}
        <AgentWorkspacePanel
          agent={selectedAgent}
          details={selectedAgentDetails}
          detailsLoading={detailsLoading}
          mission={selectedAgent ? (missions[selectedAgent.id] ?? null) : null}
          isNativeLinked={isNativeLinked}
          onRun={(id) => setRunModalAgentId(id)}
          onEdit={() => selectedAgent && navigate(`/agents/${selectedAgent.id}/edit`)}
          onDelete={() => setDeleteModalOpen(true)}
          onClone={() => void handleClone()}
        />
      </div>

      <ConfirmModal
        open={deleteModalOpen && Boolean(selectedAgent)}
        title="Supprimer l'agent"
        message={`Supprimer ${selectedAgent?.name ?? "cet agent"} ?`}
        confirmLabel="Supprimer"
        onConfirm={() => void handleDelete()}
        onCancel={() => setDeleteModalOpen(false)}
      />

      {runModalAgentId && runModalAgent && (
        <RunMissionModal
          agentId={runModalAgentId}
          agentName={runModalAgent.name}
          contextMap={runModalContextMap}
          isNativeLinked={isNativeLinked}
          onRun={(mission) => void handleRunMission(runModalAgentId, mission)}
          onCancel={() => setRunModalAgentId(null)}
        />
      )}

      <ToastStack toasts={toasts} />
    </section>
  );
}
