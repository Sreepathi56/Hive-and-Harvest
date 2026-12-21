import type { ContractRecommendation, CropType, SlaGrade } from "../types";

const BASE_DENSITY: Record<CropType, number> = {
  ALMOND: 6,
  APPLE: 4,
  MUSTARD: 3,
};

export function estimateContract(
  cropType: CropType,
  areaHectares: number,
  cultivarRatioLow: boolean,
  competingFlora: boolean,
  slaGrade: SlaGrade,
): ContractRecommendation {
  const baseColoniesPerHectare = BASE_DENSITY[cropType];
  const cultivarFactor = cultivarRatioLow ? 1.25 : 1;
  const competingFloraFactor = competingFlora ? 1.15 : 1;
  const densityPerHectare =
    baseColoniesPerHectare * cultivarFactor * competingFloraFactor;
  return {
    baseColoniesPerHectare,
    cultivarFactor,
    competingFloraFactor,
    densityPerHectare,
    recommendedHives: Math.ceil(areaHectares * densityPerHectare),
    clusterSize: { minimum: 4, maximum: 8 },
    clusterSpacingMeters: cropType === "MUSTARD" ? 300 : 150,
    slaGrade,
  };
}
