/* Metros e segundos. A posição do jogador é o centro dos pés.
   O eixo Z não participa da simulação. */
const FASE = {
  fim: 94,
  velocidade: 6.35,
  gravidade: 25,
  impulso: 10.45,
  quedaPlanando: 1.95,
  chao: [
    [-8, 14],
    [17, 32],
    [39.8, 54],
    [57.5, 72],
    [80.6, 101],
  ],
  // Extremos em X, altura da superfície, formato.
  blocos: [
    [8.55, 11.35, 1.05, 'carvalho'],
    [18.8, 21.4, 0.93, 'carrinho'],
    [23.1, 26, 1.62, 'branco'],
    [28.8, 32, 1.08, 'cinza'],
    [45, 47.4, 1.12, 'carvalho'],
    [48.6, 51.3, 1.88, 'branco'],
    [60.4, 63, 0.96, 'carrinho'],
    [65, 67.6, 1.47, 'cinza'],
    [69.4, 72, 1.1, 'carvalho'],
    [85.4, 88.5, 1.16, 'branco'],
  ],
  trenas: [
    [6.15, 7.94, 0],
    [23.55, 25.5, 1.62],
    [41.2, 44.3, 0],
    [49, 50.9, 1.88],
    [58.52, 59.94, 0],
    [66, 67.1, 1.47],
    [81.5, 84.9, 0],
    [89.5, 92, 0],
  ],
  boletos: [
    [12.49, 2.35],
    [27.4, 2.35],
    [46.6, 3.05],
    [52.36, 2.63],
    [64, 2.58],
    [86.5, 3.08],
  ],
  notas: [
    [3.25, 1.04],
    [4.48, 1.4],
    [5.71, 1.72],
    [7.4, 2.18],
    [9, 2.42],
    [10.55, 2.15],
    [14.6, 1.7],
    [15.9, 2.1],
    [17.2, 1.7],
    [19.21, 2.39],
    [22.2, 2.91],
    [24, 3.2],
    [29.4, 2.1],
    [31, 2.23],
    [33, 3.1],
    [34.7, 3.65],
    [36.4, 3.23],
    [38.1, 2.72],
    [39.8, 2.05],
    [42, 1.15],
    [44.1, 2.03],
    [45.8, 2.6],
    [49, 3.38],
    [51, 3],
    [54.5, 2],
    [56.2, 2.34],
    [57.9, 1.87],
    [61.1, 2.24],
    [62.5, 2.24],
    [65.5, 2.78],
    [67.2, 2.85],
    [70.8, 2.28],
    [72.9, 3.14],
    [74.5, 3.64],
    [76.1, 3.26],
    [77.7, 2.77],
    [79.3, 2.21],
    [81, 1.56],
    [84, 1.6],
    [86, 2.68],
    [88, 2.59],
    [90, 2],
    [92, 1.25],
  ],
  controles: [
    [20.49, 1.89],
    [46.81, 2.02],
    [70, 2.04],
    [87.65, 2.15],
  ],
};

const TRENA = { aviso: 0.48, avanco: 0.19, espera: 0.31, recuo: 0.29, alcance: 2.42 };
class Partida {
  constructor(emit = () => {}) {
    this.emit = emit;
    this.pisos = [...FASE.chao.map(([a, b]) => [a, b, 0, 'chao']), ...FASE.blocos];
    this.inimigos = [
      ...FASE.trenas.map(([a, b, h]) => ({
        tipo: 'trena',
        a,
        b,
        h,
        x: a,
        y: h + 0.386,
        w: 0.36,
        r: 0.38,
      })),
      ...FASE.boletos.map(([x, h]) => ({ tipo: 'boleto', x, h, y: h, w: 0.31, r: 0.43 })),
    ];
    this.itens = [
      ...FASE.notas.map(([x, y]) => ({ x, y, tipo: 'nota' })),
      ...FASE.controles.map(([x, y]) => ({ x, y, tipo: 'controle' })),
    ];
    this.reiniciar();
  }
  reiniciar() {
    this.p = { x: 1.25, y: 0, z: 0, vx: 0, vy: 0, lado: 1, noChao: true, planando: false, inv: 0 };
    this.limite = 5000;
    this.gastos = 0;
    this.estado = 'jogo';
    this.tempo = 0;
    this.coyote = 0.1;
    this.buffer = 0;
    this.seguro = [1.25, 0];
    this.trava = 0;
    for (const e of this.inimigos)
      Object.assign(e, { morto: false, fita: 0, lado: -1, ataque: null, pronto: 0 });
    for (const i of this.itens) i.pego = false;
    this.atualizarInimigos();
  }
  medir(e) {
    const { aviso, avanco, espera, recuo, alcance } = TRENA;
    const dx = this.p.x - e.x;
    if (e.ataque === null) {
      e.lado = Math.sign(dx) || e.lado;
      if (this.tempo < e.pronto || Math.abs(dx) > 4.45 || this.p.y > e.h + 1.21 || this.p.y + 1.69 < e.h)
        return;
      e.ataque = this.tempo;
    }
    const t = this.tempo - e.ataque - aviso;
    const fim = avanco + espera + recuo;
    let max = alcance;
    for (const [a, b, y] of this.pisos) {
      if (y <= e.h) continue;
      const d = e.lado > 0 ? a - e.x : e.x - b;
      if (d > 0) max = Math.min(max, Math.max(0, d - 0.42));
    }
    e.fita = max * Math.max(0, Math.min(1, t / avanco, (fim - t) / recuo));
    if (t >= fim) {
      e.ataque = null;
      e.pronto = this.tempo + 1.35;
    }
  }
  atualizarInimigos() {
    this.inimigos.forEach((e, i) => {
      if (e.morto) return;
      if (e.tipo === 'trena') {
        e.x = e.a + (e.b - e.a) * (0.5 + 0.5 * Math.sin((this.tempo * 2.65) / (e.b - e.a) + i + 0.3));
        this.medir(e);
      } else e.y = e.h + Math.sin(this.tempo * 2.45 + i) * 1.16;
    });
  }
  dano(queda = false, origem = 0) {
    const p = this.p;
    if (!queda && p.inv > 0) return;
    const protegido = p.inv > 0;
    if (queda) {
      [p.x, p.y] = this.seguro;
      p.vx = p.vy = 0;
      p.noChao = true;
      p.planando = false;
      this.coyote = 0.1;
      this.buffer = 0;
    } else {
      p.vx = p.x > origem ? 2.6 : -2.6;
      p.vy = 3.86;
      p.noChao = false;
    }
    if (queda && protegido) {
      this.trava = 0.12;
      return;
    }
    this.trava = queda ? 0.18 : 0.105;
    p.inv = 1.75;
    this.limite = Math.max(0, this.limite - 1000);
    this.emit('dano', p.x, p.y + 1.45);
    if (this.limite === 0) {
      this.estado = 'perdeu';
      this.emit('perdeu');
    }
  }
  passo(dt, { direcao = 0, pulo = false, planar = false } = {}) {
    if (this.estado !== 'jogo') return;
    const p = this.p,
      w = 0.235,
      h = 1.69;
    this.tempo += dt;
    this.atualizarInimigos();
    p.inv = Math.max(0, p.inv - dt);
    this.trava = Math.max(0, this.trava - dt);
    this.coyote = p.noChao ? 0.105 : Math.max(0, this.coyote - dt);
    this.buffer = pulo ? 0.145 : Math.max(0, this.buffer - dt);
    if (!this.trava) {
      const accel = (p.noChao ? 49 : 32) * dt;
      p.vx += Math.max(-accel, Math.min(accel, direcao * FASE.velocidade - p.vx));
      if (direcao) p.lado = direcao;
      if (this.buffer > 0 && this.coyote > 0) {
        p.vy = FASE.impulso;
        p.noChao = false;
        this.buffer = this.coyote = 0;
        this.emit('pulo', p.x, p.y);
      }
    }
    // AABB separada nos dois eixos. A velocidade máxima por passo é menor que o menor obstáculo.
    let nx = p.x + dt * p.vx;
    for (const [a, b, top, tipo] of this.pisos) {
      if (tipo === 'teclado') continue; // Plataforma atravessável por baixo.
      if (p.y >= top - 0.0001 || p.y + h < -3) continue;
      if (p.x + w <= a + 0.0001 && nx + w > a) {
        nx = a - w;
        p.vx = 0;
      }
      if (p.x - w >= b - 0.0001 && nx - w < b) {
        nx = b + w;
        p.vx = 0;
      }
    }
    p.x = Math.max(-1, Math.min(FASE.fim + 1, nx));
    const abrir = planar && !p.noChao && p.vy <= 0 && !this.trava;
    if (abrir && !p.planando) this.emit('abrir', p.x, p.y);
    p.planando = !!abrir;
    p.vy = Math.max(abrir ? -FASE.quedaPlanando : -19, p.vy - dt * FASE.gravidade * (abrir ? 0.27 : 1));
    const anterior = p.y,
      vel = p.vy;
    p.y += dt * p.vy;
    p.noChao = false;
    for (const [a, b, top] of this.pisos) {
      if (p.x + w <= a + 0.00001 || p.x - w >= b - 0.00001) continue;
      if (anterior >= top - 0.0001 && p.y <= top && vel <= 0) {
        p.y = top;
        p.vy = 0;
        p.planando = false;
        p.noChao = true;
        if (vel < -4) this.emit('pouso', p.x, p.y);
        if (
          p.x > a + 0.45 &&
          p.x < b - 0.45 &&
          !this.inimigos.some((e) => !e.morto && Math.abs(e.x - p.x) < 0.78 && Math.abs(e.y - p.y) < 1.82)
        ) {
          this.seguro = [p.x, top];
        }
      }
    }
    if (p.y < -2.9) {
      this.dano(true);
      return;
    }
    for (const i of this.itens) {
      if (i.pego || Math.abs(p.x - i.x) > 0.63 || i.y < p.y - 0.24 || i.y > p.y + h + 0.24) continue;
      if (i.tipo === 'nota') this.gastos += 100;
      else if (this.limite < 5000) this.limite += 1000;
      else continue;
      i.pego = true;
      this.emit(i.tipo, i.x, i.y);
    }
    for (const e of this.inimigos) {
      if (e.morto || Math.abs(e.x - p.x) >= w + e.w || p.y >= e.y + e.r || p.y + h <= e.y - e.r) continue;
      if (vel < 0 && anterior >= e.y + e.r - 0.145) {
        e.morto = true;
        p.y = e.y + e.r;
        p.vy = 7.6;
        p.noChao = p.planando = false;
        this.coyote = 0;
        this.emit('stomp', e.x, e.y);
      } else if (!p.inv) {
        this.dano(false, e.x);
        break;
      }
    }
    // A fita só machuca enquanto está estendida. O pisão na caixa tem prioridade.
    for (const e of this.inimigos) {
      if (e.morto || !e.fita || p.inv) continue;
      const d = (p.x - e.x) * e.lado;
      if (d >= e.w && d < 0.42 + e.fita + w && p.y < e.h + 0.244 && p.y + h > e.h + 0.035) {
        this.dano(false, e.x);
        break;
      }
    }
    if (p.x >= FASE.fim && this.limite && p.noChao) {
      this.estado = 'venceu';
      this.emit('venceu');
    }
  }
}
if (typeof module !== 'undefined') module.exports = { FASE, Partida };
