import * as d3 from "d3";

const RING_COLORS = ["#94efb5", "#fba4a4"];
const LABEL_COLOR = "#0f172a";

const d3State = {
  el: null,
  svg: null,
  g: null,
  label: null,
  ro: null,
  data: null,
};

export function initD3Sunburst() {
  const el = document.querySelector("#d3SunburstChart");
  if (!el || d3State.svg) return;

  d3State.el = el;
  d3State.svg = d3.select(el).append("svg");
  d3State.g = d3State.svg.append("g").attr("class", "sunburst");
  d3State.label = d3State.g
    .append("text")
    .attr("text-anchor", "middle")
    .attr("fill", LABEL_COLOR)
    .attr("font-size", 12);

  d3State.ro = new ResizeObserver(() => render());
  d3State.ro.observe(el);
  render();
}

export function updateD3Sunburst(summary) {
  if (!d3State.svg) initD3Sunburst();
  if (!d3State.el) return;

  const total = toNumber(summary?.todayProduction);
  const defectRate = toNumber(summary?.defectRate);
  const totalSafe = Math.max(0, total ?? 0);
  const defectSafe = Math.max(
    0,
    totalSafe * (Number.isFinite(defectRate) ? defectRate / 100 : 0)
  );
  const goodSafe = Math.max(0, totalSafe - defectSafe);

  d3State.data = {
    name: "total",
    children: [
      { name: "Good", value: goodSafe },
      { name: "Defect", value: defectSafe },
    ],
  };

  render();
}

function render() {
  if (!d3State.el || !d3State.svg || !d3State.g) return;

  const rect = d3State.el.getBoundingClientRect();
  const width = Math.max(0, rect.width);
  const height = Math.max(0, rect.height);
  if (!width || !height) return;

  d3State.svg.attr("width", width).attr("height", height);
  const radius = Math.min(width, height) / 2 - 6;
  d3State.g.attr("transform", `translate(${width / 2},${height / 2})`);

  const data = d3State.data ?? {
    name: "total",
    children: [
      { name: "Good", value: 0 },
      { name: "Defect", value: 0 },
    ],
  };

  const root = d3
    .hierarchy(data)
    .sum((d) => d.value)
    .sort((a, b) => b.value - a.value);

  d3.partition().size([2 * Math.PI, radius])(root);

  const arc = d3
    .arc()
    .startAngle((d) => d.x0)
    .endAngle((d) => d.x1)
    .innerRadius((d) => d.y0)
    .outerRadius((d) => d.y1);

  const arcs = d3State.g
    .selectAll("path.arc")
    .data(root.descendants().filter((d) => d.depth === 1), (d) => d.data.name);

  arcs
    .join(
      (enter) =>
        enter
          .append("path")
          .attr("class", "arc")
          .attr("fill", (d, i) => RING_COLORS[i % RING_COLORS.length])
          .attr("d", arc),
      (update) => update.attr("d", arc)
    );

  const totalValue = root.value ?? 0;
  d3State.label.text(
    totalValue > 0 ? `Total ${Math.round(totalValue)} pcs` : "No data"
  );
}

function toNumber(v) {
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}
