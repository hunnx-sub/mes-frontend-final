export const state = {
  refreshSec: 1,
  chartRefreshSec: 5,

  // raw snapshots
  latestSensor: null,
  summary: null,
  productionRows: [], // [[timeStr, count], ...]

  // ✅ 차트 표시 최대 포인트 수 (분 단위이므로 60=최근 60분)
  maxProductionPoints: 60,

  // front-made timeseries (sliding window)
  maxPointsFast: 300, // 120초(2분) 정도. 필요시 300으로 늘려도 됨.

  sensorSeries: {
    t: [],
    temperature: [],
    pressure: [],
    humidity: [],
    vibration: [],
    rpm: [],
  },

  summarySeries: {
    t: [],
    todayProduction: [],
    activeAlarmCount: [],
    defectRate: [],
    status01: [], // Run=1, else 0
  },

  eventLog: [],
  eventLogMax: 80,
};

export function setRefreshSec(sec) {
  state.refreshSec = clampInt(sec, 1, 10);
}

export function setChartRefreshSec(sec) {
  state.chartRefreshSec = clampInt(sec, 2, 30);
}

export function pushEvent(type, message) {
  const now = new Date();
  const time = now.toLocaleTimeString("ko-KR", { hour12: false });
  state.eventLog.unshift({ time, type, message });
  if (state.eventLog.length > state.eventLogMax) state.eventLog.pop();
}

export function appendSensorPoint(sensor) {
  const tsMs =
    typeof sensor?.timestamp === "number"
      ? sensor.timestamp
      : Date.parse(sensor?.createAt ?? new Date().toISOString());

  const label = toTimeLabel(tsMs);

  const s = state.sensorSeries;
  s.t.push(label);

  // ✅ 숫자 강제 변환 (NaN이면 null)
  s.temperature.push(toNum(sensor?.temperature));
  s.pressure.push(toNum(sensor?.pressure));
  s.humidity.push(toNum(sensor?.humidity));
  s.vibration.push(toNum(sensor?.vibration));
  s.rpm.push(toNum(sensor?.speed));

  trimSeries(s, state.maxPointsFast);
}

export function appendSummaryPoint(summary) {
  const now = Date.now();
  const label = toTimeLabel(now);

  const ss = state.summarySeries;
  ss.t.push(label);

  // ✅ 숫자 강제 변환 (NaN이면 null)
  ss.todayProduction.push(toNum(summary?.todayProduction));
  ss.activeAlarmCount.push(toNum(summary?.activeAlarmCount));
  ss.defectRate.push(toNum(summary?.defectRate));
  ss.status01.push(normalizeStatus(summary?.equipmentStatus));

  trimSeries(ss, state.maxPointsFast);
}

// ✅ 추가: 숫자 변환 유틸
function toNum(v) {
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

function normalizeStatus(status) {
  if (!status) return 0;
  const s = String(status).toLowerCase();
  return s === "run" ? 1 : 0;
}

function trimSeries(seriesObj, maxLen) {
  // seriesObj의 모든 배열을 동일 길이로 유지
  for (const k of Object.keys(seriesObj)) {
    const arr = seriesObj[k];
    if (!Array.isArray(arr)) continue;
    while (arr.length > maxLen) arr.shift();
  }
}

function toTimeLabel(tsMs) {
  const d = new Date(tsMs);
  const hh = String(d.getHours()).padStart(2, "0");
  const mm = String(d.getMinutes()).padStart(2, "0");
  const ss = String(d.getSeconds()).padStart(2, "0");
  return `${hh}:${mm}:${ss}`;
}

function clampInt(v, min, max) {
  const n = Number(v);
  if (!Number.isFinite(n)) return min;
  return Math.max(min, Math.min(max, Math.round(n)));
}
