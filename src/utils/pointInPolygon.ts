// Point-in-polygon algorithm using ray casting
// This determines if a point (latitude, longitude) is inside a polygon

export interface Point {
  lat: number;
  lng: number;
}

export interface Polygon {
  points: Point[];
}

/**
 * Determines if a point is inside a polygon using the ray casting algorithm
 * @param point - The point to test (lat, lng)
 * @param polygon - Array of points defining the polygon boundary
 * @returns true if point is inside polygon, false otherwise
 */
export function isPointInPolygon(point: Point, polygon: Point[]): boolean {
  const { lat, lng } = point;
  let isInside = false;
  
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const xi = polygon[i].lng;
    const yi = polygon[i].lat;
    const xj = polygon[j].lng;
    const yj = polygon[j].lat;
    
    if (((yi > lat) !== (yj > lat)) && 
        (lng < (xj - xi) * (lat - yi) / (yj - yi) + xi)) {
      isInside = !isInside;
    }
  }
  
  return isInside;
}

/**
 * Find which region contains a given customer point
 * @param customerPoint - Customer's lat/lng coordinates
 * @param regions - Array of regions with their boundary coordinates
 * @returns Region ID if found, null otherwise
 */
export function findCustomerRegion(customerPoint: Point, regions: any[]): string | null {
  for (const region of regions) {
    if (!region.coordinates || region.coordinates.length < 3) {
      continue; // Skip regions without enough coordinates to form a polygon
    }
    
    // Convert region coordinates to Point format
    const polygonPoints: Point[] = region.coordinates
      .sort((a: any, b: any) => a.order - b.order) // Sort by order
      .map((coord: any) => ({
        lat: parseFloat(coord.lat),
        lng: parseFloat(coord.long)
      }));
    
    if (isPointInPolygon(customerPoint, polygonPoints)) {
      return region.id;
    }
  }
  
  return null; // Customer not in any region
}