/* Original falling-block engine. This is the background diversion, not AtomBrix gameplay.
   Pure JavaScript: no DOM, timers, network, persistence or third-party game code. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.AtomBrixEngine = api;
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';
  const SHAPES = Object.freeze({
    I: [[1,1,1,1]], O: [[1,1],[1,1]], T: [[0,1,0],[1,1,1]],
    J: [[1,0,0],[1,1,1]], L: [[0,0,1],[1,1,1]],
    S: [[0,1,1],[1,1,0]], Z: [[1,1,0],[0,1,1]]
  });
  const TYPES = Object.keys(SHAPES);
  const copyMatrix = m => m.map(row => row.slice());
  const rotateMatrix = m => m[0].map((_, x) => m.map(row => row[x]).reverse());

  class BlockEngine {
    constructor(options = {}) {
      this.cols = options.columns || 10;
      this.rows = options.rows || 12;
      if (this.cols < 4 || this.rows < 6) throw new RangeError('The board must be at least 4 × 6.');
      this.random = options.random || Math.random;
      this.manualFallMs = options.manualFallMs || 680;
      this.autoFallMs = options.autoFallMs || 48;
      this.clearMs = options.clearMs || 460;
      this.board = this.emptyBoard();
      this.bag = [];
      this.mode = 'auto';
      this.paused = false;
      this.phase = 'falling';
      this.active = null;
      this.autoTarget = null;
      this.fallClock = 0;
      this.actionClock = 0;
      this.lockClock = 0;
      this.lockResets = 0;
      this.clearClock = 0;
      this.clearRows = [];
      this.resetReason = '';
      this.events = [];
      this.piecesPlaced = 0;
      this.resets = 0;
      this.rowResets = 0;
      this.serial = 0;
      this.spawn();
    }
    emptyBoard() { return Array.from({length:this.rows}, () => Array(this.cols).fill('')); }
    nextType() {
      if (!this.bag.length) {
        this.bag = TYPES.slice();
        for (let i = this.bag.length - 1; i > 0; i--) {
          const j = Math.min(i, Math.floor(this.random() * (i + 1)));
          [this.bag[i], this.bag[j]] = [this.bag[j], this.bag[i]];
        }
      }
      return this.bag.pop();
    }
    collides(matrix, x, y, board = this.board) {
      for (let r = 0; r < matrix.length; r++) {
        for (let c = 0; c < matrix[r].length; c++) {
          if (!matrix[r][c]) continue;
          const bx = x + c, by = y + r;
          if (bx < 0 || bx >= this.cols || by >= this.rows) return true;
          if (by >= 0 && board[by][bx]) return true;
        }
      }
      return false;
    }
    spawn() {
      const type = this.nextType(), matrix = copyMatrix(SHAPES[type]);
      this.active = { type, matrix, x:Math.floor((this.cols - matrix[0].length) / 2), y:-matrix.length, id:++this.serial };
      this.phase = 'falling';
      this.fallClock = this.actionClock = this.lockClock = this.lockResets = 0;
      this.autoTarget = null;
      if (this.mode === 'auto') this.planAuto();
    }
    setMode(mode) {
      if (mode !== 'auto' && mode !== 'manual') throw new TypeError('Unknown game mode.');
      this.mode = mode;
      this.fallClock = this.actionClock = this.lockClock = this.lockResets = 0;
      if (mode === 'auto' && this.active) this.planAuto();
      else this.autoTarget = null;
    }
    move(dx, dy = 0) {
      if (this.paused || this.phase !== 'falling' || !this.active) return false;
      const a = this.active;
      if (this.collides(a.matrix, a.x + dx, a.y + dy)) return false;
      a.x += dx; a.y += dy;
      if (dx && this.lockResets < 12) { this.lockClock = 0; this.lockResets++; }
      return true;
    }
    rotationResult(matrix, x, y) {
      const rotated = rotateMatrix(matrix);
      for (const offset of [0, -1, 1, -2, 2, -3, 3]) {
        if (!this.collides(rotated, x + offset, y)) return {matrix:rotated, x:x + offset};
      }
      return null;
    }
    rotate() {
      if (this.paused || this.phase !== 'falling' || !this.active) return false;
      const result = this.rotationResult(this.active.matrix, this.active.x, this.active.y);
      if (!result) return false;
      this.active.matrix = result.matrix; this.active.x = result.x;
      if (this.lockResets < 12) { this.lockClock = 0; this.lockResets++; }
      return true;
    }
    landingY(matrix = this.active?.matrix, x = this.active?.x, from = this.active?.y) {
      if (!matrix) return 0;
      let y = from;
      while (!this.collides(matrix, x, y + 1)) y++;
      return y;
    }
    hardDrop() {
      if (this.paused || this.phase !== 'falling' || !this.active) return false;
      this.active.y = this.landingY();
      this.lock();
      return true;
    }
    lock() {
      if (!this.active) return;
      const a = this.active;
      for (let r = 0; r < a.matrix.length; r++) {
        for (let c = 0; c < a.matrix[r].length; c++) {
          if (a.matrix[r][c] && a.y + r < 0) { this.beginReset('overflow'); return; }
        }
      }
      // Reject a tall autoplay placement before drawing it into the low background stack.
      if (this.mode === 'auto') {
        for (let r = 0; r < a.matrix.length; r++) {
          if (a.matrix[r].some(Boolean) && a.y + r < this.rows - 5) {
            this.beginReset('safety'); return;
          }
        }
      }
      for (let r = 0; r < a.matrix.length; r++) {
        for (let c = 0; c < a.matrix[r].length; c++) {
          if (a.matrix[r][c]) this.board[a.y + r][a.x + c] = a.type;
        }
      }
      this.piecesPlaced++;
      this.events.push({type:'lock'});
      const full = this.board.map((row, index) => row.every(Boolean) ? index : -1).filter(index => index >= 0);
      if (full.length) { this.beginReset('row', full); return; }
      const top = this.board.findIndex(row => row.some(Boolean));
      // Autoplay stays a low, decorative stack. Manual play resets before overflow.
      const limit = this.mode === 'auto' ? Math.max(2, this.rows - 5) : 2;
      if (top >= 0 && top <= limit) { this.beginReset('safety'); return; }
      this.spawn();
    }
    beginReset(reason, fullRows = []) {
      this.phase = 'clearing';
      this.clearClock = 0;
      this.clearRows = fullRows;
      this.resetReason = reason;
      this.active = null;
      this.autoTarget = null;
      this.resets++;
      if (reason === 'row') this.rowResets++;
      this.events.push({type:'reset', reason});
    }
    tick(milliseconds) {
      if (this.paused || !Number.isFinite(milliseconds) || milliseconds <= 0) return;
      const dt = Math.min(milliseconds, 100);
      if (this.phase === 'clearing') {
        this.clearClock += dt;
        if (this.clearClock >= this.clearMs) {
          // Every completed row clears the ENTIRE board, not just that row.
          this.board = this.emptyBoard();
          this.clearRows = [];
          this.spawn();
        }
        return;
      }
      if (!this.active) return;
      if (this.mode === 'auto') {
        if (!this.autoTarget) this.planAuto();
        this.actionClock += dt;
        let aligning = this.autoTarget && (this.autoTarget.rotations > 0 || this.active.x !== this.autoTarget.x);
        if (aligning) {
          if (this.actionClock >= 72) {
            this.actionClock = 0;
            if (this.autoTarget.rotations > 0) {
              if (this.rotate()) this.autoTarget.rotations--;
              else this.autoTarget = {x:this.active.x, rotations:0};
            } else if (!this.move(Math.sign(this.autoTarget.x - this.active.x), 0)) {
              this.autoTarget = {x:this.active.x, rotations:0};
            }
          }
          return;
        }
      }
      this.fallClock += dt;
      const interval = this.mode === 'auto' ? this.autoFallMs : this.manualFallMs;
      while (this.fallClock >= interval && this.active && this.phase === 'falling') {
        this.fallClock -= interval;
        if (!this.move(0, 1)) {
          if (this.mode === 'auto') { this.lock(); return; }
          break;
        }
      }
      if (this.mode === 'manual' && this.active) {
        if (this.collides(this.active.matrix, this.active.x, this.active.y + 1)) {
          this.lockClock += dt;
          if (this.lockClock >= 350) this.lock();
        } else this.lockClock = 0;
      }
    }
    evaluate(matrix, x, y) {
      const board = this.board.map(row => row.slice());
      for (let r = 0; r < matrix.length; r++) {
        for (let c = 0; c < matrix[r].length; c++) {
          if (!matrix[r][c]) continue;
          if (y + r < 0) return -Infinity;
          board[y + r][x + c] = 'T';
        }
      }
      const lines = board.filter(row => row.every(Boolean)).length;
      if (lines) return 10000 + lines * 100;
      let holes = 0, totalHeight = 0, bumpiness = 0, highest = 0, previous = 0;
      for (let c = 0; c < this.cols; c++) {
        let first = -1;
        for (let r = 0; r < this.rows; r++) {
          if (board[r][c] && first === -1) first = r;
          if (!board[r][c] && first !== -1) holes++;
        }
        const height = first < 0 ? 0 : this.rows - first;
        totalHeight += height; highest = Math.max(highest, height);
        if (c) bumpiness += Math.abs(height - previous);
        previous = height;
      }
      return -(holes * 78 + totalHeight * 2.5 + highest * 8 + bumpiness * 3) - Math.abs(x - (this.cols / 2)) * .01;
    }
    planAuto() {
      if (!this.active) return;
      const a = this.active;
      let matrix = copyMatrix(a.matrix), rotatedX = a.x, best = null;
      const seen = new Set();
      for (let rotation = 0; rotation < 4; rotation++) {
        if (rotation) {
          const result = this.rotationResult(matrix, rotatedX, a.y);
          if (!result) break;
          matrix = result.matrix; rotatedX = result.x;
        }
        const key = JSON.stringify(matrix);
        if (seen.has(key)) continue;
        seen.add(key);
        for (let x = 0; x <= this.cols - matrix[0].length; x++) {
          // Only plan reachable placements, including a handoff midway through a fall.
          let reachable = true;
          const step = Math.sign(x - rotatedX);
          for (let px = rotatedX; ; px += step) {
            if (this.collides(matrix, px, a.y)) { reachable = false; break; }
            if (px === x) break;
          }
          if (!reachable) continue;
          const y = this.landingY(matrix, x, a.y);
          const score = this.evaluate(matrix, x, y) - rotation * .005;
          if (!best || score > best.score) best = {x, rotations:rotation, score};
        }
      }
      this.autoTarget = best || {x:a.x, rotations:0};
    }
    drainEvents() { const events = this.events; this.events = []; return events; }
    snapshot() {
      return {
        cols:this.cols, rows:this.rows, board:this.board.map(r => r.slice()),
        active:this.active ? {...this.active, matrix:copyMatrix(this.active.matrix)} : null,
        mode:this.mode, paused:this.paused, phase:this.phase, piecesPlaced:this.piecesPlaced,
        resets:this.resets, rowResets:this.rowResets, resetReason:this.resetReason
      };
    }
  }
  return {BlockEngine, SHAPES, rotateMatrix};
}));
