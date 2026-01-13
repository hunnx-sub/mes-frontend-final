import { api } from "./api.js";
import {
  state,
  appendSensorPoint,
  appendSummaryPoint,
  pushEvent,
  setRefreshSec,
  setChartRefreshSec,
} from "./state.js";
import {
  initCharts,
  updateSensorCharts,
  updateSummaryCharts,
  updateProductionCharts,
} from "./charts.js";
import { initD3Sunburst, updateD3Sunburst } from "./d3-sunburst.js";
import { renderKpi, renderLatestSensorJson, renderEventLog } from "./render.js";
import { computeCumulative, computeRollingAverage } from "./utils.js";

let fastTimer = null;
let chartTimer = null;
const DEBUG = true;

function debugLog(label, payload) {
  if (!DEBUG) return;
  const now = new Date().toISOString();
  console.log(`[${now}] ${label}`, payload);
}

function toNumLoose(v) {
  if (v == null) return null;
  if (typeof v === "number") return Number.isFinite(v) ? v : null;
  const s = String(v).trim().replaceAll(",", "");
  const m = s.match(/-?\d+(\.\d+)?/);
  if (!m) return null;
  const n = Number(m[0]);
  return Number.isFinite(n) ? n : null;
}

function pickFirst(...values) {
  for (const v of values) {
    if (v !== undefined && v !== null && v !== "") return v;
  }
  return undefined;
}

function normalizeSensor(raw) {
  if (!raw || typeof raw !== "object") return {};
  const base = raw.data ?? raw.payload ?? raw.sensor ?? raw;
  const timestamp = pickFirst(
    raw.timestamp,
    raw.ts,
    raw.time,
    raw.createdAt,
    raw.createAt,
    base.timestamp,
    base.ts,
    base.time,
    base.createdAt,
    base.createAt
  );
  return {
    ...raw,
    ...base,
    id: pickFirst(raw.id, base.id, raw.sensorId, base.sensorId),
    equipmentId: pickFirst(
      raw.equipmentId,
      base.equipmentId,
      raw.machineId,
      base.machineId,
      raw.eqId,
      base.eqId
    ),
    temperature: toNumLoose(
      pickFirst(base.temperature, base.temp, raw.temperature, raw.temp)
    ),
    pressure: toNumLoose(
      pickFirst(base.pressure, base.pres, raw.pressure, raw.pres)
    ),
    humidity: toNumLoose(
      pickFirst(base.humidity, base.hum, raw.humidity, raw.hum)
    ),
    vibration: toNumLoose(
      pickFirst(base.vibration, base.vib, raw.vibration, raw.vib)
    ),
    speed: toNumLoose(
      pickFirst(base.speed, base.rpm, raw.speed, raw.rpm, raw.rpmValue)
    ),
    timestamp,
    createdAt: pickFirst(raw.createdAt, raw.createAt, base.createdAt, base.createAt),
  };
}

function normalizeSummary(raw) {
  if (!raw || typeof raw !== "object") return {};
  const base = raw.data ?? raw.payload ?? raw.summary ?? raw;
  return {
    ...raw,
    ...base,
    todayProduction: toNumLoose(
      pickFirst(
        base.todayProduction,
        base.today_production,
        base.todayProd,
        base.productionToday,
        base.production,
        raw.todayProduction,
        raw.today_production
      )
    ),
    activeAlarmCount: toNumLoose(
      pickFirst(
        base.activeAlarmCount,
        base.active_alarm_count,
        base.alarmCount,
        base.activeAlarms,
        raw.activeAlarmCount,
        raw.active_alarm_count
      )
    ),
    defectRate: toNumLoose(
      pickFirst(
        base.defectRate,
        base.defect_rate,
        base.defectPercent,
        base.defect_ratio,
        raw.defectRate,
        raw.defect_rate
      )
    ),
    equipmentStatus: pickFirst(
      base.equipmentStatus,
      base.equipment_status,
      base.status,
      raw.equipmentStatus,
      raw.equipment_status
    ),
  };
}

function normalizeChartRows(raw) {
  const rows = Array.isArray(raw)
    ? raw
    : Array.isArray(raw?.rows)
      ? raw.rows
      : Array.isArray(raw?.data)
        ? raw.data
        : [];

  return rows
    .map((r) => {
      if (Array.isArray(r)) {
        return [String(r[0] ?? ""), toNumLoose(r[1]) ?? 0];
      }
      if (r && typeof r === "object") {
        const t = pickFirst(r.time, r.timestamp, r.label, r.x, r.t);
        const v = pickFirst(
          r.count,
          r.value,
          r.y,
          r.qty,
          r.production,
          r.prod
        );
        return [String(t ?? ""), toNumLoose(v) ?? 0];
      }
      return [String(r ?? ""), 0];
    })
    .filter(([t]) => t !== "");
}

function readControlsAndApply() {
  const fastInput = document.querySelector("#refreshSec");
  const chartInput = document.querySelector("#chartRefreshSec");

  const fastSec = Number(fastInput.value);
  const chartSec = Number(chartInput.value);

  setRefreshSec(fastSec);
  setChartRefreshSec(chartSec);
}

function restartTimers() {
  if (fastTimer) clearInterval(fastTimer);
  if (chartTimer) clearInterval(chartTimer);

  fastTimer = setInterval(tickFast, state.refreshSec * 1000);
  chartTimer = setInterval(tickChart, state.chartRefreshSec * 1000);

  pushEvent("SYSTEM", `timers set: fast=${state.refreshSec}s, chart=${state.chartRefreshSec}s`);
  renderEventLog();
}

async function tickFast() {
  try {
    const [sensor, summary, defectRate] = await Promise.all([
      api.latestSensor(),
      api.summary(),
      api.defectRate(),
    ]);

    debugLog("api.latestSensor raw", sensor);
    debugLog("api.summary raw", summary);
    window.__dbg = { sensor: state.sensorSeries, summary: state.summarySeries };

    // snapshot 저장
    const sensorNorm = normalizeSensor(sensor);
    const summaryNorm = normalizeSummary(summary);
    const defectRateValue = normalizeDefectRate(defectRate);
    if (defectRateValue !== null) {
      summaryNorm.defectRate = defectRateValue;
    }
    debugLog("sensor normalized", sensorNorm);
    debugLog("summary normalized", summaryNorm);
    state.latestSensor = sensorNorm;
    state.summary = summaryNorm;

    // timeseries 누적
    appendSensorPoint(sensorNorm);
    appendSummaryPoint(summaryNorm);
    debugLog("series.sensor", state.sensorSeries);
    debugLog("series.summary", state.summarySeries);

    // 차트/화면 업데이트
    renderKpi();
    renderLatestSensorJson();
    updateSensorCharts(state.sensorSeries);
    updateSummaryCharts(state.summarySeries);
    updateD3Sunburst(state.summary);

    // 간단 로그
    pushEvent(
      "FAST",
      `sensor(id=${sensor?.id}, eq=${sensor?.equipmentId}) summary(prod=${summary?.todayProduction}, alarm=${summary?.activeAlarmCount}, defect=${summary?.defectRate})`
    );
    renderEventLog();
  } catch (e) {
    debugLog("tickFast error", e);
    pushEvent("ERROR", `fast: ${e.message}`);
    renderEventLog();
  }
}

function normalizeDefectRate(raw) {
  if (raw == null) return null;
  if (typeof raw === "number") return Number.isFinite(raw) ? raw : null;
  if (typeof raw === "object") {
    return toNumLoose(
      pickFirst(raw.defectRate, raw.defect_rate, raw.rate, raw.value)
    );
  }
  return toNumLoose(raw);
}

async function tickChart() {
  try {
    const rowsAll = await api.productionChart();
    debugLog("api.productionChart raw", rowsAll);
    const normalized = normalizeChartRows(rowsAll);
    debugLog("chart normalized rows", normalized);

    // ✅ 최근 N개만 사용 (무한 증가 방지)
    const rows = normalized.slice(-state.maxProductionPoints);

    state.productionRows = rows;

    const cumulative = computeCumulative(rows);
    const rolling = computeRollingAverage(rows, 3);

    updateProductionCharts(rows, cumulative, rolling);
    debugLog("chart.cumulative", cumulative);
    debugLog("chart.rolling", rolling);

    pushEvent("CHART", `production rows=${rows.length} (capped)`);
    renderEventLog();
  } catch (e) {
    debugLog("tickChart error", e);
    pushEvent("ERROR", `chart: ${e.message}`);
    renderEventLog();
  }
}

function bindControls() {
  const fastInput = document.querySelector("#refreshSec");
  const chartInput = document.querySelector("#chartRefreshSec");

  const handler = () => {
    readControlsAndApply();
    restartTimers();
  };

  fastInput.addEventListener("change", handler);
  chartInput.addEventListener("change", handler);
}

async function start() {
  initCharts();
  initD3Sunburst();
  bindControls();

  readControlsAndApply();

  pushEvent("SYSTEM", "dashboard start");
  renderEventLog();

  // 초기 1회
  await tickFast();
  await tickChart();

  // 타이머 시작
  restartTimers();
}

start();
