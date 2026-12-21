import { MongoClient, type Db } from "mongodb";
import { MongoMemoryServer } from "mongodb-memory-server";

export interface DatabaseConnection {
  db: Db;
  client: MongoClient;
  close: () => Promise<void>;
}

const orchardSeeds = [
  {
    id: "orchard-willow-creek",
    name: "Himalayan Apple Cooperative",
    cropType: "APPLE",
    location: "Shimla, Himachal Pradesh",
    areaHectares: 4.5,
    cultivarRatioLow: false,
    competingFlora: true,
    activeHives: 18,
    gradeAHives: 18,
  },
  {
    id: "orchard-sunnyside-almond",
    name: "Kashmir Almond Growers",
    cropType: "ALMOND",
    location: "Srinagar, Jammu and Kashmir",
    areaHectares: 4,
    cultivarRatioLow: true,
    competingFlora: false,
    activeHives: 30,
    gradeAHives: 28,
  },
  {
    id: "orchard-meadow-row",
    name: "Rajasthan Mustard Collective",
    cropType: "MUSTARD",
    location: "Jaipur, Rajasthan",
    areaHectares: 4,
    cultivarRatioLow: false,
    competingFlora: true,
    activeHives: 12,
    gradeAHives: 11,
  },
];

function localDateOffset(days: number): string {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return date.toISOString().slice(0, 10);
}

function hoursFromNow(hours: number): string {
  return new Date(Date.now() + hours * 60 * 60 * 1000).toISOString();
}

export async function initializeDatabase(): Promise<DatabaseConnection> {
  let uri = process.env.MONGODB_URI;
  let memoryServer: MongoMemoryServer | null = null;
  const databaseName = process.env.MONGODB_DB ?? "hive-and-harvest";
  if (!uri) {
    uri = "mongodb://127.0.0.1:27017";
  }
  let client = new MongoClient(uri);
  try {
    await client.connect();
  } catch (error) {
    if (process.env.MONGODB_URI) throw error;
    await client.close();
    memoryServer = await MongoMemoryServer.create();
    client = new MongoClient(memoryServer.getUri());
    await client.connect();
  }
  const db = client.db(databaseName);

  await Promise.all([
    db.collection("users").createIndex({ email: 1 }, { unique: true }),
    db.collection("orchards").createIndex({ id: 1 }, { unique: true }),
    db.collection("contracts").createIndex({ orchardId: 1, status: 1 }),
    db.collection("telemetry").createIndex({ orchardId: 1, date: 1 }),
    db.collection("sprays").createIndex({ scheduledStart: 1 }),
    db.collection("hives").createIndex({ id: 1 }, { unique: true }),
    db.collection("gateways").createIndex({ id: 1 }, { unique: true }),
    db.collection("migrations").createIndex({ scheduledAt: 1 }),
    db.collection("securityAlerts").createIndex({ status: 1, severity: 1 }),
  ]);

  await seedDatabase(db);
  return {
    db,
    client,
    close: async () => {
      await client.close();
      await memoryServer?.stop();
    },
  };
}

async function seedDatabase(db: Db): Promise<void> {
  const orchards = db.collection("orchards");
  if (await orchards.countDocuments() === 0) {
    const createdAt = new Date().toISOString();
    await orchards.insertMany(orchardSeeds.map((orchard) => ({
      ...orchard,
      bloomStartDate: localDateOffset(-3),
      bloomEndDate: localDateOffset(12),
      boundaryGeoJson: null,
      createdAt,
    })));

    const contracts = [];
    const telemetry = [];
    for (const [orchardIndex, orchard] of orchardSeeds.entries()) {
      contracts.push({
        id: `contract-seed-${orchard.id}`,
        orchardId: orchard.id,
        areaHectares: orchard.areaHectares,
        contractedHives: orchard.activeHives,
        recommendedHives: orchard.activeHives,
        slaGrade: "GRADE_A",
        bloomStartDate: localDateOffset(-3),
        bloomEndDate: localDateOffset(12),
        status: "ACTIVE",
        quoteCents: 0,
        createdAt,
      });
      for (let daysAgo = 13; daysAgo >= 0; daysAgo -= 1) {
        const variation = ((daysAgo + orchardIndex * 3) % 5) - 2;
        telemetry.push({
          orchardId: orchard.id,
          date: localDateOffset(-daysAgo),
          flightsOutbound: Math.max(1000, 11200 + orchardIndex * 250 - variation * 320),
          massExcursionKg: Math.max(0.2, 0.78 + orchardIndex * 0.025 + variation * 0.025),
          thermalCompliancePercent: 91 + ((daysAgo + orchardIndex) % 8),
          weatherUtilizationPercent: 72 + ((daysAgo * 3 + orchardIndex) % 25),
          flightHours: 8.5 + (72 + ((daysAgo * 3 + orchardIndex) % 25)) / 18,
          activeHives: orchard.activeHives,
          gradeAHives: orchard.gradeAHives,
        });
      }
    }
    await db.collection("contracts").insertMany(contracts);
    await db.collection("telemetry").insertMany(telemetry);

    const sprayStart = new Date();
    sprayStart.setDate(sprayStart.getDate() + 2);
    sprayStart.setHours(21, 0, 0, 0);
    const sprayEnd = new Date(sprayStart);
    sprayEnd.setHours(sprayEnd.getHours() + 2);
    await db.collection("sprays").insertOne({
      id: "spray-seed-review",
      orchardId: orchardSeeds[0].id,
      chemicalName: "Sample product - review required",
      activeIngredient: "Not yet verified",
      toxicityClass: "UNKNOWN",
      scheduledStart: sprayStart.toISOString(),
      scheduledEnd: sprayEnd.toISOString(),
      status: "REVIEW_REQUIRED",
      recommendation: "Verify the product against the applicable local toxicity registry and notify the assigned beekeeper before application.",
      createdAt,
    });
  }

  const hives = db.collection("hives");
  if (await hives.countDocuments() === 0) {
    const now = new Date().toISOString();
    const hiveDocs = [];
    for (const orchard of orchardSeeds) {
      for (let index = 0; index < orchard.activeHives; index += 1) {
        const serial = `HH-IND-${orchard.cropType.slice(0, 2)}-${String(index + 1).padStart(3, "0")}`;
        hiveDocs.push({
          id: `hive-${serial}`,
          serialNumber: serial,
          status: "DEPLOYED",
          orchardId: orchard.id,
          location: orchard.location,
          gradeA: index < orchard.gradeAHives,
          batteryPercent: 88 + (index * 7) % 13,
          lastSeenAt: new Date(Date.now() - (index % 8) * 5 * 60 * 1000).toISOString(),
        });
      }
    }
    const reserves = [
      ["ready-001", "IN_APIARY", "Kangra Apiary, Himachal Pradesh", true],
      ["ready-002", "IN_APIARY", "Kangra Apiary, Himachal Pradesh", true],
      ["ready-003", "IN_APIARY", "Kangra Apiary, Himachal Pradesh", true],
      ["ready-004", "IN_APIARY", "Kangra Apiary, Himachal Pradesh", false],
      ["transit-001", "IN_TRANSIT", "NH-3, Himachal Pradesh", true],
      ["transit-002", "IN_TRANSIT", "NH-44, Jammu and Kashmir", true],
      ["quarantine-001", "QUARANTINE", "Jammu Apiary, Jammu and Kashmir", false],
      ["maintenance-001", "MAINTENANCE", "Jaipur Service Yard, Rajasthan", false],
    ] as const;
    reserves.forEach((reserve, index) => {
      const serial = `HH-IND-RSV-${String(index + 1).padStart(3, "0")}`;
      hiveDocs.push({
        id: `hive-${serial}`,
        serialNumber: serial,
        status: reserve[1],
        orchardId: null,
        location: reserve[2],
        gradeA: reserve[3],
        batteryPercent: reserve[1] === "IN_APIARY" ? 82 + index : 65 + index,
        lastSeenAt: now,
      });
    });
    await hives.insertMany(hiveDocs);

    await db.collection("gateways").insertMany(orchardSeeds.map((orchard) => ({
      id: `gateway-${orchard.id}`,
      serialNumber: `HH-GW-${orchard.cropType.slice(0, 2)}-001`,
      orchardId: orchard.id,
      status: orchard.cropType === "ALMOND" ? "OFFLINE" : "ONLINE",
      batteryPercent: orchard.cropType === "ALMOND" ? 14 : 76,
      lastSeenAt: orchard.cropType === "ALMOND" ? hoursFromNow(-2) : now,
    })));
    await db.collection("migrations").insertMany([
      { id: "migration-seed-apple", orchardId: "orchard-willow-creek", origin: "Kangra Apiary, Himachal Pradesh", scheduledAt: hoursFromNow(30), hiveCount: 12, technician: "Asha Verma", vehicle: "Truck HP-08-AX-2140", status: "SCHEDULED" },
      { id: "migration-seed-mustard", orchardId: "orchard-meadow-row", origin: "Ajmer Apiary, Rajasthan", scheduledAt: hoursFromNow(-1), hiveCount: 8, technician: "Ravi Singh", vehicle: "Truck RJ-14-GC-6082", status: "IN_TRANSIT" },
      { id: "migration-seed-almond", orchardId: "orchard-sunnyside-almond", origin: "Anantnag Apiary, Jammu and Kashmir", scheduledAt: hoursFromNow(-28), hiveCount: 10, technician: "Nadia Khan", vehicle: "Truck JK-03-BC-7721", status: "COMPLETED" },
    ]);
    await db.collection("securityAlerts").insertMany([
      { id: "alert-seed-tamper", hiveId: "hive-HH-IND-AP-004", orchardId: "orchard-willow-creek", kind: "TAMPER", severity: "CRITICAL", status: "OPEN", message: "Hive tilt exceeded the 25 degree movement threshold. Verify location and secure the colony.", detectedAt: hoursFromNow(-0.2) },
      { id: "alert-seed-battery", hiveId: "hive-HH-IND-AL-007", orchardId: "orchard-sunnyside-almond", kind: "LOW_BATTERY", severity: "HIGH", status: "OPEN", message: "Gateway and hive telemetry indicate a low-power condition. Schedule a field inspection.", detectedAt: hoursFromNow(-3) },
      { id: "alert-seed-grade", hiveId: "hive-HH-IND-MU-012", orchardId: "orchard-meadow-row", kind: "COLONY_STRENGTH", severity: "MEDIUM", status: "OPEN", message: "Colony is below contracted Grade-A strength. Review replacement dispatch within 48 hours.", detectedAt: hoursFromNow(-6) },
      { id: "alert-seed-queen", hiveId: "hive-HH-IND-AP-009", orchardId: "orchard-willow-creek", kind: "QUEENLESS_WARNING", severity: "HIGH", status: "ACKNOWLEDGED", message: "Acoustic health signature requires beekeeper follow-up.", detectedAt: hoursFromNow(-12) },
    ]);
  }
}
