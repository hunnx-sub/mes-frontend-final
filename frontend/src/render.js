import { state } from "./state.js";

export function renderKpi() {
  const s = state.summary;

  const status = s?.equipmentStatus ?? "-";
  document.querySelector("#kpiStatus").textContent = status;

  const meta = state.latestSensor
    ? `Latest: ${state.latestSensor.equipmentId ?? "-"} / id=${state.latestSensor.id ?? "-"}`
    : "-";
  document.querySelector("#kpiStatusMeta").textContent = meta;

  document.querySelector("#kpiTodayProd").textContent =
    s?.todayProduction ?? "-";
  document.querySelector("#kpiAlarm").textContent =
    s?.activeAlarmCount ?? "-";
  document.querySelector("#kpiDefectRate").textContent =
    s?.defectRate ?? "-";
}

export function renderLatestSensorJson() {
  const el = document.querySelector("#latestSensorJson");
  el.textContent = state.latestSensor
    ? JSON.stringify(state.latestSensor, null, 2)
    : "loading...";
}

export function renderEventLog() {
  const el = document.querySelector("#eventLog");
  el.innerHTML = state.eventLog
    .slice(0, 80)  // ✅ 렌더도 상한 고정
    .map((r) => `<div>[${r.time}] ${r.type} - ${escapeHtml(r.message)}</div>`)
    .join("");
}

function escapeHtml(s) {
  return String(s)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
}
