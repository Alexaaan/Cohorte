import { useEffect } from "react";
import { MetricTile, PageHeader, Panel, StatusPill } from "../components/ui/CommandPrimitives";
import { useDashboardViewModel } from "../viewmodels/dashboard.viewmodel";

function formatLastSession(minutes: number | null): string {
  if (minutes === null) return "Aucune session";
  if (minutes <= 0) return "À l’instant";
  if (minutes < 60) return `Il y a ${minutes} min`;
  const hours = Math.floor(minutes / 60);
  return `Il y a ${hours} h`;
}

function formatDate(value: string | null): string {
  if (!value) return "Jamais";
  return new Intl.DateTimeFormat("fr-FR", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit"
  }).format(new Date(value));
}

function successRate(success: number, total: number): string {
  if (total === 0) return "0%";
  return `${Math.round((success / total) * 100)}%`;
}

export function DashboardPage(): JSX.Element {
  const { dashboardData, refresh, loading, error } = useDashboardViewModel();
  const project = dashboardData.projectData;

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const lastSessionLabel = formatLastSession(dashboardData.lastSessionMinutesAgo);
  const projectName = project.projectName ?? "Project Data";
  const projectMode = project.workspaceMode === "native" ? "Dossier local lié" : "Espace sandbox";

  return (
    <section className="space-y-4">
      <PageHeader
        eyebrow="Vue mission"
        title="Mission Dashboard"
        description="Résumé simple de Cohorte : agents disponibles, sessions exécutées et état du Project Data System."
        actions={
          <>
            <StatusPill tone={project.exists ? "success" : "warning"}>
              {project.exists ? "Projet prêt" : "Projet à initialiser"}
            </StatusPill>
            <StatusPill tone={project.workspaceMode === "native" ? "info" : "primary"}>{projectMode}</StatusPill>
          </>
        }
      />

      {error ? (
        <p className="rounded-lg border border-[#d6455d]/30 bg-[#d6455d]/15 px-3 py-2 text-sm text-rose-100">{error}</p>
      ) : null}

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <MetricTile
          label="Agents"
          value={loading ? "..." : String(dashboardData.totalAgents)}
          detail={`${dashboardData.managerCount} managers / ${dashboardData.childAgentCount} agents liés`}
          tone="primary"
        />
        <MetricTile
          label="Sessions"
          value={loading ? "..." : String(dashboardData.totalSessions)}
          detail={`${successRate(dashboardData.successfulSessions, dashboardData.totalSessions)} réussite`}
          tone="info"
        />
        <MetricTile
          label="Fichiers projet"
          value={loading ? "..." : String(project.totalFiles)}
          detail={`${project.totalFolders} dossiers suivis`}
          tone="gold"
        />
        <MetricTile
          label="Contexte"
          value={loading ? "..." : `${project.completeness}%`}
          detail={`Mis à jour : ${formatDate(project.lastUpdated)}`}
          tone={project.completeness >= 70 ? "success" : "warning"}
        />
      </div>

      <div className="grid gap-4 xl:grid-cols-[1.15fr_0.85fr]">
        <Panel title={projectName} subtitle="État réel du Project Data System">
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-xl border border-white/[0.06] bg-white/[0.025] p-3">
              <p className="text-[11px] uppercase tracking-[0.16em] text-[color:var(--text-muted)]">Stockage</p>
              <p className="mt-2 text-sm font-medium text-zinc-100">{projectMode}</p>
              <p className="mt-1 text-xs text-[color:var(--text-secondary)]">
                Les agents lisent et écrivent dans cet espace projet.
              </p>
            </div>
            <div className="rounded-xl border border-white/[0.06] bg-white/[0.025] p-3">
              <p className="text-[11px] uppercase tracking-[0.16em] text-[color:var(--text-muted)]">Stack détectée</p>
              <p className="mt-2 text-sm font-medium text-zinc-100">{project.primaryLanguage ?? "Non renseignée"}</p>
              <p className="mt-1 text-xs text-[color:var(--text-secondary)]">
                Vient du fichier <span className="font-mono text-zinc-300">project_context.json</span>.
              </p>
            </div>
          </div>
        </Panel>

        <Panel title="Dernières missions" subtitle={`Dernière session : ${loading ? "..." : lastSessionLabel}`}>
          {loading ? (
            <p className="text-sm text-[color:var(--text-secondary)]">Chargement des sessions...</p>
          ) : dashboardData.recentSessions.length === 0 ? (
            <p className="text-sm text-[color:var(--text-secondary)]">Aucune mission lancée pour le moment.</p>
          ) : (
            <ul className="space-y-2">
              {dashboardData.recentSessions.map((session, index) => (
                <li
                  key={`${session.agentId}_${index}`}
                  className="flex items-center justify-between gap-3 rounded-lg border border-white/[0.06] bg-white/[0.025] px-3 py-2"
                >
                  <div className="min-w-0 space-y-0.5">
                    <p className="truncate text-sm font-medium text-zinc-100">
                      <span className="text-[color:var(--text-muted)]">Agent :</span> {session.agentName}
                    </p>
                    <p className="truncate font-mono text-[11px] text-[color:var(--text-muted)]">
                      ID agent : <span className="text-zinc-300">{session.agentId}</span>
                    </p>
                  </div>
                  <StatusPill tone={session.status === "success" ? "success" : "error"}>
                    {session.status === "success" ? "Réussie" : "Erreur"}
                  </StatusPill>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>
    </section>
  );
}
