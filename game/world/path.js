// Shortest way round everything that stands about, on a grid.
// free(x, z): is there room to stand. S: half the width of the block. start: a spot in the open, [x, z]
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
export function makeRoute({ free, S, start }) {
  const C = 0.16, N = Math.ceil((S * 2) / C), cell = (v) => clamp(Math.floor((v + S) / C), 0, N - 1), mid = (i) => (i + 0.5) * C - S;
  const open = new Uint8Array(N * N), seen = new Uint8Array(N * N);
  function nearest(x, z) {
    let best = -1, bd = 1e9; for (let k = 0; k < N * N; k++) if (open[k] && seen[k]) { const d = Math.hypot(mid(k % N) - x, mid((k / N) | 0) - z); if (d < bd) { bd = d; best = k; } }
    return best;
  }
  // everything that can be reached from the start
  function refresh() { for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) open[j * N + i] = free(mid(i), mid(j)) ? 1 : 0; seen.fill(0); const q = [cell(start[1]) * N + cell(start[0])]; seen[q[0]] = 1; while (q.length) { const k = q.pop(), i = k % N; for (const n of [i ? k - 1 : -1, i < N - 1 ? k + 1 : -1, k - N, k + N]) if (n >= 0 && n < N * N && open[n] && !seen[n]) { seen[n] = 1; q.push(n); } } }
  const clear = (a, b) => { const d = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.ceil(d / 0.06); for (let i = 1; i < n; i++) if (!free(a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n)) return false; return true; };
  function route(x0, z0, x1, z1) {
    const s = nearest(x0, z0), e = nearest(x1, z1); if (s < 0 || e < 0) return [];
    const g = new Float32Array(N * N).fill(1e9), from = new Int32Array(N * N).fill(-1), done = new Uint8Array(N * N), ei = e % N, ej = (e / N) | 0, est = (k) => Math.hypot(k % N - ei, ((k / N) | 0) - ej);
    g[s] = 0; const heap = [[est(s), s]];
    while (heap.length) {
      let m = 0; for (let i = 1; i < heap.length; i++) if (heap[i][0] < heap[m][0]) m = i;
      const k = heap[m][1]; heap[m] = heap[heap.length - 1]; heap.pop();
      if (k === e) break; if (done[k]) continue; done[k] = 1;
      const i = k % N, j = (k / N) | 0;
      for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
        const a = i + di, b = j + dj; if ((!di && !dj) || a < 0 || b < 0 || a >= N || b >= N) continue;
        const n = b * N + a; if (!open[n] || done[n] || (di && dj && !(open[j * N + a] && open[b * N + i]))) continue;
        const c = g[k] + Math.hypot(di, dj); if (c < g[n]) { g[n] = c; from[n] = k; heap.push([c + est(n), n]); }
      }
    }
    const p = []; for (let k = e; k >= 0; k = from[k]) p.unshift([mid(k % N), mid((k / N) | 0)]);
    const out = [[x0, z0]]; let i = 0; // pull the string tight
    while (i < p.length - 1) { let j = p.length - 1; while (j > i + 1 && !clear(p[i], p[j])) j--; out.push(p[j]); i = j; }
    return out.slice(1);
  }
  refresh(); // again whenever something has been put up or taken away
  return Object.assign(route, { refresh, reaches(x, z) { const k = nearest(x, z); return k >= 0 && free(x, z) && Math.hypot(mid(k % N) - x, mid((k / N) | 0) - z) < 0.24; } });
}
