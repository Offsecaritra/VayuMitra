import { LiveEnvironment, LiveEnvironmentSchema } from "@/lib/schemas";

export interface PlaceSuggestion {
  id: string | number;
  name: string;
  admin1?: string;
  country?: string;
  latitude: number;
  longitude: number;
}

export async function searchLocationSuggestions(
  query: string
): Promise<PlaceSuggestion[]> {
  const trimmed = query.trim();
  if (trimmed.length < 2) return [];

  // Query both Photon (OpenStreetMap local areas/towns/villages) & Open-Meteo in parallel
  const photonUrl = `https://photon.komoot.io/api/?q=${encodeURIComponent(
    trimmed
  )}&limit=8&lang=en`;
  const openMeteoUrl = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(
    trimmed
  )}&count=5&language=en&format=json`;

  const [photonRes, meteoRes] = await Promise.allSettled([
    fetch(photonUrl),
    fetch(openMeteoUrl),
  ]);

  const combined: PlaceSuggestion[] = [];
  const seenKeys = new Set<string>();

  // 1. Parse Photon (OpenStreetMap) results — great for local towns, neighbourhoods, railway areas
  if (photonRes.status === "fulfilled" && photonRes.value.ok) {
    try {
      const photonData = await photonRes.value.json();
      const features = Array.isArray(photonData.features)
        ? photonData.features
        : [];

      for (const feat of features) {
        const props = feat.properties || {};
        const coords = feat.geometry?.coordinates || [];
        const lon = Number(coords[0]);
        const lat = Number(coords[1]);
        const name = String(props.name || "").trim();

        if (!name || Number.isNaN(lat) || Number.isNaN(lon)) continue;

        const subRegion = [props.city || props.district || props.county, props.state]
          .filter(Boolean)
          .filter((val, idx, arr) => arr.indexOf(val) === idx && val !== name)
          .join(", ");

        const dedupKey = `${name.toLowerCase()}-${lat.toFixed(2)}-${lon.toFixed(2)}`;
        if (seenKeys.has(dedupKey)) continue;
        seenKeys.add(dedupKey);

        combined.push({
          id: `osm-${props.osm_id || Math.random()}`,
          name,
          admin1: subRegion || undefined,
          country: props.country ? String(props.country) : undefined,
          latitude: lat,
          longitude: lon,
        });
      }
    } catch {
      // Ignore parse errors from secondary source
    }
  }

  // 2. Parse Open-Meteo results as fallback/supplement
  if (meteoRes.status === "fulfilled" && meteoRes.value.ok) {
    try {
      const meteoData = await meteoRes.value.json();
      const results = Array.isArray(meteoData.results) ? meteoData.results : [];

      for (const item of results) {
        const lat = Number(item.latitude);
        const lon = Number(item.longitude);
        const name = String(item.name || "").trim();
        if (!name || Number.isNaN(lat) || Number.isNaN(lon)) continue;

        const dedupKey = `${name.toLowerCase()}-${lat.toFixed(2)}-${lon.toFixed(2)}`;
        if (seenKeys.has(dedupKey)) continue;
        seenKeys.add(dedupKey);

        combined.push({
          id: `om-${item.id || Math.random()}`,
          name,
          admin1: item.admin1 ? String(item.admin1) : undefined,
          country: item.country ? String(item.country) : undefined,
          latitude: lat,
          longitude: lon,
        });
      }
    } catch {
      // Ignore parse errors
    }
  }

  // Prioritize Indian locations first when relevant, keeping up to 7 clean results
  combined.sort((a, b) => {
    const aIndia = a.country?.toLowerCase() === "india" ? 0 : 1;
    const bIndia = b.country?.toLowerCase() === "india" ? 0 : 1;
    return aIndia - bIndia;
  });

  return combined.slice(0, 7);
}

export async function fetchEnvironmentByCoords(
  latitude: number,
  longitude: number,
  overrideLocation?: { city: string; locality: string }
): Promise<LiveEnvironment> {
  const airUrl = `https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${latitude}&longitude=${longitude}&current=us_aqi,pm2_5,pm10,nitrogen_dioxide,ozone,carbon_monoxide`;
  const weatherUrl = `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current=temperature_2m,relative_humidity_2m,wind_speed_10m,is_day`;
  const geoUrl = `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${latitude}&longitude=${longitude}&localityLanguage=en`;

  const [airRes, weatherRes, geoRes] = await Promise.all([
    fetch(airUrl),
    fetch(weatherUrl),
    overrideLocation ? Promise.resolve(null) : fetch(geoUrl),
  ]);

  if (!airRes.ok || !weatherRes.ok) {
    throw new Error("Unable to fetch live telemetry from Open-Meteo.");
  }

  const airJson = await airRes.json();
  const weatherJson = await weatherRes.json();
  const geoJson = geoRes && geoRes.ok ? await geoRes.json() : null;

  const currentAir = airJson.current || {};
  const currentWeather = weatherJson.current || {};

  const resolvedCity =
    overrideLocation?.city ||
    geoJson?.city ||
    geoJson?.principalSubdivision ||
    "Detected Area";

  const resolvedLocality =
    overrideLocation?.locality ||
    geoJson?.locality ||
    geoJson?.city ||
    resolvedCity;

  const payload = {
    location: {
      latitude,
      longitude,
      city: resolvedCity,
      locality: resolvedLocality,
    },
    airQuality: {
      usAqi: Number(currentAir.us_aqi ?? 50),
      pm2_5: Number(currentAir.pm2_5 ?? 12),
      pm10: Number(currentAir.pm10 ?? 25),
      no2: Number(currentAir.nitrogen_dioxide ?? 10),
      o3: Number(currentAir.ozone ?? 30),
      co: Number(currentAir.carbon_monoxide ?? 200),
      timestamp: String(currentAir.time || new Date().toISOString()),
    },
    weather: {
      temperatureC: Number(currentWeather.temperature_2m ?? 26),
      humidityPercent: Number(currentWeather.relative_humidity_2m ?? 60),
      windSpeedKmh: Number(currentWeather.wind_speed_10m ?? 8),
      isDay: Number(currentWeather.is_day ?? 1) === 1,
    },
    fetchedAt: new Date().toISOString(),
  };

  return LiveEnvironmentSchema.parse(payload);
}

export async function fetchEnvironmentByCityName(
  cityQuery: string
): Promise<LiveEnvironment> {
  const suggestions = await searchLocationSuggestions(cityQuery);
  if (suggestions.length === 0) {
    throw new Error(`Could not find location "${cityQuery}". Try another name.`);
  }
  const top = suggestions[0];
  return fetchEnvironmentByCoords(top.latitude, top.longitude, {
    city: top.admin1 || top.country || top.name,
    locality: top.name,
  });
}