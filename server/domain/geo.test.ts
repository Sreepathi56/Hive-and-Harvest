import assert from "node:assert/strict";
import test from "node:test";
import { calculateGeoJsonAreaHectares } from "./geo.js";

test("calculates area for a GeoJSON polygon with a hole", () => {
  const withHole = calculateGeoJsonAreaHectares({
    type: "Polygon",
    coordinates: [
      [
        [-122.001, 45],
        [-122, 45],
        [-122, 45.001],
        [-122.001, 45.001],
        [-122.001, 45],
      ],
      [
        [-122.0008, 45.0002],
        [-122.0002, 45.0002],
        [-122.0002, 45.0008],
        [-122.0008, 45.0008],
        [-122.0008, 45.0002],
      ],
    ],
  });
  const withoutHole = calculateGeoJsonAreaHectares({
    type: "Polygon",
    coordinates: [
      [
        [-122.001, 45],
        [-122, 45],
        [-122, 45.001],
        [-122.001, 45.001],
        [-122.001, 45],
      ],
    ],
  });

  assert.ok(withHole > 0);
  assert.ok(withHole < withoutHole);
});

test("rejects unsupported and open GeoJSON polygons", () => {
  assert.throws(
    () => calculateGeoJsonAreaHectares({ type: "Point", coordinates: [0, 0] }),
    /Polygon or MultiPolygon/,
  );
  assert.throws(
    () =>
      calculateGeoJsonAreaHectares({
        type: "Polygon",
        coordinates: [[[0, 0], [1, 0], [1, 1], [0, 1]]],
      }),
    /must be closed/,
  );
});
