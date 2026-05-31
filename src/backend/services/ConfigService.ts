import fs from "node:fs";
import path from "node:path";
import { Agent } from "../domain/entities/Agent";
import { FileWatcher } from "../infrastructure/services/FileWatcher";

type ConfigListener = (agents: Agent[]) => void;

export class ConfigService {
  private readonly listeners = new Set<ConfigListener>();
  private agentsCache: Agent[] = [];

  constructor(
    private readonly configPath: string,
    private readonly seedConfigPath: string,
    private readonly fileWatcher: FileWatcher
  ) {}

  initialize(): Agent[] {
    this.ensureConfigFile();
    const agents = this.loadAgentsFromFile();
    this.agentsCache = agents;
    this.startWatching();
    return agents;
  }

  private notify(): void {
    for (const listener of this.listeners) {
      listener([...this.agentsCache]);
    }
  }

  onChange(listener: ConfigListener): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private startWatching(): void {
    this.fileWatcher.watch(this.configPath, () => {
      try {
        this.agentsCache = this.loadAgentsFromFile();
        this.notify();
      } catch (error) {
        console.error("Failed to reload agents.json from watcher", error);
      }
    });
  }

  private loadAgentsFromFile(): Agent[] {
    const raw = fs.readFileSync(this.configPath, "utf-8");
    return JSON.parse(raw) as Agent[];
  }

  private persist(agents: Agent[]): Agent[] {
    fs.mkdirSync(path.dirname(this.configPath), { recursive: true });
    fs.writeFileSync(this.configPath, JSON.stringify(agents, null, 2), "utf-8");
    this.agentsCache = agents;
    this.notify();
    return [...this.agentsCache];
  }

  getAllAgents(): Agent[] {
    return [...this.agentsCache];
  }

  private ensureConfigFile(): void {
    if (fs.existsSync(this.configPath)) {
      return;
    }
    fs.mkdirSync(path.dirname(this.configPath), { recursive: true });
    fs.copyFileSync(this.seedConfigPath, this.configPath);
  }

  createAgent(agent: Agent): Agent[] {
    const exists = this.agentsCache.some((item) => item.id === agent.id);
    if (exists) {
      throw new Error(`Agent ${agent.id} already exists`);
    }
    const next = [...this.agentsCache, agent];
    return this.persist(next);
  }

  updateAgent(agent: Agent): Agent[] {
    const next = this.agentsCache.map((item) => (item.id === agent.id ? agent : item));
    if (!next.some((item) => item.id === agent.id)) {
      throw new Error(`Agent ${agent.id} not found`);
    }
    return this.persist(next);
  }

  deleteAgent(agentId: string): Agent[] {
    const next = this.agentsCache.filter((item) => item.id !== agentId);
    if (next.length === this.agentsCache.length) {
      throw new Error(`Agent ${agentId} not found`);
    }
    return this.persist(next);
  }

  updateAgentStatus(agentId: string, status: Agent["status"], level?: number): Agent {
    let target: Agent | null = null;
    const next = this.agentsCache.map((agent) => {
      if (agent.id !== agentId) {
        return agent;
      }
      target = {
        ...agent,
        status,
        level: typeof level === "number" ? level : agent.level
      };
      return target;
    });

    if (!target) {
      throw new Error(`Agent ${agentId} not found`);
    }

    this.persist(next);
    return target;
  }
}
