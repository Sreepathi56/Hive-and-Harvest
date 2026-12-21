import type { Db } from "mongodb";
import { scorePeiReading } from "./domain/pei.js";
import type {
  CropType,
  HiveStatus,
  MigrationSchedule,
  Orchard,
  OrchardContract,
  OperationsDashboardPayload,
  OperationsGateway,
  OperationsHive,
  PeiReading,
  SecurityAlert,
  SprayEvent,
  ToxicityClass,
} from "./types.js";

export async function listOrchards(db: Db): Promise<Orchard[]> {
  return (await db.collection("orchards").find().sort({ name: 1 }).toArray()).map((row) => orchardFromRow(row));
}

export async function getOrchard(db: Db, id: string): Promise<Orchard | null> {
  const row = await db.collection("orchards").findOne({ id });
  return row ? orchardFromRow(row) : null;
}

function orchardFromRow(row: Record<string, unknown>): Orchard {
  return {
    id: String(row.id),
    name: String(row.name),
    cropType: row.cropType as CropType,
    location: String(row.location),
    areaHectares: Number(row.areaHectares),
    cultivarRatioLow: Boolean(row.cultivarRatioLow),
    competingFlora: Boolean(row.competingFlora),
    activeHives: Number(row.activeHives),
    gradeAHives: Number(row.gradeAHives),
    bloomStartDate: String(row.bloomStartDate),
    bloomEndDate: String(row.bloomEndDate),
    boundaryGeoJson: typeof row.boundaryGeoJson === "string" ? row.boundaryGeoJson : null,
  };
}

export async function listContracts(db: Db): Promise<OrchardContract[]> {
  const rows = await db.collection("contracts").find().sort({ createdAt: -1 }).toArray();
  const result: OrchardContract[] = [];
  for (const row of rows) {
    const orchard = await getOrchard(db, String(row.orchardId));
    if (!orchard) continue;
    result.push({
      id: String(row.id),
      orchardId: String(row.orchardId),
      orchardName: orchard.name,
      cropType: orchard.cropType,
      areaHectares: Number(row.areaHectares),
      contractedHives: Number(row.contractedHives),
      recommendedHives: Number(row.recommendedHives),
      slaGrade: row.slaGrade as OrchardContract["slaGrade"],
      bloomStartDate: String(row.bloomStartDate),
      bloomEndDate: String(row.bloomEndDate),
      status: String(row.status),
      createdAt: String(row.createdAt),
    });
  }
  return result;
}

export async function listSprayEvents(db: Db): Promise<SprayEvent[]> {
  const rows = await db.collection("sprays").find().sort({ scheduledStart: 1 }).toArray();
  const result: SprayEvent[] = [];
  for (const row of rows) {
    const orchard = await getOrchard(db, String(row.orchardId));
    if (!orchard) continue;
    result.push({
      id: String(row.id),
      orchardId: String(row.orchardId),
      orchardName: orchard.name,
      chemicalName: String(row.chemicalName),
      activeIngredient: String(row.activeIngredient),
      toxicityClass: row.toxicityClass as ToxicityClass,
      scheduledStart: String(row.scheduledStart),
      scheduledEnd: String(row.scheduledEnd),
      status: String(row.status),
      recommendation: String(row.recommendation),
      createdAt: String(row.createdAt),
    });
  }
  return result;
}

export async function getPeiReadings(db: Db, orchardId: string, from: string, to: string): Promise<PeiReading[]> {
  const rows = await db.collection("telemetry")
    .find({ orchardId, date: { $gte: from, $lte: to } })
    .sort({ date: 1 })
    .toArray();
  return rows.map((row) => scorePeiReading({
    date: String(row.date),
    flightsOutbound: Number(row.flightsOutbound),
    massExcursionKg: Number(row.massExcursionKg),
    thermalCompliancePercent: Number(row.thermalCompliancePercent),
    weatherUtilizationPercent: Number(row.weatherUtilizationPercent),
    flightHours: Number(row.flightHours),
    activeHives: Number(row.activeHives),
    gradeAHives: Number(row.gradeAHives),
  }));
}

export async function getOperationsDashboard(db: Db): Promise<OperationsDashboardPayload> {
  const hiveRows = await db.collection("hives").find().sort({ serialNumber: 1 }).toArray();
  const hives: OperationsHive[] = [];
  for (const row of hiveRows) {
    const orchard = row.orchardId ? await getOrchard(db, String(row.orchardId)) : null;
    hives.push({
      id: String(row.id),
      serialNumber: String(row.serialNumber),
      status: row.status as HiveStatus,
      orchardId: row.orchardId ? String(row.orchardId) : null,
      orchardName: orchard?.name ?? null,
      location: orchard?.location ?? String(row.location),
      gradeA: Boolean(row.gradeA),
      batteryPercent: Number(row.batteryPercent),
      lastSeenAt: String(row.lastSeenAt),
    });
  }

  const gatewayRows = await db.collection("gateways").find().sort({ serialNumber: 1 }).toArray();
  const gateways: OperationsGateway[] = [];
  for (const row of gatewayRows) {
    const orchard = await getOrchard(db, String(row.orchardId));
    if (orchard) gateways.push({
      id: String(row.id),
      serialNumber: String(row.serialNumber),
      orchardName: orchard.name,
      location: orchard.location,
      status: row.status as "ONLINE" | "OFFLINE",
      batteryPercent: Number(row.batteryPercent),
      lastSeenAt: String(row.lastSeenAt),
    });
  }

  const migrationRows = await db.collection("migrations").find().sort({ scheduledAt: -1 }).toArray();
  const migrations: MigrationSchedule[] = [];
  for (const row of migrationRows) {
    const orchard = await getOrchard(db, String(row.orchardId));
    if (orchard) migrations.push({
      id: String(row.id),
      orchardName: orchard.name,
      origin: String(row.origin),
      scheduledAt: String(row.scheduledAt),
      hiveCount: Number(row.hiveCount),
      technician: String(row.technician),
      vehicle: String(row.vehicle),
      status: row.status as MigrationSchedule["status"],
    });
  }

  const alertRows = await db.collection("securityAlerts").find().toArray();
  const alerts: SecurityAlert[] = [];
  for (const row of alertRows) {
    const hive = await db.collection("hives").findOne({ id: String(row.hiveId) });
    const orchard = await getOrchard(db, String(row.orchardId));
    if (hive && orchard) alerts.push({
      id: String(row.id),
      hiveId: String(row.hiveId),
      serialNumber: String(hive.serialNumber),
      orchardName: orchard.name,
      kind: String(row.kind),
      severity: row.severity as SecurityAlert["severity"],
      status: row.status as SecurityAlert["status"],
      message: String(row.message),
      detectedAt: String(row.detectedAt),
    });
  }
  alerts.sort((a, b) => {
    if (a.status !== b.status) return a.status === "OPEN" ? -1 : 1;
    if (a.severity !== b.severity) {
      const rank = { CRITICAL: 0, HIGH: 1, MEDIUM: 2 };
      return rank[a.severity] - rank[b.severity];
    }
    return b.detectedAt.localeCompare(a.detectedAt);
  });

  const countByStatus = (status: HiveStatus) => hives.filter((hive) => hive.status === status).length;
  const openAlerts = alerts.filter((alert) => alert.status === "OPEN");
  return {
    sampleData: true,
    summary: {
      totalHives: hives.length,
      deployedHives: countByStatus("DEPLOYED"),
      readyHives: countByStatus("IN_APIARY"),
      inTransitHives: countByStatus("IN_TRANSIT"),
      attentionHives: countByStatus("QUARANTINE") + countByStatus("MAINTENANCE"),
      onlineGateways: gateways.filter((gateway) => gateway.status === "ONLINE").length,
      totalGateways: gateways.length,
      openAlerts: openAlerts.length,
      criticalAlerts: openAlerts.filter((alert) => alert.severity === "CRITICAL").length,
    },
    hives,
    gateways,
    migrations,
    alerts,
  };
}

export async function getOperationsHive(db: Db, id: string): Promise<OperationsHive | null> {
  const dashboard = await getOperationsDashboard(db);
  return dashboard.hives.find((hive) => hive.id === id) ?? null;
}
