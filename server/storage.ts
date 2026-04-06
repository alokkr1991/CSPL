import { eq, ilike, gte, and, or } from "drizzle-orm";
import { db } from "./db";
import { agents, scores, type InsertAgent, type Agent, type InsertScore, type Score } from "@shared/schema";

function normalizeStr(s: string): string {
  return s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
}

export interface IStorage {
  getAgents(): Promise<Agent[]>;
  getAgent(id: number): Promise<Agent | undefined>;
  getAgentByName(name: string): Promise<Agent | undefined>;
  createAgent(agent: InsertAgent): Promise<Agent>;
  updateAgent(id: number, data: Partial<InsertAgent>): Promise<Agent | undefined>;
  deleteAgent(id: number): Promise<void>;
  getScoresByAgent(agentId: number): Promise<Score[]>;
  getAllScores(): Promise<Score[]>;
  addScore(score: InsertScore): Promise<Score>;
  addScores(scoresList: InsertScore[]): Promise<Score[]>;
  deleteScoresByAgent(agentId: number): Promise<void>;
  deleteScore(id: number): Promise<void>;
  getScoreByCaseNumber(caseNumber: string): Promise<Score | undefined>;
  getRecentCsats(sinceMs: number): Promise<{ score: Score; agent: Agent }[]>;
}

export class DatabaseStorage implements IStorage {
  async getAgents(): Promise<Agent[]> {
    return db.select().from(agents);
  }

  async getAgent(id: number): Promise<Agent | undefined> {
    const [agent] = await db.select().from(agents).where(eq(agents.id, id));
    return agent;
  }

  async getAgentByName(name: string): Promise<Agent | undefined> {
    const [exact] = await db.select().from(agents).where(eq(agents.name, name));
    if (exact) return exact;
    
    const allAgents = await db.select().from(agents);
    const normalized = normalizeStr(name);
    return allAgents.find(a => normalizeStr(a.name) === normalized);
  }

  async createAgent(agent: InsertAgent): Promise<Agent> {
    const [created] = await db.insert(agents).values(agent).returning();
    return created;
  }

  async updateAgent(id: number, data: Partial<InsertAgent>): Promise<Agent | undefined> {
    const [updated] = await db.update(agents).set(data).where(eq(agents.id, id)).returning();
    return updated;
  }

  async deleteAgent(id: number): Promise<void> {
    await db.delete(agents).where(eq(agents.id, id));
  }

  async getScoresByAgent(agentId: number): Promise<Score[]> {
    return db.select().from(scores).where(eq(scores.agentId, agentId));
  }

  async getAllScores(): Promise<Score[]> {
    return db.select().from(scores);
  }

  async addScore(score: InsertScore): Promise<Score> {
    const [created] = await db.insert(scores).values(score).returning();
    return created;
  }

  async addScores(scoresList: InsertScore[]): Promise<Score[]> {
    if (scoresList.length === 0) return [];
    const created = await db.insert(scores).values(scoresList).returning();
    return created;
  }

  async deleteScoresByAgent(agentId: number): Promise<void> {
    await db.delete(scores).where(eq(scores.agentId, agentId));
  }

  async deleteScore(id: number): Promise<void> {
    await db.delete(scores).where(eq(scores.id, id));
  }

  async getScoreByCaseNumber(caseNumber: string): Promise<Score | undefined> {
    const [score] = await db.select().from(scores).where(eq(scores.caseNumber, caseNumber));
    return score;
  }

  async getRecentCsats(sinceMs: number): Promise<{ score: Score; agent: Agent }[]> {
    const since = new Date(Date.now() - sinceMs);
    const recentScores = await db.select().from(scores).where(
      and(
        gte(scores.createdAt, since),
        or(
          eq(scores.type, "survey"),
          eq(scores.type, "email")
        )
      )
    );

    const csatScores = recentScores.filter(s =>
      (s.value !== null && s.value !== undefined && s.value >= 9) ||
      (s.type === "email" && s.value === null)
    );

    const allAgents = await db.select().from(agents);
    const agentMap = new Map(allAgents.map(a => [a.id, a]));

    return csatScores
      .sort((a, b) => {
        const dateA = new Date(a.date).getTime();
        const dateB = new Date(b.date).getTime();
        return dateA !== dateB ? dateA - dateB : a.id - b.id;
      })
      .map(s => {
        const agent = agentMap.get(s.agentId);
        if (!agent) return null;
        return { score: s, agent };
      })
      .filter((x): x is { score: Score; agent: Agent } => x !== null);
  }
}

export const storage = new DatabaseStorage();
