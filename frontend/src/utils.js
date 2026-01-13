export function computeCumulative(rows) {
  // rows: [[timeStr, count], ...]
  let acc = 0;
  return rows.map(([t, c]) => {
    acc += Number(c ?? 0);
    return [t, acc];
  });
}

export function computeRollingAverage(rows, windowSize = 3) {
  const w = Math.max(1, Math.floor(windowSize));
  const out = [];
  for (let i = 0; i < rows.length; i++) {
    let sum = 0;
    let cnt = 0;
    for (let j = Math.max(0, i - w + 1); j <= i; j++) {
      sum += Number(rows[j][1] ?? 0);
      cnt += 1;
    }
    out.push([rows[i][0], cnt ? sum / cnt : 0]);
  }
  return out;
}
