import Chart from "chart.js/auto";

const charts = {};
const DEBUG = true;
const TEMP_ALERT_THRESHOLD = 80;

function debugChart(label, chart, extra) {
  if (!DEBUG) return;
  if (!chart) {
    console.log(`[chart] ${label}: missing`, extra ?? "");
    return;
  }
  const canvas = chart.canvas;
  const size = canvas
    ? {
        clientW: canvas.clientWidth,
        clientH: canvas.clientHeight,
        offsetW: canvas.offsetWidth,
        offsetH: canvas.offsetHeight,
        width: canvas.width,
        height: canvas.height,
      }
    : {};
  console.log(`[chart] ${label}`, { size, extra });
}

// ✅ 공통 옵션: 레이아웃/리사이즈 루프 완화
const BASE_OPTIONS = {
  animation: false,
  responsive: true,
  maintainAspectRatio: false,
  resizeDelay: 200,        // ✅ 리사이즈 폭주 완화
  normalized: true,        // ✅ 내부 정규화(안정성)
  interaction: { mode: "index", intersect: false },
  plugins: { legend: { display: true } },
  elements: { point: { radius: 0 } },
};

const COLORS = ["#2563eb", "#16a34a", "#f59e0b", "#ef4444", "#06b6d4"];

function makeLineChart(canvas, { label, yTitle } = {}) {
  return new Chart(canvas, {
    type: "line",
    data: {
      labels: [],
      datasets: [
        {
          label: label ?? "",
          data: [],
          borderColor: COLORS[0],
          backgroundColor: "transparent",
          borderWidth: 2,
          tension: 0.25,
          spanGaps: true,
        },
      ],
    },
    options: {
      ...BASE_OPTIONS,
      scales: {
        y: { title: { display: !!yTitle, text: yTitle ?? "" } },
      },
    },
  });
}

function tempSegmentColor(ctx) {
  const y = ctx?.p1?.parsed?.y;
  if (typeof y === "number" && y >= TEMP_ALERT_THRESHOLD) return "#ef4444";
  return COLORS[0];
}

function makeMultiLineChart(canvas, datasetDefs) {
  return new Chart(canvas, {
    type: "line",
    data: {
      labels: [],
      datasets: datasetDefs.map((d, i) => ({
        label: d.label,
        data: [],
        stepped: !!d.stepped,
        borderColor: COLORS[i % COLORS.length],
        backgroundColor: "transparent",
        borderWidth: 2,
        tension: 0.25,
        spanGaps: true,
      })),
    },
    options: {
      ...BASE_OPTIONS,
    },
  });
}

function makeBarChart(canvas, { label } = {}) {
  return new Chart(canvas, {
    type: "bar",
    data: {
      labels: [],
      datasets: [
        {
          label: label ?? "",
          data: [],
          backgroundColor: COLORS[0],
        },
      ],
    },
    options: {
      ...BASE_OPTIONS,
      elements: undefined, // bar에서는 point 설정 불필요
    },
  });
}

export function initCharts() {
  const tempEl = document.querySelector("#tempChart");
  const pressureEl = document.querySelector("#pressureChart");
  const humidityEl = document.querySelector("#humidityChart");
  const vibrationEl = document.querySelector("#vibrationChart");
  const rpmEl = document.querySelector("#rpmChart");
  const summaryTrendEl = document.querySelector("#summaryTrendChart");
  const statusTimelineEl = document.querySelector("#statusTimelineChart");
  const prodPerMinEl = document.querySelector("#productionPerMinuteChart");
  const prodDerivedEl = document.querySelector("#productionDerivedChart");

  charts.temp = makeLineChart(tempEl, {
    label: "온도",
    yTitle: "°C",
  });
  if (charts.temp?.data?.datasets?.[0]) {
    charts.temp.data.datasets[0].segment = { borderColor: tempSegmentColor };
  }
  charts.pressure = makeLineChart(pressureEl, {
    label: "압력",
    yTitle: "kPa",
  });
  charts.humidity = makeLineChart(humidityEl, {
    label: "습도",
    yTitle: "%",
  });
  charts.vibration = makeLineChart(vibrationEl, {
    label: "진동",
    yTitle: "mm/s",
  });
  charts.rpm = makeLineChart(rpmEl, {
    label: "회전수",
    yTitle: "rpm",
  });

  charts.summaryTrend = makeMultiLineChart(
    summaryTrendEl,
    [
      { label: "금일 생산량" },
      { label: "활성 알람 수" },
      { label: "결함률(%)" },
    ]
  );

  charts.statusTimeline = makeMultiLineChart(
    statusTimelineEl,
    [{ label: "가동(1)/정지(0)", stepped: true }]
  );

  charts.productionPerMinute = makeBarChart(
    prodPerMinEl,
    { label: "분당 생산량" }
  );

  charts.productionDerived = makeMultiLineChart(
    prodDerivedEl,
    [{ label: "누적 생산" }, { label: "이동평균(3)" }]
  );

  debugChart("init temp", charts.temp);
  debugChart("init pressure", charts.pressure);
  debugChart("init humidity", charts.humidity);
  debugChart("init vibration", charts.vibration);
  debugChart("init rpm", charts.rpm);
  debugChart("init summaryTrend", charts.summaryTrend);
  debugChart("init statusTimeline", charts.statusTimeline);
  debugChart("init productionPerMinute", charts.productionPerMinute);
  debugChart("init productionDerived", charts.productionDerived);
}

export function updateSensorCharts(series) {
  updateSingle(charts.temp, series.t, series.temperature);
  updateSingle(charts.pressure, series.t, series.pressure);
  updateSingle(charts.humidity, series.t, series.humidity);
  updateSingle(charts.vibration, series.t, series.vibration);
  updateSingle(charts.rpm, series.t, series.rpm);
}

export function updateSummaryCharts(summarySeries) {
  if (!charts.summaryTrend || !charts.statusTimeline) return;

  const labels = summarySeries.t;

  charts.summaryTrend.data.labels = labels;
  charts.summaryTrend.data.datasets[0].data = summarySeries.todayProduction;
  charts.summaryTrend.data.datasets[1].data = summarySeries.activeAlarmCount;
  charts.summaryTrend.data.datasets[2].data = summarySeries.defectRate;
  charts.summaryTrend.update("none"); // ✅ 애니메이션/리레이아웃 최소화
  debugChart("update summaryTrend", charts.summaryTrend, {
    labels: labels.length,
    d0: summarySeries.todayProduction.length,
  });

  charts.statusTimeline.data.labels = labels;
  charts.statusTimeline.data.datasets[0].data = summarySeries.status01;
  charts.statusTimeline.update("none");
  debugChart("update statusTimeline", charts.statusTimeline, {
    labels: labels.length,
    d0: summarySeries.status01.length,
  });
}

export function updateProductionCharts(rows, cumulativeRows, rollingRows) {
  const labels = rows.map((r) => r[0]);
  const values = rows.map((r) => r[1]);

  charts.productionPerMinute.data.labels = labels;
  charts.productionPerMinute.data.datasets[0].data = values;
  charts.productionPerMinute.update("none");
  debugChart("update productionPerMinute", charts.productionPerMinute, {
    labels: labels.length,
    d0: values.length,
  });

  charts.productionDerived.data.labels = labels;
  charts.productionDerived.data.datasets[0].data = cumulativeRows.map((r) => r[1]);
  charts.productionDerived.data.datasets[1].data = rollingRows.map((r) => r[1]);
  charts.productionDerived.update("none");
  debugChart("update productionDerived", charts.productionDerived, {
    labels: labels.length,
    d0: cumulativeRows.length,
    d1: rollingRows.length,
  });
}

function updateSingle(chart, labels, data) {
  if (!chart) return;
  chart.data.labels = labels;
  chart.data.datasets[0].data = data;
  chart.update("none");
  debugChart("update single", chart, {
    labels: labels.length,
    d0: data.length,
  });
}
