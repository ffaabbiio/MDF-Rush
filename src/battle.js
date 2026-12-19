// Metros, segundos e pontos de vida. O personagem usa a física da loja.
const FINAL = {
  vidaBoss: 180,
  duracaoFesta: 5.8,
  velocidadeBoletos: 7.15,
  danoJogador: 4,
  danoRecebido: 1000,
  intervalo: 0.62,
  intervaloRTX: 0.174,
  duracaoRTX: 4,
  velocidadeFita: 20,
  largura: 17.6,
  centroBoss: 14.25,
  alturaBoss: 1.77,
  pisos: [
    [0, 17.6, 0, 'mesa'],
    [0, 1.95, 1.22, 'caixa'],
    [15.72, 17.6, 1.22, 'caixa'],
    [4.12, 7.45, 1.8, 'teclado'],
    [9.25, 12.58, 2.02, 'teclado'],
  ],
};
const BaseBatalha = typeof module !== 'undefined' ? require('./physics.js').Partida : Partida;
class Batalha extends BaseBatalha {
  constructor(emit = () => {}, gastos = 0) {
    super(emit);
    this.base = this.gastos = gastos;
    this.inimigos = [];
    this.itens = [];
    this.pisos = FINAL.pisos;
  }
  reiniciar() {
    super.reiniciar();
    this.p.x = 2.95;
    this.gastos = this.base ?? 0;
    this.b = { x: FINAL.centroBoss, y: 3.35, vida: FINAL.vidaBoss, escala: 1, flash: 0 };
    this.fase = 1;
    this.ciclo = 0;
    this.rodada = 0;
    this.alvo = 0;
    this.pronta = true;
    this.objetos = [];
    this.aviso = '';
    this.carimbo = null;
    this.pedido = this.rajada = this.recarga = this.pausaImpacto = this.festa = this.p.braco = 0;
    this.vulneravel = this.investida = false;
    this.proximaQueda = 3;
    this.quedas = 0;
  }
  get celebrando() {
    return this.b.vida === 0;
  }
  get tempoFesta() {
    return this.celebrando ? FINAL.duracaoFesta - this.festa : 0;
  }
  get percentual() {
    return Math.ceil((this.b.vida * 100) / FINAL.vidaBoss);
  }
  dano(queda, origem) {
    if (this.p.inv > 0 || this.festa || this.estado !== 'jogo') return;
    this.p.inv = 1.92;
    this.p.vx = this.p.x < origem ? -2.5 : 2.5;
    this.p.vy = 3.55;
    this.p.noChao = this.p.planando = false;
    this.trava = 0.1;
    this.limite = Math.max(0, this.limite - FINAL.danoRecebido);
    this.emit('dano', this.p.x, this.p.y + 1.2);
    if (!this.limite) {
      this.estado = 'perdeu';
      this.emit('perdeu');
    }
  }
  acertar(pisao = false) {
    const b = this.b;
    b.vida = Math.max(0, b.vida - FINAL.danoJogador * (pisao ? 4 : this.vulneravel ? 2 : 1));
    b.flash = 0.105;
    this.pausaImpacto = this.vulneravel ? 0.067 : 0.022;
    this.emit(this.vulneravel ? 'rasgar' : 'acerto', b.x - 1, b.y);
    if (!b.vida) {
      this.objetos.length = 0;
      this.carimbo = null;
      this.aviso = '';
      this.festa = FINAL.duracaoFesta;
      this.buffer = 0;
      this.p.vx = 0;
      this.p.inv = 0;
      this.pausaImpacto = 0;
      this.emit('explodir', b.x, b.y);
      return;
    }
    const fase = this.percentual <= 30 ? 3 : this.percentual <= 65 ? 2 : 1;
    if (fase !== this.fase) {
      this.fase = fase;
      this.ciclo = 0;
      this.rodada = 0;
      this.vulneravel = false;
      for (const o of this.objetos) if (['boleto', 'vertical', 'onda'].includes(o.tipo)) o.fim = true;
      this.carimbo = null;
      this.aviso = '';
      this.emit('mudanca');
    }
  }
  lancar(tipo, x, y, vx = 0, vy = 0, g = 0) {
    this.objetos.push({ tipo, x, y, vx, vy, g, idade: 0 });
  }
  atirar() {
    const { p, b } = this,
      dx = b.x - p.x,
      dy = b.y - p.y - 1.21;
    const v = FINAL.velocidadeFita / Math.max(0.1, Math.hypot(dx, dy));
    p.lado = dx < 0 ? -1 : 1;
    p.braco = 0.25;
    this.lancar('fita', p.x, p.y + 1.21, dx * v, dy * v);
    this.recarga = this.rajada > 0 ? FINAL.intervaloRTX : FINAL.intervalo;
    this.emit('tiro');
  }
  boleto(arco, alto = false) {
    const { b, p } = this,
      s = p.x < b.x ? -1 : 1;
    const x = b.x + s * 1.15,
      y = b.y - 0.5;
    const v = FINAL.velocidadeBoletos * (this.fase === 3 ? 1.32 : 1);
    const tempo = Math.max(0.46, Math.abs(p.x - x) / v),
      g = arco ? 12 : 0;
    const alvo = p.y + (alto ? 1.44 : 0.54);
    this.lancar('boleto', x, y, s * v, (alvo - y) / tempo + (g * tempo) / 2, g);
  }
  padrao(dt) {
    const { b, p } = this;
    const t = this.ciclo,
      agora = (s) => t <= s && t + dt > s;
    const flutuar = 3.43 + 0.38 * Math.sin(this.tempo * 2.65);
    const duracao = [0, 3.85, 5.28, 4.63][this.fase];
    const suave = (a) => Math.max(0, Math.min(1, a));
    this.aviso = '';
    this.carimbo = null;
    this.vulneravel = this.investida = false;
    b.x = FINAL.centroBoss;
    b.y = flutuar;
    b.escala = 1;
    if (this.fase === 1) {
      if (agora(0.48) || agora(2.95)) this.boleto(false);
      if (agora(1.64)) this.boleto(true);
    } else if (this.fase === 2) {
      // A mira congela antes da pancada. Os boletos verticais deixam corredores livres.
      if (agora(0.43)) {
        this.alvo = Math.max(2.93, Math.min(14.6, p.x));
        this.emit('alerta');
      }
      const sobe = suave(t / 0.9),
        desce = suave((t - 1.68) / 0.25),
        volta = suave((t - 3.53) / 0.72);
      b.y = flutuar + (1 - volta) * (sobe * (5 - flutuar) - desce * 3.89);
      b.escala = 1 - 0.42 * desce * (1 - volta);
      if (t >= 0.43 && t < 2.31) {
        this.carimbo = { x: this.alvo, y: 4.36 * (1 - desce), mira: !desce };
        this.aviso = 'NEGADO!  •  Fuja da marca e pule';
      }
      if (agora(1.93)) {
        if (Math.abs(p.x - this.alvo) < 1.56 && p.y < 2.42) this.dano(false, this.alvo);
        for (const s of [-1, 1]) this.lancar('onda', this.alvo, 0.32, 9.1 * s);
        this.emit('carimbo', this.alvo, 0.15);
      }
      if (t > 1.94 && t < 3.65) {
        this.vulneravel = true;
        this.aviso = 'Extrato exposto  •  Dano em dobro';
      }
      if (agora(0.84) || agora(3.97)) {
        for (let i = 0; i < 4; i++)
          this.lancar(
            'vertical',
            1.4 + 4.23 * i + ((this.rodada + (t > 3 ? 1 : 0)) % 2) * 1.84,
            7 + i * 0.24,
            0,
            -3,
            8,
          );
      }
    } else {
      if (agora(0.12) || agora(0.49) || agora(0.88)) this.boleto(t > 0.6, t > 0.3 && t < 0.7);
      if (t > 1.13 && t < 2.35) this.aviso = 'Investida!  •  Suba no teclado e plane';
      if (agora(1.13)) this.emit('alerta');
      const carga = suave((t - 1.32) / 0.72) - suave((t - 3.36) / 0.81);
      b.y += (1.45 - b.y) * carga;
      b.escala = 1 - 0.21 * carga;
      this.investida = t >= 2.35 && t < 3.42;
      if (this.investida) b.x -= 12.99 * suave((t - 2.35) / 1.07);
      if (t >= 3.42) {
        const u = suave((t - 3.42) / 1.06);
        b.x -= 12.99 * (1 - u);
        b.y += 2.35 * Math.sin(Math.PI * u);
      }
    }
    this.ciclo += dt;
    if (this.ciclo >= duracao) {
      this.ciclo = 0;
      this.rodada++;
    }
  }
  premios() {
    if (this.tempo < this.proximaQueda) return;
    const n = this.quedas++;
    this.proximaQueda += 4.55;
    const pos = [5.7, 10.9, 2.83, 6.6, 11.32, 8.4];
    this.lancar(n % 2 ? 'rtx' : 'controle', pos[n % pos.length], 7.34, 0, -1.2, 4.5);
    this.lancar('nota', pos[(n + 2) % pos.length], 7.25, 0, -1, 5);
  }
  atualizarObjetos(dt) {
    const { p, b } = this;
    for (const o of this.objetos) {
      if (o.fim) continue;
      const tipo = o.tipo;
      o.idade += dt;
      o.vy -= o.g * dt;
      o.y += o.vy * dt;
      o.x += o.vx * dt;
      const dx = Math.abs(p.x - o.x),
        dy = o.y - p.y;
      if (tipo === 'fita') {
        if (Math.abs(o.x - b.x) < 1.31 && Math.abs(o.y - b.y) < FINAL.alturaBoss * b.escala + 0.14) {
          o.fim = true;
          this.acertar();
          if (this.festa) return;
        }
      } else if (['controle', 'rtx', 'nota'].includes(tipo)) {
        for (const [a, c, h] of this.pisos) {
          if (o.x >= a && o.x <= c && o.y < h + 0.46) {
            o.y = h + 0.46;
            o.vy = 0;
          }
        }
        if (dx < 0.72 && dy > -0.25 && dy < 1.94) {
          if (tipo === 'controle' && this.limite === 5000) continue;
          if (tipo === 'controle') this.limite = Math.min(5000, this.limite + 1000);
          if (tipo === 'rtx') this.rajada = FINAL.duracaoRTX;
          if (tipo === 'nota') this.gastos += 100;
          o.fim = true;
          this.emit(tipo, o.x, o.y);
        }
      } else {
        const r = tipo === 'onda' ? 0.34 : tipo === 'vertical' ? 0.62 : 0.37;
        if (dx < 0.57 && dy > -r && dy < 1.66 + r) {
          this.dano(false, o.x);
          if (this.estado !== 'jogo') return;
          if (tipo !== 'onda') o.fim = true;
        }
      }
    }
    this.objetos = this.objetos.filter(
      (o) => !o.fim && o.idade < 8 && o.x > -1 && o.x < FINAL.largura + 1 && o.y > -1 && o.y < 15,
    );
  }
  passo(dt, cmd = {}) {
    if (this.estado !== 'jogo') return;
    if (this.festa > 0) {
      super.passo(dt);
      this.p.x = Math.max(0.32, Math.min(FINAL.largura - 0.32, this.p.x));
      this.p.braco = 0;
      this.festa = Math.max(0, this.festa - dt);
      if (!this.festa) {
        this.estado = 'venceu';
        this.emit('venceu');
      }
      return;
    }
    if (this.pronta && !cmd.direcao && !cmd.pulo && !cmd.ataque) return;
    this.pronta = false;
    if (this.pausaImpacto > 0) {
      if (cmd.pulo) this.buffer = 0.145;
      this.pausaImpacto -= dt;
      return;
    }
    const { p, b } = this,
      anterior = p.y;
    super.passo(dt, cmd);
    p.x = Math.max(0.32, Math.min(FINAL.largura - 0.32, p.x));
    b.flash = Math.max(0, b.flash - dt);
    this.rajada = Math.max(0, this.rajada - dt);
    this.recarga = Math.max(0, this.recarga - dt);
    p.braco = Math.max(0, p.braco - dt);
    this.padrao(dt);
    if (this.estado !== 'jogo') return;
    const topo = b.y + FINAL.alturaBoss * b.escala;
    if (Math.abs(p.x - b.x) < 1.38 && p.y < topo && p.y + 1.6 > b.y - FINAL.alturaBoss * b.escala) {
      if (this.vulneravel && p.vy < 0 && anterior >= topo - 0.16) {
        p.y = topo;
        p.vy = 8;
        p.noChao = p.planando = false;
        this.acertar(true);
      } else if (this.investida || !this.vulneravel) this.dano(false, b.x);
    }
    if (this.estado !== 'jogo' || this.festa) return;
    this.pedido = Math.max(0, this.pedido - dt);
    if (cmd.ataque && !this.recarga) {
      this.atirar();
      this.pedido = 0;
    }
    this.premios();
    this.atualizarObjetos(dt);
  }
}
if (typeof module !== 'undefined') module.exports = { FINAL, Batalha };
