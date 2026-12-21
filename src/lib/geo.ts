const EARTH_RADIUS_METERS = 6_371_008.8;

function isPosition(value: unknown): value is [number, number] {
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

function ringArea(ring: [number, number][]): number {
  let total = 0;
  for (let index = 0; index < ring.length; index += 1) {
    const current = ring[index];
    const next = ring[(index + 1) % ring.length];
    total +=
      ((next[0] - current[0]) * Math.PI) /
      180 *
      (2 +
        Math.sin((current[1] * Math.PI) / 180) +
        Math.sin((next[1] * Math.PI) / 180));
  }
  return (Math.abs(total) * EARTH_RADIUS_METERS ** 2) / 2;
}

export function geoJsonAreaHectares(value: unknown): number {
  if (typeof value !== "object" || value === null || !("type" in value)) {
    throw new Error("Choose a GeoJSON Polygon or MultiPolygon file.");
  }
  const geometries = collectGeometries(value);
  const polygons = geometries.flatMap((geometry) => {
    if (geometry.type === "Polygon" && Array.isArray(geometry.coordinates)) {
      return [geometry.coordinates];
    }
    if (geometry.type === "MultiPolygon" && Array.isArray(geometry.coordinates)) {
      return geometry.coordinates;
    }
    throw new Error("The file must contain only Polygon or MultiPolygon geometries.");
  });

  let totalArea = 0;
  for (const candidate of polygons) {
    if (
      !Array.isArray(candidate) ||
      candidate.length === 0 ||
      candidate.some(
        (ring) =>
          !Array.isArray(ring) ||
          ring.length < 4 ||
          ring.some((position) => !isPosition(position)),
      )
    ) {
      throw new Error("The GeoJSON contains an invalid polygon ring.");
    }

    for (const ring of candidate as [number, number][][]) {
      const first = ring[0];
      const last = ring[ring.length - 1];
      if (first[0] !== last[0] || first[1] !== last[1]) {
        throw new Error("GeoJSON polygon rings must be closed.");
      }
    }

    const [outerRing, ...holes] = candidate as [number, number][][];
    totalArea +=
      ringArea(outerRing) -
      holes.reduce((sum, hole) => sum + ringArea(hole), 0);
  }

  const areaHectares = totalArea / 10_000;
  if (!Number.isFinite(areaHectares) || areaHectares <= 0) {
    throw new Error("The GeoJSON boundary must have a positive area.");
  }
  return areaHectares;
}

function collectGeometries(value: unknown): { type: unknown; coordinates?: unknown }[] {
  if (typeof value !== "object" || value === null || !("type" in value)) {
    throw new Error("Choose a GeoJSON Polygon or MultiPolygon file.");
  }
  const object = value as {
    type: unknown;
    geometry?: unknown;
    features?: unknown;
    coordinates?: unknown;
  };
  if (object.type === "Feature") {
    if (typeof object.geometry !== "object" || object.geometry === null) {
      throw new Error("The GeoJSON Feature has no geometry.");
    }
    return [object.geometry as { type: unknown; coordinates?: unknown }];
  }
  if (object.type === "FeatureCollection") {
    if (!Array.isArray(object.features) || object.features.length === 0) {
      throw new Error("GeoJSON FeatureCollection must contain features.");
    }
    return object.features.map((feature) => {
      if (
        typeof feature !== "object" ||
        feature === null ||
        !("geometry" in feature) ||
        typeof feature.geometry !== "object" ||
        feature.geometry === null
      ) {
        throw new Error("GeoJSON FeatureCollection contains an invalid feature.");
      }
      return feature.geometry as { type: unknown; coordinates?: unknown };
    });
  }
  return [object];
}
