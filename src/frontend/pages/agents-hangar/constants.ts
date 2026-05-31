export const ALL_KNOWN_FOLDERS = [
  "Context", "Knowledge", "Tasks", "Reports",
  "Bugs", "Incidents", "Decisions", "Logs", "Deliverables", "Agent Outputs"
];

export const DEFAULT_CONTEXT_MAP = {
  read:   ["Context", "Knowledge", "Decisions"],
  write:  ["Reports", "Deliverables"],
  create: ["Incidents"]
};

export interface AgentContextMap {
  read:   string[];
  write:  string[];
  create: string[];
}

export interface AgentMission {
  agentId:      string;
  sourceType:   "prompt" | "file";
  sourceFile?:  string;   // relative path, e.g. "Tasks/backlog.md"
  prompt?:      string;
  outputFolder: string;   // e.g. "Reports"
  startedAt:    string;
  completedAt?: string;
  status:       "running" | "success" | "error" | "blocked";
  outputFile?:  string;   // e.g. "Reports/report_2026-05-31_backend.md"
  incidentFile?: string;  // e.g. "Incidents/INC-021.md"
  error?:        string;
}

const CTX_KEY    = (agentId: string) => `agent_ctx_${agentId}`;
const MISSION_KEY = (agentId: string) => `agent_mission_${agentId}`;

export function getAgentContextMap(agentId: string): AgentContextMap {
  try {
    const raw = localStorage.getItem(CTX_KEY(agentId));
    return raw ? (JSON.parse(raw) as AgentContextMap) : structuredClone(DEFAULT_CONTEXT_MAP);
  } catch {
    return structuredClone(DEFAULT_CONTEXT_MAP);
  }
}

export function setAgentContextMap(agentId: string, map: AgentContextMap): void {
  localStorage.setItem(CTX_KEY(agentId), JSON.stringify(map));
}

export function getAgentMission(agentId: string): AgentMission | null {
  try {
    const raw = localStorage.getItem(MISSION_KEY(agentId));
    return raw ? (JSON.parse(raw) as AgentMission) : null;
  } catch {
    return null;
  }
}

export function setAgentMission(agentId: string, mission: AgentMission): void {
  localStorage.setItem(MISSION_KEY(agentId), JSON.stringify(mission));
}

export function generateReportContent(agentName: string, mission: AgentMission): string {
  const now = new Date().toISOString();
  const source =
    mission.sourceType === "file" && mission.sourceFile
      ? `Fichier projet : \`${mission.sourceFile}\``
      : `Prompt manuel : "${mission.prompt ?? "(vide)"}"`;

  return [
    `# Rapport de Mission`,
    ``,
    `**Agent :** ${agentName}`,
    `**Date :** ${now.slice(0, 10)}`,
    `**Source :** ${source}`,
    `**Output :** ${mission.outputFolder}/`,
    ``,
    `---`,
    ``,
    `## Résumé`,
    ``,
    `Mission exécutée avec succès en mode simulation.`,
    ``,
    `## Actions effectuées`,
    ``,
    `- Lecture du contexte projet (${mission.sourceFile ?? "prompt"})`,
    `- Analyse et traitement`,
    `- Production du rapport dans \`${mission.outputFolder}/\``,
    ``,
    `## Statut`,
    ``,
    `✅ Terminé`,
    ``
  ].join("\n");
}

export function generateIncidentContent(agentName: string, error: string, incidentId: string): string {
  const now = new Date().toISOString();
  return [
    `# ${incidentId}`,
    ``,
    `**Agent :** ${agentName}`,
    `**Date :** ${now.slice(0, 10)}`,
    `**Status :** Open`,
    ``,
    `---`,
    ``,
    `## Erreur`,
    ``,
    `\`\`\``,
    error,
    `\`\`\``,
    ``,
    `## Cause`,
    ``,
    `[À compléter]`,
    ``,
    `## Tentatives`,
    ``,
    `1`,
    ``,
    `## Actions recommandées`,
    ``,
    `- [ ] Vérifier les logs dans \`Logs/\``,
    `- [ ] Analyser le contexte source`,
    `- [ ] Relancer après correction`,
    ``
  ].join("\n");
}

export function nextIncidentId(): string {
  const key = "pds_incident_counter";
  const current = parseInt(localStorage.getItem(key) ?? "0", 10);
  const next = current + 1;
  localStorage.setItem(key, String(next));
  const now = new Date();
  const time = now.toTimeString().slice(0, 8).replace(/:/g, "-");
  return `INC-${String(next).padStart(3, "0")}_${now.toISOString().slice(0, 10)}_${time}`;
}
