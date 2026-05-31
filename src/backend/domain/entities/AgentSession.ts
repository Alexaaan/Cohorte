export interface AgentSession {
  id: string;
  agentId: string;
  projectId: string;
  status: "success" | "error";
  prUrl: string | null;
  durationMs: number;
}
