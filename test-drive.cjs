// Execute com node test-drive.cjs. Os testes usam a mesma simulação do navegador.
const assert = require('node:assert/strict');
const { Partida } = require('./src/physics.js');
const dt = 1 / 120;
const jogo = new Partida();

// 1. Limite, invencibilidade, cura, gastos e reinício
jogo.dano(false, 3);
assert.equal(jogo.limite, 4000);
jogo.dano(false, 3);
assert.equal(jogo.limite, 4000);
jogo.p.x = 20.49;
jogo.p.y = 0.93;
jogo.passo(dt);
assert.equal(jogo.limite, 5000);
jogo.p.x = 3.25;
jogo.p.y = 0;
jogo.passo(dt);
jogo.passo(dt);
assert.equal(jogo.gastos, 100);
for (let i = 0; i < 5; i++) {
  jogo.p.inv = 0;
  jogo.dano();
}
assert.equal(jogo.estado, 'perdeu');
jogo.reiniciar();
assert.equal(jogo.gastos, 0);
assert.equal(jogo.limite, 5000);
assert.ok(jogo.itens.every((i) => !i.pego));

// 2. Aviso, ataque, pisões e queda na serragem.
const trena = jogo.inimigos[0];
jogo.p.x = 5;
for (let k = 0; k < 26; k++) jogo.passo(dt);
assert.notEqual(trena.ataque, null);
assert.equal(trena.fita, 0);
assert.equal(jogo.limite, 5000);
for (let k = 0; k < 68; k++) jogo.passo(dt);
assert.ok(trena.fita > 2);
assert.equal(jogo.limite, 4000);
for (let k = 0; k < 85; k++) jogo.passo(dt);
assert.equal(trena.fita, 0);
jogo.reiniciar();
const boleto = jogo.inimigos.find((e) => e.tipo === 'boleto');
Object.assign(jogo.p, { x: boleto.x, y: boleto.y + boleto.r + 0.01, vy: -5, noChao: false });
jogo.passo(dt);
assert.ok(boleto.morto && jogo.p.vy > 0);
assert.equal(jogo.limite, 5000);
jogo.reiniciar();
assert.ok(!boleto.morto);
Object.assign(jogo.p, { x: trena.x, y: 0.77, vy: -4, noChao: false });
jogo.passo(dt);
assert.ok(trena.morto && jogo.p.vy > 0);
assert.equal(jogo.limite, 5000);
Object.assign(jogo.p, { x: 15, y: -2.94, vy: -2 });
jogo.passo(dt);
assert.equal(jogo.limite, 4000);
assert.equal(jogo.p.x, 1.25);

// 3. Buraco largo com e sem a chapa
for (const planar of [true, false]) {
  jogo.reiniciar();
  Object.assign(jogo.p, { x: 71.4, y: 1.1, vx: 6.35 });
  for (let k = 0; k < 200; k++) {
    jogo.passo(dt, { direcao: 1, pulo: k === 0, planar });
    if (jogo.limite < 5000 || jogo.p.x > 80.85) break;
  }
  assert.equal(jogo.p.x > 80.6, planar);
}

// 4. Percurso completo, somente usando os comandos do jogador.
jogo.reiniciar();
const saltos = [
  4.9, 10.6, 13.6, 17.5, 21.15, 25.64, 31.5, 40.2, 44.4, 47.2, 51.2, 53.7, 58.6, 62.7, 67.25, 71.62, 81,
  84.4, 88.17,
];
const voos = [
  [11, 16.4],
  [52, 57],
  [29, 40.5],
  [69, 81.6],
];
let i = 0;
for (let k = 0; k < 3600 && jogo.estado === 'jogo'; k++) {
  const p = jogo.p;
  const pulo = p.noChao && (p.x >= saltos[i] || (p.vx === 0 && k > 0));
  if (pulo) while (saltos[i] < p.x + 1.5) i++;
  const planar = voos.some(([a, b]) => p.x > a && p.x < b);
  jogo.passo(dt, { direcao: 1, pulo, planar });
  assert.equal(p.z, 0);
}
assert.equal(jogo.estado, 'venceu');
console.log('Testes concluídos. Limite', jogo.limite, 'Gastos', jogo.gastos);

// 5. A rodovia exige intervenção e reinicia com os gastos originais da loja.
const { PISTA, Corrida } = require('./src/road.js');
const eventos = [];
const corrida = new Corrida((tipo) => eventos.push(tipo), jogo.gastos);
for (let k = 0; k < 7200 && corrida.estado === 'jogo'; k++) corrida.passo(dt);
assert.equal(corrida.estado, 'perdeu');
assert.equal(corrida.limite, 0);
corrida.reiniciar();
assert.equal(corrida.metros, 0);
assert.equal(corrida.gastos, jogo.gastos);
assert.equal(corrida.limite, 5000);
assert.equal(corrida.kmh, 85);
corrida.turbo = 0.23;
corrida.dano();
assert.equal(corrida.limite, 5000);
corrida.reiniciar();
eventos.length = 0;
// Simula uma tentativa completa com salto e manobra nas rampas.
for (let k = 0; k < 7200 && corrida.estado === 'jogo'; k++) {
  const { p, kmh } = corrida;
  const pulo =
    p.noChao &&
    corrida.perigos.some(
      (e) =>
        ['carro', 'cones', 'obras'].includes(e.tipo) &&
        e.x > p.x &&
        e.x - p.x < ((kmh * PISTA.escala) / 3.6) * 0.44,
    );
  corrida.passo(dt, { direcao: corrida.voo ? -1 : 0, pulo });
  assert.equal(p.z, 0);
}
assert.equal(corrida.estado, 'venceu');
assert.equal(corrida.metros, 1000);
assert.equal(corrida.kmh, 140);
assert.equal(corrida.estilo, 1000);
assert.equal(eventos.filter((e) => e === 'impacto').length, 4);
for (const tipo of ['nota', 'turbo', 'dano', 'controle', 'estilo', 'venceu'])
  assert.ok(eventos.includes(tipo));
console.log(
  'Rodovia concluída. Limite',
  corrida.limite,
  'Gastos',
  corrida.gastos,
  'Estilo',
  corrida.estilo,
);

// A mesma simulação roda no navegador e aqui, sem expor atalhos no jogo.
const { EV, Eletrica } = require('./src/electric.js');
const sinais = [];
const ev = new Eletrica((tipo) => sinais.push(tipo), corrida.gastos);
const acelerar = { acelerar: true };
ev.passo(dt);
assert.equal(ev.tempo, 0);
assert.equal(ev.rivais.length, 11);
assert.equal(ev.posicao, 12);
ev.passo(dt, { ...acelerar, boost: true });
assert.ok(ev.turbo > 0);
assert.equal(ev.cargas, 1);
for (let i = 0; i < 6 / dt; i++) ev.passo(dt, { ...acelerar, boost: true });
assert.equal(ev.cargas, 1);
ev.passo(dt, acelerar);
ev.passo(dt, { ...acelerar, boost: true });
assert.equal(ev.cargas, 0);
let carga = 0;
const voltas = new Set();
for (let i = 0; i < 24000 && ev.estado === 'jogo'; i++) {
  voltas.add(ev.volta);
  if (ev.box?.fase === 'carga') {
    assert.equal(ev.metros, EV.inicios[ev.volta - 1] + 985);
    assert.equal(ev.kmh, 0);
    carga += dt;
  }
  const segura = !!ev.box;
  const boost = segura || (!ev.intervalo && Math.floor(ev.tempo * 10) % 2 === 0);
  const distancia = EV.locais[0] - (ev.metros % EV.porVolta);
  const entrar = distancia > 0 && distancia < EV.faixaVerde.inicio;
  ev.passo(dt, { ...acelerar, boost, direcao: entrar ? 1 : Math.max(-1, Math.min(1, -ev.p.x)) });
  if (ev.box?.fase === 'saida') {
    assert.equal(ev.cargas, 2);
    assert.equal(ev.turbo, 0);
    assert.ok(ev.kmh <= EV.velocidadeMaxima);
    if (ev.metros === ev.box.m) assert.equal(ev.bateria, 100);
  }
}
assert.deepEqual([...voltas], [1, 2, 3]);
assert.equal(ev.volta, 3);
assert.equal(EV.distancia, 6000);
assert.equal(sinais.filter((t) => t === 'torque').length, 8);
assert.ok(Math.abs(carga - EV.tempoRecarga * 3) < dt * 3.1);
const buzinas = sinais.filter((t) => t === 'buzina').length;
// A quantidade de ultrapassagens depende da vantagem ao entrar no box.
// Simule um rival passando durante a recarga para verificar o aviso.
const avisoBox = new Eletrica((tipo) => sinais.push(tipo));
avisoBox.metros = EV.boxes[0];
avisoBox.box = { fase: 'carga' };
avisoBox.rivais[0].m = avisoBox.metros - 0.1;
avisoBox.rivais[0].kmh = 140;
avisoBox.atualizarRivais(dt);
assert.equal(sinais.filter((t) => t === 'buzina').length, buzinas + 1);
assert.equal(ev.metros, EV.distancia);
assert.equal(ev.paradas, 3);
assert.equal(ev.estado, 'venceu');
assert.ok(ev.posicao <= 3);
assert.ok(ev.gastos > corrida.gastos);
const saldoDoPodio = ev.gastos;
console.log('Corrida elétrica concluída em', ev.posicao + 'º.', buzinas, 'ultrapassagens no box.');

// Colisão, breve invencibilidade, controle e saída para a grama.
ev.reiniciar();
assert.equal(ev.gastos, corrida.gastos);
ev.rivais[0].m = 3;
ev.rivais[0].faixa = 0;
ev.passo(dt, acelerar);
assert.equal(ev.limite, 4500);
ev.dano();
assert.equal(ev.limite, 4500);
ev.reiniciar();
ev.limite = 3500;
const controle = ev.itens.find((i) => i.tipo === 'controle');
ev.metros = controle.m;
ev.p.x = controle.x;
ev.passo(dt, acelerar);
assert.equal(ev.limite, 4500);
ev.reiniciar();
for (let i = 0; i < 3000 && ev.estado === 'jogo'; i++) ev.passo(dt, { ...acelerar, direcao: 1 });
assert.equal(ev.motivo, 'cartao');
assert.equal(ev.limite, 0);

// Ignorar as duas entradas termina a corrida mesmo na liderança.
ev.reiniciar();
for (let i = 0; i < 10000 && ev.estado === 'jogo'; i++)
  ev.passo(dt, { ...acelerar, direcao: Math.max(-1, Math.min(1, -ev.p.x)) });
assert.equal(ev.paradas, 0);
assert.equal(ev.box, null);
assert.equal(ev.posicao, 1);
assert.equal(ev.motivo, 'bateria');
assert.equal(ev.kmh, 0);
assert.equal(ev.bateria, 0);
const parado = ev.metros;
ev.passo(dt, { ...acelerar, boost: true });
assert.equal(ev.metros, parado);
for (const m of EV.boxes) {
  ev.reiniciar();
  ev.metros = m - 55;
  ev.p.x = 6.55;
  ev.kmh = 165;
  ev.passo(dt, { ...acelerar, direcao: 1 });
  assert.equal(ev.box, null);
  for (let i = 0; i < 100 && !ev.box; i++) ev.passo(dt, { ...acelerar, direcao: 1 });
  assert.equal(ev.box.m, m);
  assert.ok(ev.p.x >= EV.faixaVerde.esquerda);
  for (let i = 0; i < 1400 && !ev.paradas; i++) ev.passo(dt);
  assert.equal(ev.paradas, 1);
  assert.equal(ev.bateria, 100);
  assert.equal(ev.cargas, 2);
}
ev.reiniciar();
ev.metros = EV.boxes[1] - 48;
ev.kmh = 150;
ev.bateria = 0.001;
ev.passo(dt, acelerar);
assert.equal(ev.kmh, 0);
assert.equal(ev.motivo, 'bateria');
assert.equal(ev.box, null);
for (const pos of [3, 4]) {
  ev.reiniciar();
  ev.paradas = 1;
  ev.metros = EV.distancia - 0.1;
  ev.kmh = 100;
  for (const e of ev.rivais.slice(0, pos - 1)) e.m = EV.distancia + 50;
  ev.passo(dt, acelerar);
  assert.equal(ev.posicao, pos);
  assert.equal(ev.estado, pos === 3 ? 'venceu' : 'perdeu');
  if (pos === 4) assert.equal(ev.motivo, 'podio');
}
console.log('Recarga, danos, controles, bateria e pódio validados.');

// Fase 4. Cobrir as três sequências do chefe, coleta, derrota e fim da campanha.
const { Batalha, FINAL } = require('./src/battle.js');
const historico = [];
const batalha = new Batalha((tipo) => historico.push(tipo), saldoDoPodio);
batalha.passo(dt);
assert.equal(batalha.tempo, 0);
assert.equal(batalha.limite, 5000);
batalha.dano(false, 10);
batalha.dano(false, 10);
assert.equal(batalha.limite, 5000 - FINAL.danoRecebido);
batalha.reiniciar();
for (let i = 0; i < 3600 && batalha.estado === 'jogo'; i++) batalha.passo(dt, { ataque: true });
assert.equal(batalha.estado, 'perdeu');
assert.equal(batalha.limite, 0);
batalha.reiniciar();
assert.equal(batalha.gastos, batalha.base);
assert.equal(batalha.percentual, 100);
assert.equal(batalha.objetos.length, 0);

// Bônus de pisão durante a recuperação do carimbo.
batalha.b.vida = 104;
batalha.fase = 2;
batalha.ciclo = 2.15;
Object.assign(batalha.p, { x: FINAL.centroBoss, y: 2.16, vy: -6, noChao: false });
batalha.passo(dt, { ataque: true });
assert.ok(batalha.p.vy > 0);
assert.equal(batalha.b.vida, 104 - 4 * FINAL.danoJogador);
batalha.reiniciar();
// A cena de vitória espera a aterrissagem e bloqueia comandos de combate.
batalha.b.vida = FINAL.danoJogador;
Object.assign(batalha.p, { y: 3.4, vy: 3, noChao: false });
batalha.acertar();
for (let i = 0; i < (FINAL.duracaoFesta - 0.1) / dt; i++) batalha.passo(dt, { ataque: true, pulo: true });
assert.equal(batalha.estado, 'jogo');
assert.ok(batalha.p.noChao && batalha.celebrando);
assert.equal(batalha.objetos.length, 0);
for (let i = 0; i < 30; i++) batalha.passo(dt);
assert.equal(batalha.estado, 'venceu');
batalha.reiniciar();
assert.equal(batalha.tempoFesta, 0);
historico.length = 0;
const perigos = new Set();
let passouPelaInvestida = false;
for (let i = 0; i < 7200 && batalha.estado === 'jogo'; i++) {
  const p = batalha.p,
    alvo = Math.floor(batalha.tempo / 1.92) % 2 ? 2.78 : 11.2;
  batalha.passo(dt, {
    ataque: true,
    direcao: Math.abs(alvo - p.x) > 0.29 ? Math.sign(alvo - p.x) : 0,
    pulo: p.noChao,
    planar: true,
  });
  assert.equal(p.z, 0);
  assert.ok(p.x >= 0 && p.x <= FINAL.largura);
  for (const o of batalha.objetos) perigos.add(o.tipo);
  passouPelaInvestida ||= batalha.investida;
}
assert.ok(passouPelaInvestida);
for (const t of ['boleto', 'fita', 'vertical', 'onda']) assert.ok(perigos.has(t), t);
for (const t of ['abrir', 'carimbo', 'rasgar', 'rtx', 'controle', 'nota', 'explodir', 'venceu'])
  assert.ok(historico.includes(t), t);
assert.equal(historico.filter((t) => t === 'mudanca').length, 2);
assert.equal(batalha.estado, 'venceu');
assert.equal(batalha.percentual, 0);
assert.ok(batalha.p.noChao);
assert.equal(batalha.gastos, batalha.base + historico.filter((t) => t === 'nota').length * 100);
console.log('Batalha final concluída. Limite', batalha.limite, 'Gastos Totais', batalha.gastos);
