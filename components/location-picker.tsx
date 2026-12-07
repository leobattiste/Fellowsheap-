"use client";
import { useEffect, useMemo, useState } from "react";
import clsx from "clsx";
import { ChevronDown } from "@/components/hi";

const CODES = "US AF AX AL DZ AS AD AO AI AG AR AM AW AU AT AZ BS BH BD BB BY BE BZ BJ BM BT BO BA BW BR BN BG BF BI CV KH CM CA KY CF TD CL CN CO KM CG CD CK CR CI HR CU CW CY CZ DK DJ DM DO EC EG SV GQ ER EE SZ ET FJ FI FR GF PF GA GM GE DE GH GI GR GL GD GP GU GT GG GN GW GY HT HN HK HU IS IN ID IR IQ IE IM IL IT JM JP JE JO KZ KE KI XK KW KG LA LV LB LS LR LY LI LT LU MO MG MW MY MV ML MT MH MQ MR MU MX FM MD MC MN ME MS MA MZ MM NA NR NP NL NC NZ NI NE NG MK NO OM PK PW PS PA PG PY PE PH PL PT PR QA RE RO RU RW KN LC VC WS SM ST SA SN RS SC SL SG SX SK SI SB SO ZA KR SS ES LK SD SR SE CH SY TW TJ TZ TH TL TG TO TT TN TR TM TC TV UG UA AE GB UY UZ VU VA VE VN VI YE ZM ZW".split(" ");
const US_STATES: [string, string][] = [["AL","Alabama"],["AK","Alaska"],["AZ","Arizona"],["AR","Arkansas"],["CA","California"],["CO","Colorado"],["CT","Connecticut"],["DE","Delaware"],["DC","District of Columbia"],["FL","Florida"],["GA","Georgia"],["HI","Hawaii"],["ID","Idaho"],["IL","Illinois"],["IN","Indiana"],["IA","Iowa"],["KS","Kansas"],["KY","Kentucky"],["LA","Louisiana"],["ME","Maine"],["MD","Maryland"],["MA","Massachusetts"],["MI","Michigan"],["MN","Minnesota"],["MS","Mississippi"],["MO","Missouri"],["MT","Montana"],["NE","Nebraska"],["NV","Nevada"],["NH","New Hampshire"],["NJ","New Jersey"],["NM","New Mexico"],["NY","New York"],["NC","North Carolina"],["ND","North Dakota"],["OH","Ohio"],["OK","Oklahoma"],["OR","Oregon"],["PA","Pennsylvania"],["PR","Puerto Rico"],["RI","Rhode Island"],["SC","South Carolina"],["SD","South Dakota"],["TN","Tennessee"],["TX","Texas"],["UT","Utah"],["VT","Vermont"],["VA","Virginia"],["WA","Washington"],["WV","West Virginia"],["WI","Wisconsin"],["WY","Wyoming"]];
/** What each country calls its first-level region. */
const REGION_LABEL: Record<string, string> = { CA: "Province", AU: "State", MX: "State", BR: "State", IN: "State", NG: "State", GB: "County", IE: "County", JP: "Prefecture", CN: "Province", FR: "Region", IT: "Region", ES: "Province", DE: "State", PH: "Province", ZA: "Province", KR: "Province", NZ: "Region" };

const names = typeof Intl !== "undefined" && "DisplayNames" in Intl ? new Intl.DisplayNames(["en"], { type: "region" }) : null;
const countryName = (c: string) => (c === "US" ? "United States" : names?.of(c) ?? c);

/** Parse a stored location: "City, ST" (US) or "City, Region, Country" / "City, Country". */
function parse(v: string) {
  const parts = v.split(",").map((x) => x.trim()).filter(Boolean);
  if (!parts.length) return { country: "", region: "", city: "" };
  const last = parts[parts.length - 1];
  const st = US_STATES.find(([c, n]) => c === last.toUpperCase() || n.toLowerCase() === last.toLowerCase());
  if (st && parts.length <= 2) return { country: "US", region: st[0], city: parts.length === 2 ? parts[0] : "" };
  const code = CODES.find((c) => countryName(c).toLowerCase() === last.toLowerCase());
  if (code) return { country: code, region: parts.length === 3 ? parts[1] : "", city: parts[0] === last ? "" : parts[0] };
  return { country: "US", region: "", city: parts[0] };
}
function format(country: string, region: string, city: string) {
  if (!country) return "";
  if (country === "US") return [city.trim(), region].filter(Boolean).join(", ");
  return [city.trim(), region.trim(), countryName(country)].filter(Boolean).join(", ");
}

const field = "h-[46px] w-full rounded-full border border-line bg-cream px-4 text-body outline-none placeholder:text-charcoal-60";

export function LocationPicker({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const [loc, setLoc] = useState(() => parse(value));
  useEffect(() => { if (value && format(loc.country, loc.region, loc.city) !== value) setLoc(parse(value)); }, [value]); // eslint-disable-line react-hooks/exhaustive-deps
  const countries = useMemo(() => ["US", ...CODES.slice(1).sort((a, b) => countryName(a).localeCompare(countryName(b)))], []);
  const set = (patch: Partial<typeof loc>) => {
    const n = { ...loc, ...patch };
    if (patch.country && patch.country !== loc.country) n.region = "";
    setLoc(n); onChange(format(n.country, n.region, n.city));
  };
  const us = loc.country === "US";
  return (
    <div className="flex flex-col gap-2.5">
      <Select label="Country" value={loc.country} onChange={(v) => set({ country: v })} placeholder="Select a country">
        {countries.map((c) => <option key={c} value={c}>{countryName(c)}</option>)}
      </Select>
      {loc.country && (us ? (
        <Select label="State" value={loc.region} onChange={(v) => set({ region: v })} placeholder="Select a state">
          {US_STATES.map(([c, n]) => <option key={c} value={c}>{n}</option>)}
        </Select>
      ) : (
        <input value={loc.region} aria-label={REGION_LABEL[loc.country] ?? "State, province or region"} onChange={(e) => set({ region: e.target.value.slice(0, 30) })} placeholder={`${REGION_LABEL[loc.country] ?? "State, province or region"} (optional)`} className={field} />
      ))}
      {loc.country && <input value={loc.city} onChange={(e) => set({ city: e.target.value.slice(0, 40) })} placeholder="City" aria-label="City" className={field} />}
    </div>
  );
}

function Select({ label, value, onChange, placeholder, children }: { label: string; value: string; onChange: (v: string) => void; placeholder?: string; children: React.ReactNode }) {
  return (
    <span className="relative block">
      <select aria-label={label} value={value} onChange={(e) => onChange(e.target.value)} className={clsx(field, "appearance-none pr-11", !value && "text-charcoal-60")}>
        {placeholder && <option value="" disabled>{placeholder}</option>}
        {children}
      </select>
      <ChevronDown className="pointer-events-none absolute right-4 top-1/2 h-5 w-5 -translate-y-1/2" />
    </span>
  );
}
