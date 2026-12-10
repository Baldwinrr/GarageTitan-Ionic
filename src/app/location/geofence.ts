export interface Coordinate { latitude: number; longitude: number }
export interface LocationSample extends Coordinate { accuracy: number; timestamp: number }
export interface Zone { center: Coordinate; radius: number }

export const EARTH_RADIUS_METRES = 6_371_000;
export const MAX_ZONE_RADIUS_METRES = 100_000;

export function validCoordinate(point: Coordinate): boolean {
  return Number.isFinite(point.latitude) && Math.abs(point.latitude) <= 90 &&
    Number.isFinite(point.longitude) && Math.abs(point.longitude) <= 180;
}

export function validRadius(radius: number): boolean {
  return Number.isFinite(radius) && radius >= 1 && radius <= MAX_ZONE_RADIUS_METRES;
}

export function haversine(from: Coordinate, to: Coordinate): number {
  if (!validCoordinate(from) || !validCoordinate(to)) throw new RangeError('Coordenadas fuera de rango');
  const radians = Math.PI / 180;
  const a = Math.sin((to.latitude - from.latitude) * radians / 2) ** 2 +
    Math.cos(from.latitude * radians) * Math.cos(to.latitude * radians) *
    Math.sin((to.longitude - from.longitude) * radians / 2) ** 2;
  return 2 * EARTH_RADIUS_METRES * Math.asin(Math.sqrt(Math.max(0, Math.min(1, a))));
}

export function evaluateZone(sample: LocationSample, zone: Zone) {
  if (!validRadius(zone.radius) || !Number.isFinite(sample.accuracy) || sample.accuracy < 0) {
    throw new RangeError('Radio o precisión no válida');
  }
  const distance = haversine(zone.center, sample);
  const inside = distance <= zone.radius;
  const uncertain = sample.accuracy > 0 && Math.abs(distance - zone.radius) <= sample.accuracy;
  return { distance, inside, uncertain };
}

export function sampleFrom(reading: { coords: Coordinate & { accuracy: number }; timestamp: number }): LocationSample | null {
  const { latitude, longitude, accuracy } = reading.coords;
  if (!validCoordinate(reading.coords) || !Number.isFinite(accuracy) || accuracy < 0 ||
      !Number.isFinite(reading.timestamp) || reading.timestamp <= 0) return null;
  return { latitude, longitude, accuracy, timestamp: reading.timestamp };
}

export function routeStep(previous: LocationSample | undefined, next: LocationSample): number | null {
  if (next.accuracy > 50) return null;
  if (!previous) return 0;
  if (next.timestamp <= previous.timestamp) return null;
  const distance = haversine(previous, next);
  const uncertainty = Math.max(5, Math.min(30, (previous.accuracy + next.accuracy) / 2));
  if (distance < uncertainty || distance / ((next.timestamp - previous.timestamp) / 1000) > 85) return null;
  return distance;
}
