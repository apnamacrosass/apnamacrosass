// Solves A·x = b for a matrix with only a few entries per row, as circuits have them. The order of elimination is
// worked out once for the pattern of the circuit. After that a factorisation is one run over typed arrays and
// needs no new memory.
export class Sparse {
  // size = number of unknowns, entries = [row, column] of everything that can be different from zero (size itself
  // stands for ground and is ignored), first = pivots [row, column] that have to come first, in this order.
  constructor(size, entries, first = []) {
    const n = this.size = size, full = new Uint8Array(n * n), rows = new Int32Array(n), cols = new Int32Array(n), own = [];
    const put = (r, c) => { if (full[r * n + c]) return false; full[r * n + c] = 1; rows[r]++; cols[c]++; return true; };
    for (const [r, c] of entries) if (r < n && c < n && put(r, c)) own.push([r, c]);

    // Always take the unknown that creates the fewest new entries (minimum degree)
    const rowDone = new Uint8Array(n), colDone = new Uint8Array(n), order = [];
    for (let k = 0; k < n; k++) {
      let r = -1, c = -1;
      if (k < first.length) [r, c] = first[k];
      else for (let j = 0, best = Infinity; j < n; j++) if (!rowDone[j] && !colDone[j] && full[j * n + j]) { const cost = (rows[j] - 1) * (cols[j] - 1); if (cost < best) { best = cost; r = c = j; } }
      rowDone[r] = colDone[c] = 1;
      const right = [], below = [];
      for (let j = 0; j < n; j++) { if (!colDone[j] && full[r * n + j]) { right.push(j); cols[j]--; } if (!rowDone[j] && full[j * n + c]) { below.push(j); rows[j]--; } }
      for (const i of below) for (const j of right) put(i, j);
      order.push({ r, c, right, below });
    }

    // One after the other for every pivot: the pivot, the rest of its row, the rest of its column
    const place = new Int32Array(n * n).fill(-1); let p = 0, moves = 0;
    this.row = new Int32Array(n); this.col = new Int32Array(n); this.start = new Int32Array(n + 1); this.middle = new Int32Array(n); this.inverse = new Float64Array(n);
    order.forEach(({ r, c, right, below }, k) => {
      this.row[k] = r; this.col[k] = c; this.start[k] = p; place[r * n + c] = p++;
      for (const j of right) place[r * n + j] = p++;
      this.middle[k] = p; for (const i of below) place[i * n + c] = p++;
      moves += right.length * below.length;
    });
    this.start[n] = this.length = p; this.place = place;
    this.line = new Int32Array(p); this.target = new Int32Array(moves); let m = 0;
    order.forEach(({ right, below }, k) => {
      let q = this.start[k] + 1; for (const j of right) this.line[q++] = j; for (const i of below) this.line[q++] = i;
      for (const i of below) for (const j of right) this.target[m++] = place[i * n + j];
    });
    this.a = new Float64Array(p + 1);                             // the last place collects what belongs to ground
    this.entries = own.length; this.er = Int32Array.from(own, e => e[0]); this.ec = Int32Array.from(own, e => e[1]); this.ep = Int32Array.from(own, e => place[e[0] * n + e[1]]);
    // Is the permutation from rows to columns even or odd? Needed for the sign of the determinant.
    const to = new Int32Array(n), seen = new Uint8Array(n); let odd = n; order.forEach(({ r, c }) => { to[r] = c; });
    for (let k = 0; k < n; k++) if (!seen[k]) { odd--; for (let j = k; !seen[j]; j = to[j]) seen[j] = 1; }
    this.parity = odd % 2 ? -1 : 1; this.work = moves + p;
  }

  at(r, c) { return r < this.size && c < this.size ? this.place[r * this.size + c] : this.length; }

  // Factorises the values in a. Returns the sign of the determinant, 0 when the matrix cannot be used.
  factor() {
    const { size, a, start, middle, target, inverse } = this; let sign = this.parity, t = 0;
    for (let k = 0; k < size; k++) {
      const s = start[k], m = middle[k], e = start[k + 1], pivot = a[s];
      if (pivot < 0) sign = -sign; else if (!(pivot > 0)) return 0;
      const inv = 1 / pivot; if (!(inv < 1e200 && inv > -1e200)) return 0;
      inverse[k] = inv;
      for (let l = m; l < e; l++) { const f = a[l] *= inv; if (f === 0) t += m - s - 1; else for (let u = s + 1; u < m; u++) a[target[t++]] -= f * a[u]; }
    }
    return sign;
  }

  // b = right side by row (it is used up), the answer goes to x
  solve(b, x) {
    const { size, a, start, middle, line, row, col, inverse } = this;
    for (let k = 0; k < size; k++) { const y = b[row[k]]; if (y !== 0) for (let l = middle[k], e = start[k + 1]; l < e; l++) b[line[l]] -= a[l] * y; }
    for (let k = size - 1; k >= 0; k--) { let y = b[row[k]]; for (let u = start[k] + 1, m = middle[k]; u < m; u++) y -= a[u] * x[line[u]]; x[col[k]] = y * inverse[k]; }
  }

  // r = f − values·x : what is still wrong with x
  rest(values, x, f, r) {
    const { entries, er, ec, ep } = this;
    r.set(f); for (let e = 0; e < entries; e++) r[er[e]] -= values[ep[e]] * x[ec[e]];
  }
}
