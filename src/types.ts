export type CropType = "APPLE" | "ALMOND" | "MUSTARD";
export type SlaGrade = "GRADE_A" | "GRADE_B";
export type ToxicityClass = "HIGH" | "MODERATE" | "LOW" | "UNKNOWN";
export type HiveStatus = "IN_APIARY" | "IN_TRANSIT" | "DEPLOYED" | "QUARANTINE" | "MAINTENANCE";

export interface Orchard {
  id: string;
  name: string;
  cropType: CropType;
  location: string;
  areaHectares: number;
  cultivarRatioLow: boolean;
  competingFlora: boolean;
  activeHives: number;
  gradeAHives: number;
  bloomStartDate: string;
  bloomEndDate: string;
  boundaryGeoJson: string | null;
}

export interface Contract {
  id: string;
  orchardId: string;
  orchardName: string;
  cropType: CropType;
  areaHectares: number;
  contractedHives: number;
  recommendedHives: number;
  slaGrade: SlaGrade;
  bloomStartDate: string;
  bloomEndDate: string;
  status: string;
  createdAt: string;
}

export interface PeiComponents {
  flight: number;
  mass: number;
  thermal: number;
  weather: number;
}

export interface PeiReading {
  date: string;
  score: number;
  components: PeiComponents;
  flightsOutbound: number;
  massExcursionKg: number;
  thermalCompliancePercent: number;
  weatherUtilizationPercent: number;
  flightHours: number;
  activeHives: number;
  gradeAHives: number;
}

export interface SprayEvent {
  id: string;
  orchardId: string;
  orchardName: string;
  chemicalName: string;
  activeIngredient: string;
  toxicityClass: ToxicityClass;
  scheduledStart: string;
  scheduledEnd: string;
  status: string;
  recommendation: string;
  createdAt: string;
}

export interface DashboardData {
  sampleData: true;
  peiTrend: { date: string; score: number }[];
  summary: {
    activeHives: number;
    gradeAHives: number;
    slaCompliancePercent: number;
    meanPei: number;
    flightHours7d: number;
  };
  orchards: (Orchard & { pei: number | null })[];
  contracts: Contract[];
  sprays: SprayEvent[];
}

export interface PeiResponse {
  orchard: Orchard;
  range: { from: string; to: string };
  readings: PeiReading[];
  coverageGrid: { zone: string; row: number; column: number; score: number }[];
  sampleData: true;
}

export interface OperationsHive {
  id: string;
  serialNumber: string;
  status: HiveStatus;
  orchardId: string | null;
  orchardName: string | null;
  location: string;
  gradeA: boolean;
  batteryPercent: number;
  lastSeenAt: string;
}

export interface OperationsGateway {
  id: string;
  serialNumber: string;
  orchardName: string;
  location: string;
  status: "ONLINE" | "OFFLINE";
  batteryPercent: number;
  lastSeenAt: string;
}

export interface MigrationSchedule {
  id: string;
  orchardName: string;
  origin: string;
  scheduledAt: string;
  hiveCount: number;
  technician: string;
  vehicle: string;
  status: "SCHEDULED" | "IN_TRANSIT" | "COMPLETED";
}

export interface SecurityAlert {
  id: string;
  hiveId: string;
  serialNumber: string;
  orchardName: string;
  kind: string;
  severity: "CRITICAL" | "HIGH" | "MEDIUM";
  status: "OPEN" | "ACKNOWLEDGED";
  message: string;
  detectedAt: string;
}

export interface OperationsDashboard {
  sampleData: true;
  summary: {
    totalHives: number;
    deployedHives: number;
    readyHives: number;
    inTransitHives: number;
    attentionHives: number;
    onlineGateways: number;
    totalGateways: number;
    openAlerts: number;
    criticalAlerts: number;
  };
  hives: OperationsHive[];
  gateways: OperationsGateway[];
  migrations: MigrationSchedule[];
  alerts: SecurityAlert[];
}

export interface ContractRecommendation {
  baseColoniesPerHectare: number;
  cultivarFactor: number;
  competingFloraFactor: number;
  densityPerHectare: number;
  recommendedHives: number;
  clusterSize: { minimum: number; maximum: number };
  clusterSpacingMeters: number;
  slaGrade: SlaGrade;
}

export interface ContractRequest {
  orchardName: string;
  cropType: CropType;
  location: string;
  areaHectares: number;
  cultivarRatioLow: boolean;
  competingFlora: boolean;
  bloomStartDate: string;
  bloomEndDate: string;
  slaGrade: SlaGrade;
  requestedHives?: number;
  boundaryGeoJson?: unknown;
}
