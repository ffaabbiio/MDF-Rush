// Distâncias da pista em metros. O comprimento é comprimido na cena para dar tempo de reação.
const PISTA = {
  fim: 1000,
  escala: 0.355,
  inicio: 85,
  maxima: 140,
  turbo: 2.45,
  gravidade: 24,
  salto: 10.55,
  altura: 1.12,
  subida: 4.35,
  voo: 12.4,
  rampas: [165, 392, 649, 887],
  perigos: {
    cones: [63, 212, 354, 493, 730, 969],
    carro: [103, 267, 452, 536, 696, 807, 937],
    obras: [132, 322, 610, 769, 849],
    boleto: [242, 301, 477, 574, 746, 827, 983],
  },
  combustivel: [182.46, 372, 591, 807],
  cura: [119, 281, 436, 565, 741, 921],
};

class Corrida {
  constructor(emit, gastos = 0) {
    this.emit = emit;
    this.base = gastos;
    const u = PISTA.escala;
    this.rampas = PISTA.rampas.map((m) => ({ x: m * u, inicio: m * u - PISTA.subida }));
    this.perigos = [];
    this.itens = [];
    const item = (tipo, x, y) => this.itens.push({ tipo, x, y });
    for (const [tipo, lista] of Object.entries(PISTA.perigos)) {
      lista.forEach((m, i) => {
        const x = m * u;
        this.perigos.push({
          x,
          tipo,
          origem: x,
          altura: tipo === 'carro' ? 1.27 : 0.68,
          largura: tipo === 'carro' ? 1.42 : tipo === 'obras' ? 1.21 : 0.78,
          y: 0,
          indice: i,
        });
        if (tipo === 'boleto') return;
        for (let k = -2; k <= 2; k++)
          if (k !== 0 || !PISTA.combustivel.includes(m)) item('nota', x + 1.2 * k, 2.68 - 0.278 * k * k);
      });
    }
    for (const r of this.rampas) {
      this.perigos.push({ tipo: 'vao', x: r.x + 5.3, largura: 4.25, y: 0, altura: 0.05 });
      for (let k = 1; k <= 7; k++) {
        const t = k / 8;
        if (k !== 4 || r !== this.rampas[0]) item('nota', r.x + t * PISTA.voo, this.parabola(t) + 1.02);
      }
    }
    for (const m of PISTA.combustivel)
      item('turbo', m * u, m === 182.46 ? this.parabola(0.5) + 1 : m === 807 ? 2.64 : 1.12);
    for (const m of PISTA.cura) item('controle', m * u, [119, 565, 741].includes(m) ? 2.21 : 1.13);
    for (const m of [17, 21, 25, 29, 33, 83, 87, 91, 335, 339, 343, 524, 528, 532, 628, 632, 636])
      item('nota', m * u, 1.08);
    this.reiniciar();
  }
  reiniciar() {
    this.tempo = this.metros = this.estilo = this.ajuste = this.buffer = this.turbo = 0;
    this.naRampa = false;
    this.angulo = 0;
    this.kmh = PISTA.inicio;
    this.limite = 5000;
    this.gastos = this.base;
    this.estado = 'jogo';
    this.voo = null;
    this.manobra = 0;
    this.p = { x: 0, y: 0, z: 0, vy: 0, noChao: true, inv: 0 };
    for (const i of this.itens) i.pego = false;
    for (const e of this.perigos) {
      e.passou = false;
      if (e.origem) e.x = e.origem;
    }
    this.atualizarBoletos();
  }
  parabola(t) {
    return PISTA.altura * (1 - t) + 10.2 * t * (1 - t);
  }
  atualizarBoletos() {
    for (const e of this.perigos)
      if (e.tipo === 'boleto') {
        const a = this.tempo * 2.6 + e.indice * 1.76;
        e.y = 1.91 + 1.22 * Math.sin(a);
        e.x = e.origem + 1.22 * Math.cos(a * 0.71);
      }
  }
  dano() {
    const p = this.p;
    if (p.inv > 0 || this.turbo > 0) return;
    p.inv = 0.96;
    this.limite -= 1000;
    this.emit('dano', p.x, p.y + 1.1);
    if (this.limite <= 0) {
      this.estado = 'perdeu';
      this.emit('perdeu');
    }
  }
  pousar() {
    if (this.voo) this.emit('impacto', this.p.x, this.p.y);
    if (this.manobra >= 0.19) {
      this.estilo += 250;
      this.emit('estilo', this.p.x, this.p.y + 0.75);
    }
    this.voo = null;
    this.manobra = 0;
    this.p.noChao = true;
    this.p.vy = 0;
  }
  passo(dt, { direcao = 0, pulo = false } = {}) {
    if (this.estado !== 'jogo') return;
    const p = this.p;
    this.tempo += dt;
    p.inv = Math.max(0, p.inv - dt);
    this.turbo = Math.max(0, this.turbo - dt);
    this.kmh =
      PISTA.inicio + ((PISTA.maxima - PISTA.inicio) * this.metros) / PISTA.fim + (this.turbo > 0 ? 32 : 0);
    // O piloto pode avançar ou recuar no enquadramento sem parar o fluxo da pista.
    this.ajuste += (direcao * 1.38 - this.ajuste) * (1 - Math.exp(-3.2 * dt));
    this.metros = Math.min(PISTA.fim, this.metros + (this.kmh * dt) / 3.6);
    const anterior = p.x;
    p.x = this.metros * PISTA.escala + this.ajuste * Math.min(1, (PISTA.fim - this.metros) / 16);
    this.atualizarBoletos();
    const r = this.rampas.find((o) => p.x >= o.inicio && anterior < o.x);
    const altura = r ? PISTA.altura * Math.min(1, (p.x - r.inicio) / PISTA.subida) : 0;
    this.buffer = pulo ? 0.12 : Math.max(0, this.buffer - dt);
    if (p.noChao && this.buffer && !r) {
      this.buffer = 0;
      p.noChao = false;
      p.vy = PISTA.salto;
      this.emit('pulo', p.x, p.y);
    }
    if (!p.noChao && !this.voo) {
      p.vy -= PISTA.gravidade * dt;
      p.y += p.vy * dt;
      if (p.y <= altura || (r && p.x >= r.x && p.vy < 0 && p.y <= altura + 0.28)) {
        p.y = altura;
        this.pousar();
      }
    }
    // A parábola é parametrizada pelo avanço para o turbo nunca encurtar a travessia.
    this.naRampa = !!r && p.noChao;
    if (r && p.noChao) {
      p.y = altura;
      if (p.x >= r.x) {
        p.noChao = false;
        this.voo = r;
        this.buffer = 0;
        this.emit('rampa', p.x, p.y);
      }
    }
    if (this.voo) {
      const t = (p.x - this.voo.x) / PISTA.voo;
      p.y = Math.max(0, this.parabola(t));
      p.vy = ((10.2 * (1 - 2 * t) - PISTA.altura) * (p.x - anterior)) / dt / PISTA.voo;
      if (t >= 1) this.pousar();
    }
    if (!p.noChao && direcao < 0) this.manobra += dt;
    const inclinacao = p.noChao
      ? (r ? 0.25 : 0) + (direcao < 0 ? 0.255 : direcao > 0 ? -0.033 : 0)
      : Math.max(-0.22, Math.min(0.23, p.vy * 0.024)) + (direcao < 0 ? 0.67 : direcao > 0 ? -0.11 : 0);
    this.angulo += (inclinacao - this.angulo) * (1 - Math.exp(-dt * 10));
    for (const i of this.itens) {
      if (i.pego || Math.abs(i.x - p.x) > 0.91 || i.y < p.y - 0.08 || i.y > p.y + 1.82) continue;
      if (i.tipo === 'nota') this.gastos += 100;
      if (i.tipo === 'turbo') this.turbo = PISTA.turbo;
      if (i.tipo === 'controle') {
        if (this.limite === 5000) continue;
        this.limite += 1000;
      }
      i.pego = true;
      this.emit(i.tipo, i.x, i.y);
    }
    for (const e of this.perigos) {
      if (e.passou) continue;
      if (e.tipo === 'boleto') {
        if (Math.abs(e.x - p.x) > 0.81 || p.y > e.y + 0.39 || p.y + 1.53 < e.y - 0.41) continue;
      } else if (Math.abs(e.x - p.x) > e.largura + (e.tipo === 'vao' ? 0 : 0.48) || p.y >= e.altura)
        continue;
      e.passou = true;
      this.dano();
      if (this.estado === 'perdeu') return;
    }
    if (this.metros >= PISTA.fim) {
      p.inv = 0;
      this.kmh = PISTA.maxima;
      this.estado = 'venceu';
      this.emit('venceu');
    }
  }
}
if (typeof module !== 'undefined') module.exports = { PISTA, Corrida };
