import type { PeiComponents, PeiReading } from "../types.js";

export interface PeiInput {
  date: string;
  flightsOutbound: number;
  massExcursionKg: number;
  thermalCompliancePercent: number;
  weatherUtilizationPercent: number;
  flightHours: number;
  activeHives: number;
  gradeAHives: number;
}

function clampPercent(value: number): number {
  return Math.min(100, Math.max(0, value));
}

export function scorePeiReading(input: PeiInput): PeiReading {
  const components: PeiComponents = {
    flight: clampPercent((input.flightsOutbound / 12000) * 100),
    mass: clampPercent((input.massExcursionKg / 0.8) * 100),
    thermal: clampPercent(input.thermalCompliancePercent),
    weather: clampPercent(input.weatherUtilizationPercent),
  };
  const score = Math.round(
    0.35 * components.flight +
      0.25 * components.mass +
      0.2 * components.thermal +
      0.2 * components.weather,
  );

  return { ...input, score, components };
}
