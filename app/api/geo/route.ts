import { stateCode, type Place } from "@/lib/geo";

/*
 * Location lookups, server-side so the key stays private and providers can be swapped.
 * GET /api/geo?q=orlando        -> suggestions (Geoapify autocomplete; Nominatim search as a fallback)
 * GET /api/geo?lat=..&lng=..    -> the place at a point (reverse geocoding)
 * US only. Set GEOAPIFY_API_KEY in Vercel to use Geoapify.
 */
const KEY = process.env.GEOAPIFY_API_KEY;
const UA = "RentACollegeStudent/1.0 (support contact via site)";

type GeoapifyProps = { formatted?: string; city?: string; town?: string; village?: string; county?: string; state?: string; state_code?: string; lat: number; lon: number; postcode?: string; address_line1?: string; result_type?: string };
const fromGeoapify = (p: GeoapifyProps): Place => {
  const city = p.city ?? p.town ?? p.village ?? null;
  const state = p.state_code ? p.state_code.toUpperCase() : stateCode(p.state);
  return { label: p.formatted ?? [city, state].filter(Boolean).join(", "), city, state, lat: p.lat, lng: p.lon };
};
type NomAddr = { city?: string; town?: string; village?: string; hamlet?: string; state?: string };
const fromNominatim = (r: { display_name: string; lat: string; lon: string; address?: NomAddr }): Place => {
  const a = r.address ?? {};
  const city = a.city ?? a.town ?? a.village ?? a.hamlet ?? null;
  const state = stateCode(a.state);
  return { label: [city, state].filter(Boolean).join(", ") || r.display_name, city, state, lat: Number(r.lat), lng: Number(r.lon) };
};

const ok = (places: Place[]) => Response.json({ places }, { headers: { "Cache-Control": "public, max-age=86400" } });

export async function GET(req: Request) {
  const u = new URL(req.url);
  const q = (u.searchParams.get("q") ?? "").trim().slice(0, 120);
  const lat = Number(u.searchParams.get("lat")), lng = Number(u.searchParams.get("lng"));
  const reverse = u.searchParams.has("lat") && Number.isFinite(lat) && Number.isFinite(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180;
  if (!reverse && q.length < 2) return ok([]);
  try {
    if (KEY) {
      const url = reverse
        ? `https://api.geoapify.com/v1/geocode/reverse?lat=${lat}&lon=${lng}&format=json&apiKey=${KEY}`
        : `https://api.geoapify.com/v1/geocode/autocomplete?text=${encodeURIComponent(q)}&filter=countrycode:us&limit=6&format=json&apiKey=${KEY}`;
      const r = await fetch(url, { next: { revalidate: 86400 } });
      if (!r.ok) throw new Error(String(r.status));
      const data = (await r.json()) as { results?: GeoapifyProps[] };
      return ok((data.results ?? []).map(fromGeoapify));
    }
    const url = reverse
      ? `https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lng}&format=json&zoom=10&addressdetails=1`
      : `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(q)}&countrycodes=us&format=json&addressdetails=1&limit=5`;
    const r = await fetch(url, { headers: { "User-Agent": UA, "Accept-Language": "en" }, next: { revalidate: 86400 } });
    if (!r.ok) throw new Error(String(r.status));
    const data = await r.json();
    return ok((Array.isArray(data) ? data : data?.lat ? [data] : []).map(fromNominatim));
  } catch {
    return Response.json({ places: [], error: "Location lookup isn't available right now." }, { status: 502 });
  }
}
