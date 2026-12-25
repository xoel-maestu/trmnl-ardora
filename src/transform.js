// Turns three forecasts into the dozen numbers the shore is drawn from.
// IDX_0: sea level. IDX_1: waves. IDX_2: wind, clouds, rain and sun.
// IDX_3: MeteoGalicia's forecast, only when the user has a key. It wins where it has data.

const DRYING = 90 * 60;       // seconds the sand takes to dry (assumption)
const SLOPE = 0.05;           // same for every beach: no open data has it
const CALM = { wave: 0.3, period: 9, wind: 5, clouds: 0.3, rain: 0 };

function at(times, values, t) {
  let before = null;
  for (let i = 0; i < (times || []).length; i++) {
    if (values[i] == null) continue;
    if (times[i] >= t) {
      if (!before) return times[i] === t ? values[i] : null;
      return before[1] + (values[i] - before[1]) * (t - before[0]) / (times[i] - before[0]);
    }
    before = [times[i], values[i]];
  }
  return null;
}

// Stockdon et al. (2006), doi:10.1016/j.coastaleng.2005.12.005
function runup(wave, period) {
  const length = 9.81 * Math.max(period, 2) ** 2 / (2 * Math.PI);
  const root = Math.sqrt(Math.max(wave, 0.01) * length);
  if (SLOPE / Math.sqrt(Math.max(wave, 0.01) / length) < 0.3) return [0.016 * root, 0.046 * root];
  return [0.35 * SLOPE * root, root * Math.hypot(0.75 * SLOPE, 0.06)];
}

// 0 at night, 1 by day, with 40 minutes of twilight on each side.
function daylight(daily, t) {
  const rises = (daily && daily.sunrise) || [], sets = (daily && daily.sunset) || [];
  if (!rises.length) return 1;
  return Math.max(...rises.map((a, i) => Math.max(0, Math.min(1, Math.min(t - a, sets[i] - t) / 2400 + 1))));
}

const METEOSIX = { significative_wave_height: "wave", relative_peak_period: "period", wind: "wind",
  cloud_area_fraction: "clouds", precipitation_amount: "rain" };

function meteosix(answer, t) {
  const series = {}, out = {};
  const feature = ((answer || {}).features || [])[0] || {};
  for (const day of (feature.properties || {}).days || []) for (const v of day.variables || []) for (const x of v.values || []) {
    const value = x.value ?? x.moduleValue, name = METEOSIX[v.name];
    if (!name || value == null || value < 0) continue;
    const s = (series[name] ||= { times: [], values: [] });
    // Hours come as 2026-01-31T10:00:00+01, which JavaScript only reads with minutes.
    s.times.push(Date.parse(x.timeInstant.replace(/([+-]\d\d)$/, "$1:00")) / 1000);
    s.values.push(name === "clouds" ? value / 100 : value);
  }
  for (const [name, s] of Object.entries(series)) {
    const first = s.times[0];                          // the forecast starts at the next full hour
    const value = at(s.times, s.values, t < first && t > first - 3600 ? first : t);
    if (value !== null) out[name] = value;
  }
  return out;
}

function shore(input, now) {
  const sea = (input.IDX_0 || {}).hourly, swell = (input.IDX_1 || {}).hourly || {}, sky = input.IDX_2 || {};
  const level = (t) => (sea ? at(sea.time, sea.sea_level_height_msl, t) : null);
  const tide = level(now);
  if (tide === null) return { ready: false };
  const or = (value, name) => (value == null ? CALM[name] : value);
  const current = sky.current || {};
  const local = meteosix(input.IDX_3, now);
  const wave = local.wave ?? or(at(swell.time, swell.wave_height || [], now), "wave");
  const period = local.period ?? or(at(swell.time, swell.wave_peak_period || [], now) ?? at(swell.time, swell.wave_period || [], now), "period");
  const [setup, swash] = runup(wave, period);
  // Sand stays wet where the water was, and dries from the top down.
  let wet = tide;
  for (let ago = 900; ago <= 6 * 3600; ago += 900) {
    const past = level(now - ago);
    if (past !== null) wet = Math.max(wet, tide + (past - tide) * Math.exp(-ago / DRYING / 2));
  }
  const round = (v) => Math.round(v * 100) / 100;
  return {
    ready: true, tide: round(tide), wet: round(wet), setup: round(setup), swash: round(swash),
    wave: round(wave), period: round(period), wind: round(local.wind ?? or(current.wind_speed_10m, "wind")),
    clouds: round(local.clouds ?? (current.cloud_cover == null ? CALM.clouds : current.cloud_cover / 100)),
    rain: round(local.rain ?? or(current.precipitation, "rain") * 4),   // mm in 15 minutes -> mm/h
    day: round(daylight(sky.daily, now)), seed: Math.floor(now / 900) % 100000,
  };
}

function run(input) {
  return shore(input, Date.now() / 1000);
}

if (typeof module !== "undefined") module.exports = { meteosix, at, runup, daylight, shore, run };
