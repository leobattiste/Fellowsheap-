/** Shared location helpers (client and server safe). */
export interface Place { label: string; city: string | null; state: string | null; lat: number; lng: number }

/** Rounds to 2 decimals (~0.7 mi) so a student's exact address is never stored or shown. */
export const fuzz = (n: number) => Math.round(n * 100) / 100;

export const STATE_CODES: Record<string, string> = {
  Alabama: "AL", Alaska: "AK", Arizona: "AZ", Arkansas: "AR", California: "CA", Colorado: "CO", Connecticut: "CT", Delaware: "DE", Florida: "FL", Georgia: "GA",
  Hawaii: "HI", Idaho: "ID", Illinois: "IL", Indiana: "IN", Iowa: "IA", Kansas: "KS", Kentucky: "KY", Louisiana: "LA", Maine: "ME", Maryland: "MD",
  Massachusetts: "MA", Michigan: "MI", Minnesota: "MN", Mississippi: "MS", Missouri: "MO", Montana: "MT", Nebraska: "NE", Nevada: "NV", "New Hampshire": "NH",
  "New Jersey": "NJ", "New Mexico": "NM", "New York": "NY", "North Carolina": "NC", "North Dakota": "ND", Ohio: "OH", Oklahoma: "OK", Oregon: "OR",
  Pennsylvania: "PA", "Rhode Island": "RI", "South Carolina": "SC", "South Dakota": "SD", Tennessee: "TN", Texas: "TX", Utah: "UT", Vermont: "VT",
  Virginia: "VA", Washington: "WA", "West Virginia": "WV", Wisconsin: "WI", Wyoming: "WY", "District of Columbia": "DC",
};
export const stateCode = (s: string | null | undefined) => (s ? STATE_CODES[s] ?? s : null);

/** Map style: Geoapify when a browser key is set, otherwise OpenStreetMap raster tiles (fine for testing, not for production traffic). */
export function mapStyle(): string | object {
  const key = process.env.NEXT_PUBLIC_GEOAPIFY_KEY;
  if (key) return `https://maps.geoapify.com/v1/styles/positron/style.json?apiKey=${key}`;
  return {
    version: 8,
    sources: { osm: { type: "raster", tiles: ["https://tile.openstreetmap.org/{z}/{x}/{y}.png"], tileSize: 256, attribution: "© OpenStreetMap contributors" } },
    layers: [{ id: "osm", type: "raster", source: "osm" }],
  };
}
