/* Reglas puras del juego: sin DOM ni dibujo, comprobables en Node. */
(function (root) {
  const DIRS = {
    up: { x: 0, y: -1 }, down: { x: 0, y: 1 },
    left: { x: -1, y: 0 }, right: { x: 1, y: 0 }
  };
  const OPPOSITE = { up: 'down', down: 'up', left: 'right', right: 'left' };
  const DEFAULTS = { BASE_SPEED: 7, SPEED_STEP: 0.65, MAX_SPEED: 14.5, APPLES_PER_LEVEL: 5, POINTS: 10 };

  class Game {
    constructor(cols, rows, rng = Math.random, cfg = (root.SNK && root.SNK.CONFIG) || DEFAULTS) {
      this.cols = cols;
      this.rows = rows;
      this.rng = rng;
      this.cfg = cfg;
      const y = Math.floor(rows / 2);
      const x = Math.max(3, Math.floor(cols * 0.3));
      this.snake = [0, 1, 2, 3].map(i => ({ x: x - i, y }));
      this.prev = this.snake.map(p => ({ ...p }));
      this.dir = 'right';
      this.queue = [];
      this.score = 0;
      this.apples = 0;
      this.alive = true;
      this.won = false;
      this.apple = this.spawnApple();
    }

    get level() { return 1 + Math.floor(this.apples / this.cfg.APPLES_PER_LEVEL); }
    get speed() { return Math.min(this.cfg.MAX_SPEED, this.cfg.BASE_SPEED + (this.level - 1) * this.cfg.SPEED_STEP); }
    /** Duración de un paso en milisegundos. */
    get interval() { return 1000 / this.speed; }

    /** Encola un giro. Rechaza repeticiones y giros de 180 grados. */
    turn(dir) {
      if (!DIRS[dir] || !this.alive || this.won) return false;
      const last = this.queue.length ? this.queue[this.queue.length - 1] : this.dir;
      if (dir === last || dir === OPPOSITE[last] || this.queue.length >= 3) return false;
      this.queue.push(dir);
      return true;
    }

    /** Posiciones libres para la manzana (nunca sobre la serpiente). */
    spawnApple() {
      const used = new Set(this.snake.map(p => p.y * this.cols + p.x));
      const free = [];
      for (let i = 0; i < this.cols * this.rows; i++) if (!used.has(i)) free.push(i);
      if (!free.length) return null;
      const i = free[Math.floor(this.rng() * free.length)];
      return { x: i % this.cols, y: Math.floor(i / this.cols) };
    }

    /** ¿Chocaría la cabeza al entrar en la casilla? Devuelve 'wall', 'self' o null. */
    collision(x, y) {
      if (x < 0 || y < 0 || x >= this.cols || y >= this.rows) return 'wall';
      const eats = this.apple && this.apple.x === x && this.apple.y === y;
      // La cola se aparta en este mismo paso, salvo que la serpiente crezca.
      const len = this.snake.length - (eats ? 0 : 1);
      for (let i = 0; i < len; i++) {
        if (this.snake[i].x === x && this.snake[i].y === y) return 'self';
      }
      return null;
    }

    step() {
      if (!this.alive || this.won) return { type: 'none' };
      if (this.queue.length) this.dir = this.queue.shift();
      const d = DIRS[this.dir];
      const head = { x: this.snake[0].x + d.x, y: this.snake[0].y + d.y };
      const cause = this.collision(head.x, head.y);
      if (cause) {
        this.alive = false;
        return { type: 'die', cause };
      }
      this.prev = this.snake.map(p => ({ ...p }));
      this.snake.unshift(head);
      if (this.apple && head.x === this.apple.x && head.y === this.apple.y) {
        const at = this.apple;
        const oldLevel = this.level;
        this.apples++;
        this.score += this.cfg.POINTS;
        this.apple = this.spawnApple();
        if (!this.apple) this.won = true;
        return { type: 'eat', at, levelUp: this.level > oldLevel, won: this.won };
      }
      this.snake.pop();
      return { type: 'move' };
    }
  }

  const api = { Game, DIRS, OPPOSITE };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else Object.assign(root.SNK, api);
})(typeof window !== 'undefined' ? window : globalThis);
