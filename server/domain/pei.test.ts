import assert from "node:assert/strict";
import test from "node:test";
import { scorePeiReading } from "./pei.js";

test("calculates PEI using the PRD weighted component scores", () => {
  const reading = scorePeiReading({
    date: "2026-04-21",
    flightsOutbound: 12000,
    massExcursionKg: 0.8,
    thermalCompliancePercent: 90,
    weatherUtilizationPercent: 80,
    flightHours: 9,
    activeHives: 18,
    gradeAHives: 18,
  });

  assert.deepEqual(reading.components, {
    flight: 100,
    mass: 100,
    thermal: 90,
    weather: 80,
  });
  assert.equal(reading.score, 94);
});

test("clamps component scores to the documented 0–100 range", () => {
  const reading = scorePeiReading({
    date: "2026-04-21",
    flightsOutbound: 0,
    massExcursionKg: -1,
    thermalCompliancePercent: 140,
    weatherUtilizationPercent: -10,
    flightHours: 0,
    activeHives: 1,
    gradeAHives: 1,
  });

  assert.deepEqual(reading.components, {
    flight: 0,
    mass: 0,
    thermal: 100,
    weather: 0,
  });
  assert.equal(reading.score, 20);
});
