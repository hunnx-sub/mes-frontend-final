async function fetchJson(url, { timeoutMs = 4000 } = {}) {
  const controller = new AbortController();
  const t = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const res = await fetch(url, {
      method: "GET",
      headers: { Accept: "application/json" },
      signal: controller.signal,
    });

    if (!res.ok) {
      const text = await res.text().catch(() => "");
      throw new Error(`HTTP ${res.status} ${res.statusText} ${text}`);
    }
    return await res.json();
  } finally {
    clearTimeout(t);
  }
}

export const api = {
  latestSensor: () => fetchJson("/api/dashboard/sensor"),
  summary: () => fetchJson("/api/dashboard/summary"),
  defectRate: () => fetchJson("/api/dashboard/defectRate"),
  productionChart: () => fetchJson("/api/dashboard/chart"),
};
