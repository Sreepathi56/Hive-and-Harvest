import type { CropType, SlaGrade } from "../types.js";

const BASE_HIVE_DENSITY: Record<CropType, number> = {
  ALMOND: 6,
  APPLE: 4,
  MUSTARD: 3,
};

export interface DensityInput {
  cropType: CropType;
  areaHectares: number;
  cultivarRatioLow: boolean;
  competingFlora: boolean;
  slaGrade: SlaGrade;
}

export interface DensityRecommendation {
  baseColoniesPerHectare: number;
  cultivarFactor: number;
  competingFloraFactor: number;
  densityPerHectare: number;
  recommendedHives: number;
  clusterSize: { minimum: number; maximum: number };
  clusterSpacingMeters: number;
  slaGrade: SlaGrade;
}

export function calculateDensity(input: DensityInput): DensityRecommendation {
  if (!Number.isFinite(input.areaHectares) || input.areaHectares <= 0) {
    throw new RangeError("Orchard area must be a positive number of hectares.");
  }
  if (input.slaGrade === "GRADE_B" && input.cropType !== "MUSTARD") {
    throw new RangeError("Grade-B service is only available for mustard contracts.");
  }

  const baseColoniesPerHectare = BASE_HIVE_DENSITY[input.cropType];
  const cultivarFactor = input.cultivarRatioLow ? 1.25 : 1;
  const competingFloraFactor = input.competingFlora ? 1.15 : 1;
  const densityPerHectare =
    baseColoniesPerHectare * cultivarFactor * competingFloraFactor;
  const recommendedHives = Math.ceil(input.areaHectares * densityPerHectare);
  return {
    baseColoniesPerHectare,
    cultivarFactor,
    competingFloraFactor,
    densityPerHectare,
    recommendedHives,
    clusterSize: { minimum: 4, maximum: 8 },
    clusterSpacingMeters: input.cropType === "MUSTARD" ? 300 : 150,
    slaGrade: input.slaGrade,
  };
}
