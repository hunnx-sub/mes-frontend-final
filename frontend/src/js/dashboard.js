async function fetchJson(url) {
  const res = await fetch(url, { headers: { Accept: "application/json" } });
  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(`HTTP ${res.status} ${res.statusText} - ${text}`);
  }
  return res.json();
}

function pretty(obj) {
  return JSON.stringify(obj, null, 2);
}

async function main() {
  const sensorEl = document.querySelector("#sensor");
  const summaryEl = document.querySelector("#summary");
  const chartEl = document.querySelector("#chart");

  try {
    const [sensor, summary, chart] = await Promise.all([
      fetchJson("/api/dashboard/sensor"),
      fetchJson("/api/dashboard/summary"),
      fetchJson("/api/dashboard/chart"),
    ]);

    sensorEl.textContent = pretty(sensor);
    summaryEl.textContent = pretty(summary);
    chartEl.textContent = pretty(chart);
  } catch (e) {
    const msg = `Error: ${e.message}`;
    sensorEl.textContent = msg;
    summaryEl.textContent = msg;
    chartEl.textContent = msg;
    console.error(e);
  }
}

main();
