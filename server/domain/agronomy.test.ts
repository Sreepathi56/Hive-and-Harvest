import assert from "node:assert/strict";
import test from "node:test";
import { calculateDensity } from "./agronomy.js";

test("applies PRD almond density and orchard multipliers before rounding up", () => {
  const result = calculateDensity({
    cropType: "ALMOND",
    areaHectares: 2.4,
    cultivarRatioLow: true,
    competingFlora: true,
    slaGrade: "GRADE_A",
  });

  assert.equal(result.baseColoniesPerHectare, 6);
  assert.equal(result.cultivarFactor, 1.25);
  assert.equal(result.competingFloraFactor, 1.15);
  assert.equal(result.recommendedHives, 21);
  assert.equal(result.clusterSpacingMeters, 150);
});

test("restricts Grade-B contracts to mustard", () => {
  const result = calculateDensity({
    cropType: "MUSTARD",
    areaHectares: 2,
    cultivarRatioLow: false,
    competingFlora: false,
    slaGrade: "GRADE_B",
  });

  assert.equal(result.recommendedHives, 6);
  assert.equal(result.clusterSpacingMeters, 300);
  assert.throws(
    () =>
      calculateDensity({
        cropType: "APPLE",
        areaHectares: 2,
        cultivarRatioLow: false,
        competingFlora: false,
        slaGrade: "GRADE_B",
      }),
    /only available for mustard/,
  );
});
