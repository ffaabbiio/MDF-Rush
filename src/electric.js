// Grandezas de calibração em km/h, km/h por segundo, segundos e porcentagem.
const EV = {
  velocidadeMaxima: 196,
  velocidadeBoost: 302,
  aceleracao: 85,
  forcaTorque: 295,
  tempoRecarga: 5.8,
  consumoPorMetro: 0.042,
  consumoExtraPorSegundo: 3.2,
  duracaoTorque: 2.45,
  intervaloTorque: 4.7,
  faixaVerde: { inicio: 112, fim: 12, esquerda: 8.03, direita: 15.8 },
  voltas: 3,
  porVolta: 2000,
  cargasTorque: 2,
  get distancia() {
    return this.voltas * this.porVolta;
  },
  largura: 9,
  locais: [985, 1680],
  lateralBox: 12.25,
  piloto: { x: -0.396, y: -0.382, z: 0.06, scale: 0.97 },
};
EV.inicios = Array.from({ length: EV.voltas }, (_, i) => i * EV.porVolta);
EV.boxes = EV.inicios.flatMap((inicio) => EV.locais.map((m) => inicio + m));
// Harmônicos inteiros mantêm posição e inclinação contínuas na linha de volta.
const ondaEV = (m, n) => Math.sin((m * 2 * Math.PI * n) / EV.porVolta);
const curvaEV = (m) => 18 * ondaEV(m, 4) - 12 * ondaEV(m, 7) + 6 * ondaEV(m, 3);
const alturaEV = (m) => 2.3 * ondaEV(m, 4) + 1.35 * ondaEV(m, 7) - 1.4 * ondaEV(m, 2);
const tangenteEV = (m) => (curvaEV(m + 1) - curvaEV(m - 1)) / 2;
const subidaEV = (m) => (alturaEV(m + 1) - alturaEV(m - 1)) / 2;
const clampEV = (v, a, b) => Math.max(a, Math.min(b, v));

class Eletrica {
  constructor(emit, gastos = 0) {
    this.emit = emit;
    this.base = gastos;
    this.itens = [];
    for (let i = 0; i < 21; i++) {
      const m = 91 + i * 92;
      if (EV.boxes.some((b) => Math.abs(b - m) < 91)) continue;
      const x = [0, 4, -4, 0, -6, 6][i % 6];
      for (let n = 0; n < 4; n++) this.itens.push({ tipo: 'nota', m: m + n * 9, x });
    }
    for (const [m, x] of [
      [315, -4],
      [625, 4],
      [872, 5.5],
      [1240, 0],
      [1500, -4],
      [1835, 4],
    ])
      this.itens.push({ tipo: 'controle', m, x });
    this.itens = EV.inicios.flatMap((inicio) =>
      this.itens.map((item) => ({ ...item, m: inicio + item.m })),
    );
    this.rivais = Array.from({ length: 11 }, (_, i) => ({
      i,
      faixa: [-3, 3, -6, 6][i % 4],
      largada: 9 + i * 6.7,
    }));
    this.reiniciar();
  }
  reiniciar() {
    this.nuvem = this.falaAte = this.corAte = 0;
    this.falasPendentes = 0;
    this.estado = 'jogo';
    this.motivo = '';
    this.pronta = true;
    this.limite = 5000;
    this.gastos = this.base;
    this.bateria = 100;
    this.posicao = 12;
    this.p = { x: 0, vx: 0, inv: 0 };
    this.metros = this.kmh = this.tempo = this.turbo = this.intervalo = 0;
    this.paradas = 0;
    this.cargas = EV.cargasTorque;
    this.box = null;
    this.fumaca = 0;
    this.fora = false;
    this.teclaTurbo = false;
    for (const item of this.itens) item.pego = false;
    for (const e of this.rivais) Object.assign(e, { m: e.largada, x: e.faixa, kmh: 0, toque: false });
  }
  get volta() {
    return Math.min(EV.voltas, 1 + Math.floor(this.metros / EV.porVolta));
  }
  torque() {
    if (
      !this.cargas ||
      this.turbo > 0 ||
      this.intervalo > 0 ||
      this.bateria <= 0 ||
      (this.box && this.box.fase !== 'saida')
    )
      return;
    this.cargas--;
    this.turbo = EV.duracaoTorque;
    this.intervalo = EV.intervaloTorque;
    this.kmh = Math.max(this.kmh, 100);
    this.emit('torque');
  }
  perder(motivo) {
    this.motivo = motivo;
    this.estado = 'perdeu';
    this.emit('perdeu');
  }
  dano() {
    if (this.p.inv > 0 || this.box) return;
    this.p.inv = 1.06;
    this.kmh *= 0.65;
    this.turbo = 0;
    this.limite = Math.max(0, this.limite - 500);
    this.emit('dano');
    if (!this.limite) this.perder('cartao');
  }
  atualizarRivais(dt) {
    let pos = 1,
      nevoa = 0;
    for (const e of this.rivais) {
      const dif = e.m - this.metros;
      const alvo = 145 + e.i * 2.65 + Math.sin(this.tempo * 0.55 + e.i) * 3;
      e.kmh = Math.min(alvo, e.kmh + dt * (69 + e.i * 0.7));
      e.m += (e.kmh * dt) / 3.6;
      e.x = e.faixa + 0.39 * Math.sin(e.m / 41 + e.i * 2);
      const d = e.m - this.metros,
        dx = this.p.x - e.x;
      if (d > 0) pos++;
      if (this.box?.fase === 'carga' && dif <= 0 && d > 0) this.emit('buzina', e.i);
      if (d > 1 && d < 18 && Math.abs(dx) < 2.8)
        nevoa = Math.max(nevoa, (1 - d / 20) * (1 - Math.abs(dx) / 3));
      const bateu = Math.abs(d) < 4.03 && Math.abs(dx) < 1.88;
      if (bateu && !e.toque && !this.box && (dif >= 0 || Math.abs(this.p.vx) > 4)) {
        this.dano();
        this.p.x = clampEV(e.x + (dx >= 0 ? 2 : -2), -8, 8);
        if (this.estado !== 'jogo') return;
      }
      e.toque = bateu;
    }
    this.fumaca += (nevoa - this.fumaca) * (1 - Math.exp(-dt * 5));
    if (pos !== this.posicao) {
      const anterior = this.posicao;
      this.posicao = pos;
      this.emit('posicao', pos - anterior);
    }
  }
  iniciarBox(m) {
    this.box = { m, fase: 'entrada', origem: this.metros, x: this.p.x, tempo: 0 };
    this.p.vx = 0;
    this.turbo = 0;
    this.emit('entrada');
  }
  atualizarBox(dt) {
    const b = this.box;
    if (b.fase === 'entrada') {
      const faltam = b.m - this.metros;
      this.kmh = Math.min(Math.max(this.kmh, 32), 159, Math.sqrt(2 * 24 * faltam) * 3.6);
      this.metros = Math.min(b.m, this.metros + (dt * this.kmh) / 3.6);
      const t = clampEV((this.metros - b.origem) / (b.m - b.origem), 0, 1);
      this.p.x = b.x + (EV.lateralBox - b.x) * t * t * (3 - 2 * t);
      if (b.m - this.metros < 0.02) {
        this.metros = b.m;
        this.p.x = EV.lateralBox;
        this.kmh = 0;
        b.fase = 'carga';
        b.carga = this.bateria;
        this.emit('recarga');
      }
    } else if (b.fase === 'carga') {
      b.tempo += dt;
      this.bateria = b.carga + (100 - b.carga) * Math.min(1, b.tempo / EV.tempoRecarga);
      if (b.tempo >= EV.tempoRecarga) {
        this.bateria = 100;
        this.paradas++;
        b.fase = 'saida';
        this.cargas = EV.cargasTorque;
        this.intervalo = 0;
      }
    } else {
      this.kmh = Math.min(
        this.turbo > 0 ? EV.velocidadeBoost : EV.velocidadeMaxima,
        this.kmh + (this.turbo > 0 ? EV.forcaTorque : EV.aceleracao) * dt,
      );
      this.metros += (dt * this.kmh) / 3.6;
      const t = clampEV((this.metros - b.m) / 55, 0, 1);
      this.p.x = EV.lateralBox + (3 - EV.lateralBox) * t * t * (3 - 2 * t);
      this.consumir(dt);
      if (t === 1) {
        this.p.inv = 0.45;
        this.box = null;
      }
    }
  }
  consumir(dt) {
    const carga = (EV.consumoPorMetro * this.kmh) / 3.6 + (this.turbo > 0 ? EV.consumoExtraPorSegundo : 0);
    this.bateria = Math.max(0, this.bateria - carga * dt);
    if (!this.bateria) {
      this.turbo = 0;
      this.kmh = this.p.vx = 0;
      this.perder('bateria');
    }
  }
  dirigir(dt, comando) {
    const { acelerar, frear, direcao = 0 } = comando;
    if (frear) this.turbo = 0;
    const max = this.turbo > 0 ? EV.velocidadeBoost : EV.velocidadeMaxima;
    const aceleracao = frear ? -152 : this.turbo > 0 ? EV.forcaTorque : acelerar ? EV.aceleracao : -33;
    this.kmh =
      this.kmh > max
        ? Math.max(max, this.kmh - (frear ? 152 : 108) * dt)
        : clampEV(this.kmh + aceleracao * dt, 0, max);
    const v = this.kmh / 3.6;
    // Assistência de direção segue a tangente. A força lateral cresce nas curvas.
    const k = (tangenteEV(this.metros + 2) - tangenteEV(this.metros - 2)) / 4;
    const lateral = direcao * 11.8 * Math.min(1, v / 9) - clampEV(k * v * v * 0.074, -2.25, 2.25);
    const p = this.p;
    p.vx += (lateral - p.vx) * (1 - Math.exp(-dt * 10));
    p.x += p.vx * dt;
    this.metros = Math.min(EV.distancia, this.metros + v * dt);
    this.consumir(dt);
    if (this.estado !== 'jogo') return;
    const faixa = EV.faixaVerde;
    // A curva sozinha não deve encaminhar o carro ao box.
    if (p.x >= faixa.esquerda && p.x <= faixa.direita && (direcao > 0 || p.vx > 3)) {
      for (const m of EV.boxes) {
        const dist = m - this.metros;
        if (dist >= faixa.fim && dist <= faixa.inicio) {
          this.iniciarBox(m);
          return;
        }
      }
    }
    const grama = Math.abs(p.x) > EV.largura - 0.35;
    if (grama) {
      if (!this.fora) this.dano();
      p.x = Math.sign(p.x) * 7.55;
      p.vx = -Math.sign(p.x) * 3;
    }
    this.fora = grama;
    if (this.estado !== 'jogo') return;
    for (const i of this.itens) {
      if (i.pego || Math.abs(i.m - this.metros) > 2.12 || Math.abs(i.x - p.x) > 1.63) continue;
      if (i.tipo === 'controle') {
        if (this.limite === 5000) continue;
        this.limite = Math.min(5000, this.limite + 1000);
      } else this.gastos += 100;
      i.pego = true;
      this.emit(i.tipo);
    }
  }
  passo(dt, comando = {}) {
    if (this.estado !== 'jogo') return;
    if (this.pronta && !comando.acelerar && !comando.boost) return;
    this.pronta = false;
    this.tempo += dt;
    this.turbo = Math.max(0, this.turbo - dt);
    this.intervalo = Math.max(0, this.intervalo - dt);
    this.p.inv = Math.max(0, this.p.inv - dt);
    if (comando.boost && !this.teclaTurbo && !comando.frear) this.torque();
    this.teclaTurbo = !!comando.boost;
    if (this.box) this.atualizarBox(dt);
    else this.dirigir(dt, comando);
    if (this.estado !== 'jogo') return;
    this.atualizarRivais(dt);
    if (this.estado !== 'jogo') return;
    if (this.metros >= EV.distancia) {
      if (this.posicao <= 3 && this.paradas > 0) {
        this.estado = 'venceu';
        this.emit('venceu');
      } else this.perder('podio');
    } else if (this.rivais.every((e) => e.m >= EV.distancia)) {
      this.perder('podio');
    }
  }
}
if (typeof module !== 'undefined') module.exports = { EV, Eletrica };
