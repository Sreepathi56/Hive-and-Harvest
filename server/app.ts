import { randomUUID } from "node:crypto";
import { scryptSync, timingSafeEqual } from "node:crypto";
import express, {
  type ErrorRequestHandler,
} from "express";
import { ZodError, z } from "zod";
import type { Db } from "mongodb";
import { calculateDensity } from "./domain/agronomy.js";
import { calculateGeoJsonAreaHectares } from "./domain/geo.js";
import {
  getOrchard,
  getOperationsDashboard,
  getOperationsHive,
  getPeiReadings,
  listContracts,
  listOrchards,
  listSprayEvents,
} from "./repositories.js";
import type {
  CropType,
  DashboardPayload,
  SlaGrade,
  ToxicityClass,
} from "./types.js";

class HttpError extends Error {
  constructor(
    readonly statusCode: number,
    message: string,
  ) {
    super(message);
  }
}

const cropTypes = ["APPLE", "ALMOND", "MUSTARD"] as const;
const slaGrades = ["GRADE_A", "GRADE_B"] as const;
const toxicityClasses = ["HIGH", "MODERATE", "LOW", "UNKNOWN"] as const;
const hiveStatuses = ["IN_APIARY", "IN_TRANSIT", "DEPLOYED", "QUARANTINE", "MAINTENANCE"] as const;

function isCalendarDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00.000Z`);
  return parsed.toISOString().slice(0, 10) === value;
}

const contractRequestSchema = z.object({
  orchardName: z.string().trim().min(2).max(120),
  cropType: z.enum(cropTypes),
  location: z.string().trim().min(2).max(120),
  areaHectares: z.number().positive().max(100_000),
  cultivarRatioLow: z.boolean().default(false),
  competingFlora: z.boolean().default(false),
  bloomStartDate: z.string().refine(isCalendarDate, "Use a valid YYYY-MM-DD date."),
  bloomEndDate: z.string().refine(isCalendarDate, "Use a valid YYYY-MM-DD date."),
  slaGrade: z.enum(slaGrades).default("GRADE_A"),
  requestedHives: z.number().int().positive().max(100_000).optional(),
  boundaryGeoJson: z.unknown().optional(),
});

const sprayRequestSchema = z.object({
  chemicalName: z.string().trim().min(2).max(120),
  activeIngredient: z.string().trim().min(2).max(120),
  toxicityClass: z.enum(toxicityClasses).default("UNKNOWN"),
  scheduledStart: z.string().datetime({ offset: true }),
  scheduledEnd: z.string().datetime({ offset: true }),
});

const hiveUpdateSchema = z.object({
  status: z.enum(hiveStatuses),
  orchardId: z.string().min(1).nullable().optional(),
});

function dateOffset(days: number): string {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return date.toISOString().slice(0, 10);
}

function makeErrorHandler(): ErrorRequestHandler {
  return (error: unknown, _request, response, _next) => {
    if (error instanceof ZodError) {
      response.status(400).json({
        error: "Validation failed.",
        details: error.issues.map((issue) => ({
          field: issue.path.join("."),
          message: issue.message,
        })),
      });
      return;
    }

    if (error instanceof HttpError) {
      response.status(error.statusCode).json({ error: error.message });
      return;
    }

    if (error instanceof TypeError || error instanceof RangeError) {
      response.status(400).json({ error: error.message });
      return;
    }

    console.error("Unhandled API error:", error);
    response.status(500).json({ error: "An unexpected server error occurred." });
  };
}

export function createApp(db: Db) {
  const app = express();
  app.disable("x-powered-by");
  app.use(express.json({ limit: "256kb" }));
  const sessions = new Map<string, { name: string; email: string; role: string; expiresAt: number }>();
  const demoEmail = process.env.DEMO_EMAIL ?? "jordan@hiveandharvest.demo";
  const demoPassword = process.env.DEMO_PASSWORD ?? "demo123";

  function hashPassword(password: string): string {
    return scryptSync(password, "hive-and-harvest-auth", 64).toString("hex");
  }

  function verifyPassword(password: string, storedHash: string): boolean {
    try {
      const supplied = scryptSync(password, "hive-and-harvest-auth", 64);
      const stored = Buffer.from(storedHash, "hex");
      return stored.length === supplied.length && timingSafeEqual(stored, supplied);
    } catch {
      return false;
    }
  }

  function currentSession(request: express.Request) {
    const header = request.header("authorization");
    if (!header?.startsWith("Bearer ")) return null;
    const token = header.slice(7);
    const session = sessions.get(token);
    if (!session || session.expiresAt < Date.now()) {
      if (session) sessions.delete(token);
      return null;
    }
    return session;
  }

  function requireAuth(request: express.Request, _response: express.Response, next: express.NextFunction) {
    if (!currentSession(request)) {
      _response.status(401).json({ error: "Please sign in to continue." });
      return;
    }
    next();
  }

  app.post("/api/v1/auth/signup", async (request, response, next) => {
    try {
      const body = request.body as { name?: unknown; email?: unknown; password?: unknown };
      const name = typeof body.name === "string" ? body.name.trim() : "";
      const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
      const password = typeof body.password === "string" ? body.password : "";
      if (name.length < 2 || name.length > 80) throw new HttpError(400, "Enter your full name.");
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new HttpError(400, "Enter a valid email address.");
      if (password.length < 8 || !/\d/.test(password)) {
        throw new HttpError(400, "Use at least 8 characters and include at least one number.");
      }
      if (email === demoEmail.toLowerCase()) throw new HttpError(409, "This email is already registered.");
      const users = db.collection("users");
      if (await users.findOne({ email })) throw new HttpError(409, "This email is already registered.");
      await users.insertOne({
        name,
        email,
        passwordHash: hashPassword(password),
        role: "Grower",
        createdAt: new Date().toISOString(),
      });
      const user = { name, email, role: "Grower" };
      const token = randomUUID();
      sessions.set(token, { ...user, expiresAt: Date.now() + 24 * 60 * 60 * 1000 });
      response.status(201).json({ token, user });
    } catch (error) {
      next(error);
    }
  });

  app.post("/api/v1/auth/login", async (request, response, next) => {
    try {
      const body = request.body as { email?: unknown; password?: unknown };
      const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
      const password = typeof body.password === "string" ? body.password : "";
      let user: { name: string; email: string; role: string };
      if (email === demoEmail.toLowerCase() && password === demoPassword) {
        user = { name: "Jordan Miller", email: demoEmail, role: "Grower manager" };
      } else {
        const account = await db.collection("users").findOne({ email });
        if (!account || typeof account.passwordHash !== "string" || !verifyPassword(password, account.passwordHash)) {
          throw new HttpError(401, "Invalid email or password.");
        }
        user = {
          name: String(account.name),
          email,
          role: typeof account.role === "string" ? account.role : "Grower",
        };
      }
      const token = randomUUID();
      sessions.set(token, { ...user, expiresAt: Date.now() + 24 * 60 * 60 * 1000 });
      response.json({ token, user });
    } catch (error) {
      next(error);
    }
  });

  app.get("/api/v1/auth/session", (request, response) => {
    const session = currentSession(request);
    if (!session) throw new HttpError(401, "Please sign in to continue.");
    response.json({ user: { name: session.name, email: session.email, role: session.role } });
  });

  app.post("/api/v1/auth/logout", (request, response) => {
    const session = currentSession(request);
    if (session) {
      const header = request.header("authorization");
      if (header?.startsWith("Bearer ")) sessions.delete(header.slice(7));
    }
    response.json({ loggedOut: true });
  });

  app.use("/api/v1/dashboard", requireAuth);
  app.use("/api/v1/operations", requireAuth);
  app.use("/api/v1/orchards", requireAuth);
  app.use("/api/v1/contracts", requireAuth);
  app.use("/api/v1/sprays", requireAuth);

  app.get("/api/v1/health", (_request, response) => {
    response.json({ status: "ok", mode: "mongo" });
  });

  app.get("/api/v1/operations", async (_request, response, next) => {
    try {
      response.json(await getOperationsDashboard(db));
    } catch (error) {
      next(error);
    }
  });

  app.patch("/api/v1/operations/hives/:id", async (request, response, next) => {
    try {
    const input = hiveUpdateSchema.parse(request.body);
    const hive = await getOperationsHive(db, request.params.id);
    if (!hive) throw new HttpError(404, "Hive not found.");

    const requestedOrchardId = input.orchardId === undefined
      ? hive.orchardId
      : input.orchardId;
    if (input.status === "DEPLOYED" && !requestedOrchardId) {
      throw new HttpError(400, "Choose an orchard before deploying this hive.");
    }

    const orchard = requestedOrchardId ? await getOrchard(db, requestedOrchardId) : null;
    if (requestedOrchardId && !orchard) {
      throw new HttpError(404, "Orchard not found.");
    }
    if (input.status !== "DEPLOYED" && input.orchardId) {
      throw new HttpError(400, "Only deployed hives can be assigned to an orchard.");
    }

    const orchardId = input.status === "DEPLOYED" ? requestedOrchardId : null;
    const location = orchardId && orchard ? orchard.location : hive.location;
    await db.collection("hives").updateOne(
      { id: hive.id },
      { $set: { status: input.status, orchardId, location, lastSeenAt: new Date().toISOString() } },
    );

    response.json({ hive: await getOperationsHive(db, hive.id) });
    } catch (error) {
      next(error);
    }
  });

  app.patch("/api/v1/operations/alerts/:id/acknowledge", async (request, response, next) => {
    try {
    const alert = await db.collection("securityAlerts").findOne({ id: request.params.id });
    if (!alert) throw new HttpError(404, "Security alert not found.");
    if (String(alert.status) !== "OPEN") {
      throw new HttpError(409, "This security alert has already been acknowledged.");
    }
    await db.collection("securityAlerts").updateOne(
      { id: request.params.id },
      { $set: { status: "ACKNOWLEDGED" } },
    );
    response.json({ id: request.params.id, status: "ACKNOWLEDGED" });
    } catch (error) {
      next(error);
    }
  });

  app.get("/api/v1/dashboard", async (_request, response, next) => {
    try {
    const orchards = await listOrchards(db);
    const today = dateOffset(0);
    const sevenDaysAgo = dateOffset(-6);
    const readingsByOrchard = await Promise.all(
      orchards.map((orchard) =>
        getPeiReadings(db, orchard.id, sevenDaysAgo, today),
      ),
    );
    const orchardSummaries = orchards.map((orchard, index) => ({
      ...orchard,
      pei: readingsByOrchard[index].at(-1)?.score ?? null,
    }));
    const totalHives = orchards.reduce(
      (total, orchard) => total + orchard.activeHives,
      0,
    );
    const totalGradeAHives = orchards.reduce(
      (total, orchard) => total + orchard.gradeAHives,
      0,
    );
    const recentReadings = readingsByOrchard.flat();
    const gradeAHiveDays = recentReadings.reduce(
      (total, reading) => total + reading.gradeAHives,
      0,
    );
    const deployedHiveDays = recentReadings.reduce(
      (total, reading) => total + reading.activeHives,
      0,
    );
    const readingsByDate = new Map<string, number[]>();
    for (const reading of recentReadings) {
      const scores = readingsByDate.get(reading.date) ?? [];
      scores.push(reading.score);
      readingsByDate.set(reading.date, scores);
    }
    const peiTrend = [...readingsByDate.entries()]
      .sort(([dateA], [dateB]) => dateA.localeCompare(dateB))
      .map(([date, scores]) => ({
        date,
        score: Math.round(scores.reduce((sum, score) => sum + score, 0) / scores.length),
      }));

    const payload: DashboardPayload = {
      sampleData: true,
      peiTrend,
      summary: {
        activeHives: totalHives,
        gradeAHives: totalGradeAHives,
        slaCompliancePercent:
          deployedHiveDays === 0
            ? 0
            : Math.round((gradeAHiveDays / deployedHiveDays) * 100),
        meanPei:
          orchardSummaries.length === 0
            ? 0
            : Math.round(
                orchardSummaries.reduce(
                  (total, orchard) => total + (orchard.pei ?? 0),
                  0,
                ) / orchardSummaries.length,
              ),
        flightHours7d: Math.round(
          recentReadings.reduce((total, reading) => total + reading.flightHours, 0),
        ),
      },
      orchards: orchardSummaries,
      contracts: await listContracts(db),
      sprays: await listSprayEvents(db),
    };

    response.json(payload);
    } catch (error) {
      next(error);
    }
  });

  app.get("/api/v1/orchards", async (_request, response, next) => {
    try {
      response.json({ orchards: await listOrchards(db) });
    } catch (error) {
      next(error);
    }
  });

  app.get("/api/v1/orchards/:id/pei", async (request, response, next) => {
    try {
    const orchard = await getOrchard(db, request.params.id);
    if (!orchard) throw new HttpError(404, "Orchard not found.");

    const from = queryDate(request.query.from, dateOffset(-13));
    const to = queryDate(request.query.to, dateOffset(0));
    if (from > to) {
      throw new HttpError(400, "The from date must be on or before the to date.");
    }

    const readings = await getPeiReadings(db, orchard.id, from, to);
    const latestScore = readings.at(-1)?.score ?? 0;
    const offsets = [5, -4, 2, -8, 0, 7, 3, -5, 1];
    const coverageGrid = offsets.map((offset, index) => ({
      zone: `Z${index + 1}`,
      row: Math.floor(index / 3),
      column: index % 3,
      score: Math.min(100, Math.max(0, latestScore + offset)),
    }));

    response.json({
      orchard,
      range: { from, to },
      readings,
      coverageGrid,
      sampleData: true,
    });
    } catch (error) {
      next(error);
    }
  });

  app.get("/api/v1/contracts", async (_request, response, next) => {
    try {
      response.json({ contracts: await listContracts(db) });
    } catch (error) {
      next(error);
    }
  });

  app.post("/api/v1/contracts", async (request, response, next) => {
    try {
    const input = contractRequestSchema.parse(request.body);
    if (input.bloomEndDate < input.bloomStartDate) {
      throw new HttpError(400, "Bloom end date must be on or after bloom start date.");
    }
    if (input.slaGrade === "GRADE_B" && input.cropType !== "MUSTARD") {
      throw new HttpError(400, "Grade-B service is only available for mustard contracts.");
    }

    const areaHectares = input.boundaryGeoJson
      ? calculateGeoJsonAreaHectares(input.boundaryGeoJson)
      : input.areaHectares;
    const recommendation = calculateDensity({
      cropType: input.cropType as CropType,
      areaHectares,
      cultivarRatioLow: input.cultivarRatioLow,
      competingFlora: input.competingFlora,
      slaGrade: input.slaGrade as SlaGrade,
    });
    const orchardId = randomUUID();
    const contractId = randomUUID();
    const createdAt = new Date().toISOString();
    const contractedHives = input.requestedHives ?? recommendation.recommendedHives;

    await db.collection("orchards").insertOne({
      id: orchardId,
      name: input.orchardName,
      cropType: input.cropType,
      location: input.location,
      areaHectares,
      cultivarRatioLow: input.cultivarRatioLow,
      competingFlora: input.competingFlora,
      activeHives: 0,
      gradeAHives: 0,
      bloomStartDate: input.bloomStartDate,
      bloomEndDate: input.bloomEndDate,
      boundaryGeoJson: input.boundaryGeoJson ? JSON.stringify(input.boundaryGeoJson) : null,
      createdAt,
    });
    await db.collection("contracts").insertOne({
      id: contractId,
      orchardId,
      areaHectares,
      contractedHives,
      recommendedHives: recommendation.recommendedHives,
      slaGrade: input.slaGrade,
      bloomStartDate: input.bloomStartDate,
      bloomEndDate: input.bloomEndDate,
      quoteCents: 0,
      status: "QUOTE_READY",
      createdAt,
    });

    response.status(201).json({
      contract: {
        id: contractId,
        orchardId,
        orchardName: input.orchardName,
        cropType: input.cropType,
        areaHectares,
        contractedHives,
        recommendedHives: recommendation.recommendedHives,
        slaGrade: input.slaGrade,
        bloomStartDate: input.bloomStartDate,
        bloomEndDate: input.bloomEndDate,
        status: "QUOTE_READY",
        createdAt,
      },
      recommendation,
    });
    } catch (error) {
      next(error);
    }
  });

  app.get("/api/v1/sprays", async (_request, response, next) => {
    try {
      response.json({ sprays: await listSprayEvents(db) });
    } catch (error) {
      next(error);
    }
  });

  app.post("/api/v1/orchards/:id/sprays", async (request, response, next) => {
    try {
    const orchard = await getOrchard(db, request.params.id);
    if (!orchard) throw new HttpError(404, "Orchard not found.");

    const input = sprayRequestSchema.parse(request.body);
    const scheduledStart = new Date(input.scheduledStart);
    const scheduledEnd = new Date(input.scheduledEnd);
    if (scheduledEnd <= scheduledStart) {
      throw new HttpError(400, "Spray end time must be after its start time.");
    }

    const recommendations: Record<ToxicityClass, string> = {
      HIGH: "Critical review: confirm the local label and re-entry interval, then coordinate containment or night-time relocation with the beekeeper.",
      MODERATE: "Coordinate the application window with the beekeeper and follow the local label and pollinator-protection guidance.",
      LOW: "Confirm the local label and keep the beekeeper informed of the planned application window.",
      UNKNOWN: "Toxicity is unverified. Check the applicable EPA/CIBRC registry and contact the beekeeper before applying.",
    };
    const status =
      input.toxicityClass === "HIGH" || input.toxicityClass === "MODERATE"
        ? "ALERT_QUEUED"
        : input.toxicityClass === "UNKNOWN"
          ? "REVIEW_REQUIRED"
          : "SCHEDULED";
    const sprayId = randomUUID();
    const createdAt = new Date().toISOString();
    const recommendation = recommendations[input.toxicityClass];

    await db.collection("sprays").insertOne({
      id: sprayId,
      orchardId: orchard.id,
      chemicalName: input.chemicalName,
      activeIngredient: input.activeIngredient,
      toxicityClass: input.toxicityClass as ToxicityClass,
      scheduledStart: scheduledStart.toISOString(),
      scheduledEnd: scheduledEnd.toISOString(),
      status,
      recommendation,
      createdAt,
    });

    const noticeHours =
      (scheduledStart.getTime() - Date.now()) / (60 * 60 * 1000);
    response.status(201).json({
      spray: {
        id: sprayId,
        orchardId: orchard.id,
        orchardName: orchard.name,
        chemicalName: input.chemicalName,
        activeIngredient: input.activeIngredient,
        toxicityClass: input.toxicityClass,
        scheduledStart: scheduledStart.toISOString(),
        scheduledEnd: scheduledEnd.toISOString(),
        status,
        recommendation,
        createdAt,
      },
      noticeHours: Math.round(noticeHours * 10) / 10,
      noticeWarning:
        noticeHours < 24
          ? "PRD recommends submitting spray plans at least 24 hours in advance."
          : null,
      notificationMode: "SIMULATED",
    });
    } catch (error) {
      next(error);
    }
  });

  app.use((_request, _response, next) => {
    next(new HttpError(404, "API endpoint not found."));
  });
  app.use(makeErrorHandler());

  return app;
}

function queryDate(value: unknown, fallback: string): string {
  if (value === undefined) return fallback;
  if (typeof value !== "string" || !isCalendarDate(value)) {
    throw new HttpError(400, "Dates must use the YYYY-MM-DD format.");
  }
  return value;
}
