import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { insertAgentSchema, insertScoreSchema } from "@shared/schema";
import { z } from "zod";
import multer from "multer";
import path from "path";
import fs from "fs";

let celebrationTrigger: { timestamp: number; type: "manual" | "auto" } | null = null;

const VIEWER_ACCOUNTS = [
  { email: "sreeram.vishwanathan@bridgestone.com", password: "Azuga@123", role: "viewer" },
];

const uploadsDir = path.join(process.cwd(), "uploads");
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

const photoStorage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadsDir),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname) || '.jpg';
    cb(null, `agent-${Date.now()}${ext}`);
  },
});

const upload = multer({
  storage: photoStorage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const allowed = /\.(jpg|jpeg|png|gif|webp)$/i;
    if (allowed.test(path.extname(file.originalname))) {
      cb(null, true);
    } else {
      cb(new Error("Only image files are allowed"));
    }
  },
});

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {

  app.use("/uploads", (await import("express")).default.static(uploadsDir));

  app.post("/api/agents/:id/photo", upload.single("photo"), async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const file = req.file;
      if (!file) return res.status(400).json({ message: "No photo uploaded" });

      const fileData = fs.readFileSync(file.path);
      const base64 = fileData.toString("base64");
      const mimeType = file.mimetype || "image/jpeg";
      const dataUrl = `data:${mimeType};base64,${base64}`;

      fs.unlinkSync(file.path);

      const agent = await storage.updateAgent(id, { photo: dataUrl });
      if (!agent) return res.status(404).json({ message: "Agent not found" });

      const photosBackupDir = path.join(process.cwd(), "photo-backups");
      if (!fs.existsSync(photosBackupDir)) {
        fs.mkdirSync(photosBackupDir, { recursive: true });
      }
      fs.writeFileSync(path.join(photosBackupDir, `${agent.name}.txt`), dataUrl);
      
      res.json(agent);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  const seedAgentsIfEmpty = async () => {
    const existing = await storage.getAgents();
    if (existing.length > 0) {
      await restorePhotosFromBackup(existing);
      return;
    }
    
    const seedData = [
      { name: "Santiago Urbizu", team: "SMB" },
      { name: "Anthony Perez", team: "SMB" },
      { name: "James Rick", team: "SMB" },
      { name: "Arturo Rodríguez", team: "SMB" },
      { name: "Alan Lopez", team: "SMB" },
      { name: "Ned Bryer", team: "SMB" },
      { name: "Gabriel Silva", team: "SMB" },
      { name: "Becky Martínez", team: "SMB" },
      { name: "Sid García", team: "SMB" },
      { name: "Glen Perez", team: "SMB" },
      { name: "Richard Roy", team: "ETS" },
      { name: "Aaron Witrago", team: "ETS" },
      { name: "Andrew Peter", team: "ETS" },
      { name: "Abel Reyes", team: "ETS" },
      { name: "Ivan Garcia", team: "ETS" },
      { name: "Ashton Dominguez", team: "PHLY" },
      { name: "Sherlyn Barros", team: "PHLY" },
      { name: "Skylar Sanchez", team: "PHLY" },
      { name: "Uno Rosario", team: "PHLY" },
      { name: "Jack Noronha", team: "Training" },
      { name: "Aaron Rey", team: "Training" },
    ];

    for (const agent of seedData) {
      await storage.createAgent({
        name: agent.name,
        team: agent.team,
        photo: null,
      });
    }
    console.log("Seeded 21 agents into database");

    const seeded = await storage.getAgents();
    await restorePhotosFromBackup(seeded);
  };

  const restorePhotosFromBackup = async (agents: any[]) => {
    const photosBackupDir = path.join(process.cwd(), "photo-backups");
    if (!fs.existsSync(photosBackupDir)) return;

    let restored = 0;
    for (const agent of agents) {
      if (agent.photo && agent.photo.startsWith("data:")) continue;

      const backupFile = path.join(photosBackupDir, `${agent.name}.txt`);
      if (fs.existsSync(backupFile)) {
        const photoData = fs.readFileSync(backupFile, "utf-8");
        await storage.updateAgent(agent.id, { photo: photoData });
        restored++;
      }
    }
    if (restored > 0) {
      console.log(`Restored ${restored} agent photos from backup`);
    }
  };

  await seedAgentsIfEmpty();

  app.post("/api/auth/login", async (req, res) => {
    try {
      const { email, password } = z.object({
        email: z.string().email(),
        password: z.string(),
      }).parse(req.body);

      const account = VIEWER_ACCOUNTS.find(
        a => a.email.toLowerCase() === email.toLowerCase() && a.password === password
      );

      if (!account) {
        return res.status(401).json({ message: "Invalid email or password" });
      }

      res.json({ email: account.email, role: account.role });
    } catch (error: any) {
      res.status(400).json({ message: error.message });
    }
  });

  app.get("/api/agents", async (_req, res) => {
    try {
      const agentsList = await storage.getAgents();
      const allScores = await storage.getAllScores();
      
      const agentsWithScores = agentsList.map(agent => ({
        ...agent,
        scores: allScores.filter(s => s.agentId === agent.id)
      }));
      
      res.json(agentsWithScores);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  app.post("/api/agents", async (req, res) => {
    try {
      const data = insertAgentSchema.parse(req.body);
      const agent = await storage.createAgent(data);
      res.status(201).json(agent);
    } catch (error: any) {
      res.status(400).json({ message: error.message });
    }
  });

  app.patch("/api/agents/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const data = insertAgentSchema.partial().parse(req.body);
      const agent = await storage.updateAgent(id, data);
      if (!agent) return res.status(404).json({ message: "Agent not found" });
      res.json(agent);
    } catch (error: any) {
      res.status(400).json({ message: error.message });
    }
  });

  app.delete("/api/agents/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      await storage.deleteAgent(id);
      res.status(204).send();
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  app.post("/api/scores", async (req, res) => {
    try {
      const data = insertScoreSchema.parse({
        ...req.body,
        date: req.body.date ? new Date(req.body.date) : new Date(),
      });
      const score = await storage.addScore(data);
      celebrationTrigger = { timestamp: Date.now(), type: "auto" };
      res.status(201).json(score);
    } catch (error: any) {
      res.status(400).json({ message: error.message });
    }
  });

  app.delete("/api/scores/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      await storage.deleteScore(id);
      res.status(204).send();
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  app.post("/api/scores/bulk", async (req, res) => {
    try {
      const scoresData = z.array(z.object({
        agentId: z.number(),
        type: z.string(),
        value: z.number().optional().nullable(),
        count: z.number().optional().default(1),
        date: z.string().optional(),
        comment: z.string().optional(),
      })).parse(req.body);

      const mapped = scoresData.map(s => ({
        agentId: s.agentId,
        type: s.type,
        value: s.value ?? undefined,
        count: s.count,
        date: s.date ? new Date(s.date) : new Date(),
        comment: s.comment ?? undefined,
      }));

      const created = await storage.addScores(mapped);
      if (created.length > 0) {
        celebrationTrigger = { timestamp: Date.now(), type: "auto" };
      }
      res.status(201).json(created);
    } catch (error: any) {
      res.status(400).json({ message: error.message });
    }
  });

  app.post("/api/upload", async (req, res) => {
    try {
      const rows = z.array(z.object({
        name: z.string(),
        team: z.string().optional().default("Unassigned"),
        type: z.string(),
        value: z.number().nullable().optional(),
        count: z.number().optional().default(1),
        date: z.string().optional(),
        caseNumber: z.string().optional(),
        comment: z.string().optional(),
      })).parse(req.body);

      let processedCount = 0;
      let skippedCount = 0;

      for (const row of rows) {
        if (row.caseNumber) {
          const existing = await storage.getScoreByCaseNumber(row.caseNumber);
          if (existing) {
            skippedCount++;
            continue;
          }
        }

        let agent = await storage.getAgentByName(row.name);
        
        if (!agent) {
          agent = await storage.createAgent({
            name: row.name,
            team: row.team,
            photo: null,
          });
        }

        await storage.addScore({
          agentId: agent.id,
          type: row.type,
          value: row.value ?? undefined,
          count: row.count,
          date: row.date ? new Date(row.date) : new Date(),
          caseNumber: row.caseNumber ?? undefined,
          comment: row.comment ?? undefined,
        });

        processedCount++;
      }

      if (processedCount > 0) {
        celebrationTrigger = { timestamp: Date.now(), type: "auto" };
      }

      res.json({ 
        message: `Processed ${processedCount} records` + (skippedCount > 0 ? `, skipped ${skippedCount} duplicates` : '')
      });
    } catch (error: any) {
      res.status(400).json({ message: error.message });
    }
  });

  app.post("/api/celebrate", async (_req, res) => {
    celebrationTrigger = { timestamp: Date.now(), type: "manual" };
    res.json({ ok: true });
  });

  app.post("/api/celebrate-last", async (_req, res) => {
    celebrationTrigger = { timestamp: Date.now(), type: "last-score" };
    res.json({ ok: true });
  });

  app.get("/api/celebration-trigger", async (req, res) => {
    const since = parseInt(req.query.since as string) || 10000;
    if (celebrationTrigger && Date.now() - celebrationTrigger.timestamp < since) {
      res.json({ triggered: true, timestamp: celebrationTrigger.timestamp, type: celebrationTrigger.type });
    } else {
      res.json({ triggered: false });
    }
  });

  app.get("/api/recent-csats", async (req, res) => {
    try {
      const sinceMs = parseInt(req.query.since as string) || 60000;
      const results = await storage.getRecentCsats(sinceMs);
      const mapped = results.map(r => ({
        id: r.score.id,
        agentId: r.agent.id,
        agentName: r.agent.name,
        agentPhoto: r.agent.photo,
        agentTeam: r.agent.team,
        type: r.score.type,
        value: r.score.value,
        comment: r.score.comment,
        date: r.score.date,
      }));
      res.json(mapped);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  app.get("/api/ipl-leaderboard", async (_req, res) => {
    try {
      const agentsList = await storage.getAgents();
      const allScores = await storage.getAllScores();
      
      const leaderboard = agentsList.map(agent => {
        const agentScores = allScores.filter(s => s.agentId === agent.id);
        let iplRuns = 0, iplWickets = 0, iplEarnings = 0;
        
        agentScores.forEach(s => {
          const count = s.count || 1;
          if (s.type === 'escalation') {
            iplWickets += count;
          } else if (s.type === 'email' && s.value === null) {
            iplRuns += 10 * count;
            iplEarnings += 100 * count;
          } else if (s.value !== null && s.value !== undefined) {
            if (s.value >= 9) {
              iplRuns += s.value * count;
              iplEarnings += 100 * count;
            } else if (s.value <= 6) {
              iplRuns -= 10 * count;
              iplWickets += count;
              iplEarnings -= 100 * count;
            }
          }
        });

        return {
          id: agent.id,
          name: agent.name,
          photo: agent.photo,
          team: agent.team,
          iplRuns,
          iplWickets,
          iplEarnings,
        };
      });

      leaderboard.sort((a, b) => b.iplRuns - a.iplRuns);
      res.json(leaderboard);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  app.get("/api/leaderboard", async (_req, res) => {
    try {
      const agentsList = await storage.getAgents();
      const allScores = await storage.getAllScores();
      
      const leaderboard = agentsList.map(agent => {
        const agentScores = allScores.filter(s => s.agentId === agent.id);
        let csatSurvey = 0, csatEmail = 0, dsat = 0;
        
        agentScores.forEach(s => {
          if (s.type === 'escalation') dsat += s.count || 1;
          else if (s.type === 'email' && s.value === null) csatEmail += s.count || 1;
          else if (s.value !== null && s.value !== undefined) {
            if (s.value >= 9) {
              if (s.type === 'email') csatEmail++;
              else csatSurvey++;
            } else if (s.value < 7) {
              dsat++;
            }
          }
        });

        const totalCsat = csatSurvey + csatEmail;
        const effectiveCsat = Math.max(0, totalCsat - dsat);
        const earnings = effectiveCsat * 100;

        return {
          id: agent.id,
          name: agent.name,
          photo: agent.photo,
          team: agent.team,
          csatSurvey,
          csatEmail,
          dsat,
          effectiveCsat,
          earnings,
        };
      });

      leaderboard.sort((a, b) => b.earnings - a.earnings);
      res.json(leaderboard);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  return httpServer;
}
