import path from "node:path";
import Database from "better-sqlite3";
import { AgentSession } from "../../domain/entities/AgentSession";

interface CountRow {
  count: number;
}

interface SessionStatsRow {
  total_sessions: number | null;
  success_sessions: number | null;
  error_sessions: number | null;
}

interface LastSessionRow {
  created_at: string | null;
}

interface LatestSessionRow {
  agent_id: string;
  status: "success" | "error";
  duration_ms: number;
  created_at: string | null;
  project_id: string;
}

interface AgentMetricsRow {
  total_sessions: number | null;
  success_sessions: number | null;
  average_duration_ms: number | null;
}

export class DatabaseService {
  private readonly db: Database.Database;

  constructor(userDataDir: string) {
    this.db = new Database(path.join(userDataDir, "cohorte.db"));
    this.db.pragma("journal_mode = WAL");
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS agent_sessions(
        id TEXT PRIMARY KEY,
        agent_id TEXT NOT NULL,
        project_id TEXT NOT NULL,
        status TEXT NOT NULL,
        pr_url TEXT,
        duration_ms INTEGER NOT NULL,
        created_at TEXT
      );
    `);
    this.ensureCreatedAtColumn();
  }

  private ensureCreatedAtColumn(): void {
    const columns = this.db.prepare("PRAGMA table_info(agent_sessions)").all() as { name: string }[];
    if (!columns.some((column) => column.name === "created_at")) {
      this.db.exec("ALTER TABLE agent_sessions ADD COLUMN created_at TEXT;");
      this.db.exec("UPDATE agent_sessions SET created_at = datetime('now') WHERE created_at IS NULL;");
    }
  }

  createAgentSession(session: AgentSession): void {
    this.db
      .prepare(
        `
          INSERT INTO agent_sessions(id, agent_id, project_id, status, pr_url, duration_ms, created_at)
          VALUES(@id, @agent_id, @project_id, @status, @pr_url, @duration_ms, @created_at)
        `
      )
      .run({
        id: session.id,
        agent_id: session.agentId,
        project_id: session.projectId,
        status: session.status,
        pr_url: session.prUrl,
        duration_ms: session.durationMs,
        created_at: new Date().toISOString()
      });
  }

  getSessionStats(): { total: number; success: number; error: number } {
    const row = this.db
      .prepare(
        `
          SELECT
            COUNT(*) AS total_sessions,
            SUM(CASE WHEN status = 'success' THEN 1 ELSE 0 END) AS success_sessions,
            SUM(CASE WHEN status = 'error' THEN 1 ELSE 0 END) AS error_sessions
          FROM agent_sessions
        `
      )
      .get() as SessionStatsRow;

    return {
      total: row.total_sessions ?? 0,
      success: row.success_sessions ?? 0,
      error: row.error_sessions ?? 0
    };
  }

  getLastSessionMinutesAgo(): number | null {
    const row = this.db
      .prepare("SELECT created_at FROM agent_sessions WHERE created_at IS NOT NULL ORDER BY rowid DESC LIMIT 1")
      .get() as LastSessionRow | undefined;

    if (!row?.created_at) return null;
    const timestamp = new Date(row.created_at).getTime();
    return Number.isNaN(timestamp) ? null : Math.max(0, Math.floor((Date.now() - timestamp) / 60_000));
  }

  getRecentAgentSessions(limit = 5): Array<{ agentId: string; agentName: string; status: "success" | "error"; durationMs: number }> {
    const rows = this.db
      .prepare("SELECT agent_id, status, duration_ms FROM agent_sessions ORDER BY rowid DESC LIMIT ?")
      .all(limit) as { agent_id: string; status: "success" | "error"; duration_ms: number }[];

    return rows.map((row) => ({
      agentId: row.agent_id,
      agentName: row.agent_id,
      status: row.status,
      durationMs: row.duration_ms
    }));
  }

  getLatestSessionsByAgent(): Record<string, { status: "success" | "error"; durationMs: number; createdAt: string | null; projectId: string }> {
    const rows = this.db
      .prepare(
        `
          SELECT s.agent_id, s.status, s.duration_ms, s.created_at, s.project_id
          FROM agent_sessions s
          INNER JOIN (
            SELECT agent_id, MAX(rowid) AS max_rowid
            FROM agent_sessions
            GROUP BY agent_id
          ) latest ON latest.agent_id = s.agent_id AND latest.max_rowid = s.rowid
        `
      )
      .all() as LatestSessionRow[];

    return Object.fromEntries(
      rows.map((row) => [
        row.agent_id,
        {
          status: row.status,
          durationMs: row.duration_ms,
          createdAt: row.created_at,
          projectId: row.project_id
        }
      ])
    );
  }

  getGlobalSuccessRate(): number {
    const stats = this.getSessionStats();
    return stats.total === 0 ? 0 : Number(((stats.success / stats.total) * 100).toFixed(1));
  }

  getRunningSessionCount(): number {
    const row = this.db.prepare("SELECT COUNT(*) AS count FROM agent_sessions WHERE status = 'running'").get() as CountRow;
    return row.count;
  }

  getAgentMetrics(agentId: string): { totalSessions: number; successRate: number; averageDurationMs: number } {
    const row = this.db
      .prepare(
        `
          SELECT
            COUNT(*) AS total_sessions,
            SUM(CASE WHEN status = 'success' THEN 1 ELSE 0 END) AS success_sessions,
            AVG(duration_ms) AS average_duration_ms
          FROM agent_sessions
          WHERE agent_id = ?
        `
      )
      .get(agentId) as AgentMetricsRow;

    const totalSessions = row.total_sessions ?? 0;
    const successSessions = row.success_sessions ?? 0;
    return {
      totalSessions,
      successRate: totalSessions === 0 ? 0 : Number(((successSessions / totalSessions) * 100).toFixed(1)),
      averageDurationMs: Number((row.average_duration_ms ?? 0).toFixed(0))
    };
  }

  close(): void {
    this.db.close();
  }
}
