const test = require("node:test");
const assert = require("node:assert/strict");
const { meteosix, at, runup, daylight, shore } = require("../src/transform.js");

const T = 1800000000, hours = [...Array(49).keys()].map((h) => T + (h - 24) * 3600);
const input = (tide, extra = {}) => ({
  IDX_0: { hourly: { time: hours, sea_level_height_msl: hours.map(tide) } },
  IDX_1: { hourly: { time: hours, wave_height: hours.map(() => 1.8), wave_peak_period: hours.map(() => 14), wave_period: hours.map(() => 11) } },
  IDX_2: { current: { wind_speed_10m: 12, cloud_cover: 40, precipitation: 0.5 }, daily: { sunrise: [T - 3600 * 5], sunset: [T + 3600 * 5] } },
  ...extra,
});

test("interpolates between hours and skips gaps in the forecast", () => {
  assert.equal(at([0, 10, 20], [0, null, 4], 10), 2);
  assert.equal(at([0, 10], [1, 2], 11), null);
  assert.equal(at([5, 10], [1, 2], 1), null);
});

test("a falling tide leaves a wide wet band, a rising one does not", () => {
  const falling = shore(input((t) => -(t - T) / 7200), T), rising = shore(input((t) => (t - T) / 7200), T);
  assert.ok(falling.wet - falling.tide > 0.3);
  assert.equal(rising.wet, rising.tide);
});

test("higher and longer waves climb farther up the sand", () => {
  assert.ok(runup(4, 14)[1] > runup(1, 14)[1]);
  assert.ok(runup(2, 15)[1] > runup(2, 8)[1]);
});

test("units: clouds as a fraction, rain per hour, peak period first", () => {
  const s = shore(input(() => 0), T);
  assert.deepEqual([s.clouds, s.rain, s.period, s.day], [0.4, 2, 14, 1]);
});

test("night is 0 and twilight is in between", () => {
  const sun = { sunrise: [1e4], sunset: [5e4] };
  assert.equal(daylight(sun, 0), 0);
  assert.equal(daylight(sun, 1e4 - 1200), 0.5);
});

test("without a tide nothing is drawn; without waves or weather the sea is calm", () => {
  assert.deepEqual(shore({ IDX_0: { error: true } }, T), { ready: false });
  assert.equal(shore(input(() => 0, { IDX_1: {}, IDX_2: {} }), T).wave, 0.3);
});

test("MeteoGalicia wins where it has data, and a refused key falls back", () => {
  const values = (v) => [{ timeInstant: "2027-01-15T10:00:00+01", ...v }, { timeInstant: "2027-01-15T11:00:00+01", ...v }];
  const answer = { features: [{ properties: { days: [{ variables: [
    { name: "significative_wave_height", values: values({ value: 3 }) }, { name: "wind", values: values({ moduleValue: 40 }) },
    { name: "cloud_area_fraction", values: values({ value: 80 }) }, { name: "relative_peak_period", values: values({ value: -9999 }) }] }] } }] };
  const t = Date.parse("2027-01-15T09:30:00Z") / 1000;
  assert.deepEqual(meteosix(answer, t), { wave: 3, wind: 40, clouds: 0.8 });
  assert.deepEqual(meteosix({ exception: { code: "001", message: "refused" } }, t), {});
  assert.equal(shore(input(() => 0, { IDX_3: { exception: {} } }), T).wave, 1.8);
});
