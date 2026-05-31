export type AgentStatus = "idle" | "running" | "success" | "error";

export interface Agent {
  id: string;
  name: string;
  role: string;
  status: AgentStatus;
  level: number;
  description?: string;
  systemPrompt?: string;
  managerId: string | null;
  targetRepo: string;
  config: {
    avatar: string;
    color: string;
  };
}
