const EARTH_RADIUS_METERS = 6_371_008.8;

type Position = [number, number];
type LinearRing = Position[];
type PolygonCoordinates = LinearRing[];
type MultiPolygonCoordinates = PolygonCoordinates[];

function isPosition(value: unknown): value is Position {
  return (
    Array.isArray(value) &&
    value.length >= 2 &&
    typeof value[0] === "number" &&
    Number.isFinite(value[0]) &&
    value[0] >= -180 &&
    value[0] <= 180 &&
    typeof value[1] === "number" &&
    Number.isFinite(value[1]) &&
    value[1] >= -90 &&
    value[1] <= 90
  );
}

function ringAreaMetersSquared(ring: LinearRing): number {
  let total = 0;
  for (let index = 0; index < ring.length; index += 1) {
    const current = ring[index];
    const next = ring[(index + 1) % ring.length];
    const longitudeDelta =
      ((next[0] - current[0]) * Math.PI) / 180;
    total +=
      longitudeDelta *
      (2 +
        Math.sin((current[1] * Math.PI) / 180) +
        Math.sin((next[1] * Math.PI) / 180));
  }
  return (Math.abs(total) * EARTH_RADIUS_METERS ** 2) / 2;
}

function polygonAreaMetersSquared(polygon: PolygonCoordinates): number {
  const [outerRing, ...holes] = polygon;
  return (
    ringAreaMetersSquared(outerRing) -
    holes.reduce((total, ring) => total + ringAreaMetersSquared(ring), 0)
  );
}

export function calculateGeoJsonAreaHectares(value: unknown): number {
  if (typeof value !== "object" || value === null || !("type" in value)) {
    throw new TypeError("Boundary must be a GeoJSON Polygon or MultiPolygon.");
  }

  const geometries = collectPolygonGeometries(value);
  const polygons = geometries.flatMap((geometry) => {
    if (geometry.type === "Polygon" && Array.isArray(geometry.coordinates)) {
      return [geometry.coordinates as PolygonCoordinates];
    }
    if (geometry.type === "MultiPolygon" && Array.isArray(geometry.coordinates)) {
      return geometry.coordinates as MultiPolygonCoordinates;
    }
    throw new TypeError("Boundary must contain only Polygon or MultiPolygon geometries.");
  });

  if (polygons.length === 0) {
    throw new TypeError("Boundary must contain at least one polygon.");
  }
  for (const polygon of polygons) {
    if (
      !Array.isArray(polygon) ||
      polygon.length === 0 ||
      polygon.some(
        (ring) =>
          !Array.isArray(ring) ||
          ring.length < 4 ||
          ring.some((position) => !isPosition(position)),
      )
    ) {
      throw new TypeError("GeoJSON boundary contains an invalid linear ring.");
    }
    for (const ring of polygon) {
      const first = ring[0];
      const last = ring[ring.length - 1];
      if (first[0] !== last[0] || first[1] !== last[1]) {
        throw new TypeError("GeoJSON polygon rings must be closed.");
      }
    }
  }

  const areaHectares =
    polygons.reduce(
      (total, polygon) => total + polygonAreaMetersSquared(polygon),
      0,
    ) / 10_000;
  if (!Number.isFinite(areaHectares) || areaHectares <= 0) {
    throw new TypeError("GeoJSON boundary must have a positive area.");
  }
  return areaHectares;
}

function collectPolygonGeometries(value: unknown): { type: unknown; coordinates?: unknown }[] {
  if (typeof value !== "object" || value === null || !("type" in value)) {
    throw new TypeError("Boundary must be a GeoJSON Polygon or MultiPolygon.");
  }
  const object = value as {
    type: unknown;
    geometry?: unknown;
    features?: unknown;
    coordinates?: unknown;
  };
  if (object.type === "Feature") {
    return [object.geometry as { type: unknown; coordinates?: unknown }];
  }
  if (object.type === "FeatureCollection") {
    if (!Array.isArray(object.features) || object.features.length === 0) {
      throw new TypeError("GeoJSON FeatureCollection must contain features.");
    }
    return object.features.map((feature) => {
      if (
        typeof feature !== "object" ||
        feature === null ||
        !("geometry" in feature)
      ) {
        throw new TypeError("GeoJSON FeatureCollection contains an invalid feature.");
      }
      return feature.geometry as { type: unknown; coordinates?: unknown };
    });
  }
  return [object];
}
