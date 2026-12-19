'use strict';
const $ = (id) => document.getElementById(id);
const reais = (n) =>
  'R$ ' + n.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

let som = true,
  ctx,
  pausado = false,
  inicio = true,
  tempoDica = 0,
  abalo = 0;
function audio() {
  if (!window.AudioContext) return;
  if (!ctx) ctx = new AudioContext();
  if (ctx.state === 'suspended') ctx.resume();
}
function tocar(tipo) {
  if (!som || !ctx) return;
  const notas = {
    nota: [784, 1175],
    tiro: [355, 611],
    acerto: [247, 134],
    rasgar: [145, 85, 610],
    rtx: [494, 784, 988, 1568],
    alerta: [392, 262, 392],
    carimbo: [98, 62, 41],
    mudanca: [146, 185, 220, 294],
    explodir: [75, 98, 131, 262, 392, 523, 659, 784],
    buzina: [392, 494, 392],
    recarga: [392, 587, 784],
    torque: [196, 392, 784, 1568],
    turbo: [196, 294, 392, 587],
    rampa: [230, 345],
    estilo: [523, 784, 1047],
    impacto: [88, 56],
    controle: [523, 659, 784, 1046],
    stomp: [170, 88],
    dano: [155, 117, 78],
    pulo: [285, 463],
    abrir: [352, 440],
    venceu: [523, 659, 784, 1046, 784, 1046],
    perdeu: [330, 262, 196, 110],
  }[tipo];
  if (!notas) return;
  notas.forEach((f, i) => {
    const o = ctx.createOscillator(),
      g = ctx.createGain(),
      fim = ['perdeu', 'venceu'].includes(tipo);
    const t = ctx.currentTime + i * (fim ? 0.15 : 0.065);
    o.type = tipo === 'buzina' ? 'triangle' : ['dano', 'stomp'].includes(tipo) ? 'sawtooth' : 'sine';
    o.frequency.value = f;
    g.gain.setValueAtTime(0.001, t);
    g.gain.exponentialRampToValueAtTime(0.079, t + 0.009);
    g.gain.exponentialRampToValueAtTime(0.0001, t + (fim ? 0.4 : 0.18));
    o.connect(g);
    g.connect(ctx.destination);
    o.start(t);
    o.stop(t + 0.45);
  });
}
let scene = new THREE.Scene(),
  camera = new THREE.PerspectiveCamera(35, 1, 0.1, 60);
function criarRenderer() {
  try {
    return new THREE.WebGLRenderer({
      canvas: $('view'),
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance',
    });
  } catch (err) {
    $('game').innerHTML =
      '<div id="overlay"><section class="dialog"><h2>WebGL 2 indisponível</h2><p>Abra o jogo no Chrome ou Edge com a aceleração gráfica ativada.</p></section></div>';
    throw err;
  }
}
const renderer = criarRenderer();
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
let stage = 1,
  jogo = new Partida(evento),
  rodovia,
  motor;
let loja,
  heroi,
  sombra,
  seta,
  esfera,
  camX = 4.35,
  camY = 1.84,
  dist = 11.6,
  efeitos = [],
  ultimo = 0,
  acumulado = 0;
function tamanho() {
  const a = innerWidth / innerHeight;
  camera.aspect = a;
  camera.updateProjectionMatrix();
  renderer.setPixelRatio(
    Math.min(window.devicePixelRatio, 1.5, Math.sqrt(3100000 / (innerWidth * innerHeight))),
  );
  renderer.setSize(innerWidth, innerHeight, false);
  dist = 11.6 * Math.min(1.68, Math.max(0.94, 1.49 / a));
}
function hud() {
  $('limit').textContent = reais(jogo.limite);
  $('spent').textContent = reais(jogo.gastos);
  document
    .querySelectorAll('.bar i')
    .forEach((e, i) => e.classList.toggle('empty', i >= jogo.limite / (stage === 3 ? 500 : 1000)));
}
function dica(txt, seg = 2.5) {
  $('tip').textContent = txt;
  $('tip').style.opacity = 1;
  tempoDica = seg;
}
function evento(tipo, x, y) {
  tocar(tipo);
  hud();
  if (tipo === 'venceu' || tipo === 'perdeu') {
    tempoDica = 0;
    $('tip').style.opacity = 0;
    modal();
    return;
  }
  if (stage === 3) return eventoEV(tipo, x);
  if (stage === 4) return eventoFinal(tipo, x, y);
  if (tipo === 'abrir') return;
  if (tipo === 'impacto') abalo = 0.16;
  if (tipo === 'estilo') dica('Empinada!  +250 de estilo', 0.95);
  if (tipo === 'turbo') dica('Turbo!  Você está invencível', 1.15);
  if (tipo === 'dano') {
    abalo = 0.26;
    dica('− R$ 1.000,00 de limite', 1.18);
  }
  if (tipo === 'controle') dica('+ R$ 1.000,00 de limite', 1.1);
  const cor = { nota: 0xafff89, controle: 0x66eaff, stomp: 0xff7734, dano: 0xf93724 }[tipo] || 0xe9c18e;
  for (let i = 0; i < (tipo === 'stomp' ? 22 : 9); i++) {
    const m = new THREE.Mesh(esfera, loja.mat(cor, null, true));
    m.position.set(x, y, 0.23);
    m.scale.setScalar(0.03 + Math.random() * 0.049);
    scene.add(m);
    efeitos.push({
      m,
      vx: Math.random() * 5 - 2.5,
      vy: Math.random() * 3.65,
      t: 0.24 + Math.random() * 0.29,
    });
  }
}
function modal() {
  manager.reset();
  const fim = jogo.estado !== 'jogo',
    v = jogo.estado === 'venceu';
  $('overlay').hidden = !fim && !pausado;
  $('resume').hidden = fim;
  const pista = stage === 2,
    proxima = v && stage < 4;
  $('nextStage').hidden = !proxima;
  $('nextStage').textContent =
    stage === 3
      ? 'Ir para a Fase 4 (O Setup Gamer)'
      : pista
        ? 'Ir para a Fase 3 (Corrida Elétrica)'
        : 'Ir para a Fase 2 (Rodovia)';
  $('restart').textContent =
    stage > 1 ? 'Reiniciar Fase ' + stage : proxima ? 'Repetir Fase 1' : 'Reiniciar';
  if (stage === 4) {
    modalFinal(fim, v);
  } else if (stage === 3) {
    $('eyebrow').textContent = !fim
      ? 'FASE 03  /  CORRIDA ELÉTRICA'
      : v
        ? 'FASE 03  /  CONCLUÍDA'
        : 'GAME OVER';
    [$('message').textContent, $('detail').textContent] = mensagemEV();
  } else {
    $('eyebrow').textContent =
      proxima && !pista
        ? 'Saindo da Loja Domingues'
        : fim
          ? v
            ? 'FASE 02  /  CONCLUÍDA'
            : 'GAME OVER'
          : pista
            ? 'FASE 02  /  A RODOVIA'
            : 'FASE 01  /  LOJA DOMINGUES';
    $('message').textContent = !fim
      ? 'Jogo pausado'
      : !v
        ? 'Cartão Bloqueado pelo Serjão!'
        : pista
          ? 'Chegou ao Shopping!'
          : 'Fatura escondida!';
    const resumo =
      'Gastos de ' + reais(jogo.gastos) + (pista ? ' · ' + jogo.estilo + ' pontos de estilo.' : '.');
    const instrucoes =
      'A moto acelera sozinha. Pule e segure a direção para a esquerda no ar para empinar. Vire à direita para baixar a frente. Nas rampas, siga sem pular.';
    if (!fim)
      $('detail').textContent = pista
        ? instrucoes + ' Pegue galões para ativar o turbo.'
        : 'Esconda a fatura no escritório à direita. Pule nas trenas e nos boletos e pegue os controles para recuperar limite. Segure o pulo na queda para planar.';
    else if (proxima) $('detail').textContent = resumo + ' ' + (pista ? instrucoesEV() : instrucoes);
    else $('detail').textContent = 'Tente de novo. ' + resumo;
  }
  if (!$('overlay').hidden)
    (proxima ? $('nextStage') : fim ? $('restart') : $('resume')).focus({ preventScroll: true });
  else document.activeElement?.blur();
  atualizarMotor();
  ultimo = performance.now();
  acumulado = 0;
}
function pausa() {
  if (jogo.estado !== 'jogo') return;
  pausado = !pausado;
  modal();
}
// A única transição para a rodovia exige a vitória da loja nesta partida.
function sairDaLoja() {
  if (stage !== 1 || jogo.estado !== 'venceu' || jogo.p.x < FASE.fim) return;
  audio();
  stage = 2;
  const saldo = jogo.gastos;
  scene = new THREE.Scene();
  camera.far = 110;
  camera.updateProjectionMatrix();
  jogo = new Corrida(evento, saldo);
  rodovia = new Rodovia(scene, jogo, heroi);
  loja = rodovia;
  seta = sombra = null;
  renderer.shadowMap.enabled = false;
  $('view').setAttribute('aria-label', 'Fase 2, rodovia até o estacionamento do Shopping');
  $('roadHud').hidden = false;

  $('help').hidden = true;
  if (ctx) {
    const o = ctx.createOscillator(),
      g = ctx.createGain(),
      f = ctx.createBiquadFilter();
    f.frequency.value = 166;
    o.type = 'sawtooth';
    g.gain.value = 0;
    o.connect(f);
    f.connect(g);
    g.connect(ctx.destination);
    o.start();
    motor = { o, g };
  }
  reiniciar();
}
$('nextStage').onclick = () => {
  if (stage === 1) sairDaLoja();
  else if (stage === 2) iniciarEletrica();
  else if (stage === 3) iniciarSetup();
};
function atualizarMotor() {
  if (!motor) return;
  const ativo = som && !pausado && jogo.estado === 'jogo';
  if (stage === 3) {
    motor.g.gain.setTargetAtTime(
      ativo && jogo.kmh > 0 ? (jogo.turbo > 0 ? 0.036 : 0.016) : 0,
      ctx.currentTime,
      0.06,
    );
    motor.o.frequency.setTargetAtTime(84 + jogo.kmh * 1.94, ctx.currentTime, 0.09);
    return;
  }
  motor.g.gain.setTargetAtTime(ativo ? 0.035 : 0, ctx.currentTime, 0.06);
  motor.o.frequency.setTargetAtTime(
    23 + jogo.kmh * 0.34 + Math.sin(jogo.tempo * 18) * 1.35,
    ctx.currentTime,
    0.06,
  );
}
function painelRodovia() {
  $('kmh').textContent = Math.round(jogo.kmh);
  $('meters').textContent = Math.floor(jogo.metros).toLocaleString('pt-BR') + ' m';
  $('styleScore').textContent = jogo.estilo;
  $('progress').style.width = (100 * jogo.metros) / PISTA.fim + '%';
  $('boost').textContent = jogo.turbo > 0 ? 'TURBO' : '';
}
function reiniciar() {
  if (!heroi) return;
  if (stage === 4 && jogo.estado === 'venceu') {
    window.location.reload();
    return;
  }
  if (stage === 4 && jogo.festa > 0) return;
  pausado = false;
  manager.setStage(stage);
  jogo.reiniciar();
  hud();
  modal();
  camX = inicioX();
  camY = 1.84;
  inicio = true;
  heroi.giro.rotation.y = MODELO.anguloParado;
  heroi.fase = heroi.corrida = heroi.asas = 0;
  abalo = tempoDica = 0;
  for (const e of efeitos) scene.remove(e.m);
  efeitos = [];
  $('tip').style.opacity = 0;
  $('help').style.opacity = stage === 1 ? 1 : 0;
  if (stage === 4) {
    inicio = false;
    $('game').classList.remove('comemorando');
    loja.resetFesta();
    loja.partes.length = 0;
    loja.camX = 8.8;
    painelFinal();
  }
  if (stage === 3) {
    inicio = false;
    loja.giro = loja.timer = 0;
    loja.fov = 55;
    for (const f of loja.fumos) f.s.visible = false;
    painelEV();
  }
  if (stage === 2) {
    inicio = false;
    painelRodovia();
    dica('Rodovia  •  Pule e segure ← para empinar', 2.35);
    for (const f of rodovia.moto.fumaca) {
      f.vida = 0;
      f.m.visible = false;
    }
    ultimo = performance.now();
  }
}
$('restart').onclick = reiniciar;
$('resume').onclick = pausa;
$('pause').onclick = pausa;
$('audio').onclick = () => {
  som = !som;
  $('waves').setAttribute('d', som ? 'M16 8Q20 12 16 16M19 5Q26 12 19 19' : 'M16 9L22 15M22 9L16 15');
  $('audio').setAttribute('aria-label', som ? 'Desativar som' : 'Ativar som');
  $('audio').blur();
  if (som) {
    audio();
    tocar('nota');
  }
};
const manager = new InputManager();
const input = manager.input;
for (const type of ['keydown', 'pointerdown'])
  window.addEventListener(type, audio, { capture: true, once: true });
window.addEventListener('blur', () => {
  manager.reset();
  if (!pausado && !inicio && jogo.estado === 'jogo') pausa();
});
function iniciarMovimento() {
  inicio = false;
  dica('Esconda a fatura no escritório  →', 2.55);
  $('help').style.opacity = 0;
}
function confirmar() {
  if (!$('overlay').hidden) {
    if (pausado) pausa();
    else if (!$('nextStage').hidden) $('nextStage').click();
    else reiniciar();
  } else if (inicio) iniciarMovimento();
  else if ((stage === 3 || stage === 4) && jogo.pronta) jogo.pronta = false;
}
function passo(dt) {
  const direcao = Number(input.right) - Number(input.left);
  const pulo = manager.take('jump');
  const ataque = manager.take('attack');
  const boost = manager.take('boost');
  if (inicio && (direcao || pulo)) iniciarMovimento();
  if (stage === 3) {
    jogo.passo(dt, { direcao, acelerar: input.up, frear: input.down, boost: boost || input.boost });
    return;
  }
  const x = jogo.p.x;
  if (stage === 4 && ataque) jogo.pedido = 0.13;
  jogo.passo(dt, { direcao, pulo, planar: input.glide, ataque: input.attack || jogo.pedido > 0 });
  if (stage === 4) return;
  if (stage === 2) {
    if (x < PISTA.escala * 135 && jogo.p.x >= PISTA.escala * 135)
      dica('Rampa de MDF • Siga sem pular', 1.26);
    return;
  }
  for (const aviso of [27.7, 68.3])
    if (x < aviso && jogo.p.x >= aviso) dica('Pule na borda e segure o pulo para planar', 3.6);
  if (x < 16.4 && jogo.p.x >= 16.4) dica('Pegue o controle para recuperar R$ 1.000', 2.35);
  if (x < 82 && jogo.p.x >= 82) dica('Quase lá! Corra até a porta do escritório', 2.7);
}
function inicioX() {
  return 1.25 + Math.min(3.1, 1.85 * camera.aspect);
}
function desenhar(dt) {
  const p = jogo.p,
    t = jogo.tempo,
    damp = THREE.MathUtils.damp;
  if (stage === 3 || stage === 4) {
    abalo = Math.max(0, abalo - dt);
    loja.atualizar(jogo, dt, camera, abalo);
    if (stage === 3) painelEV();
    else painelFinal();
  } else if (stage === 2) {
    abalo = Math.max(0, abalo - dt);
    rodovia.atualizar(jogo, dt, camera, abalo);
    painelRodovia();
  } else {
    heroi.animar(p, t, dt);
    const ahead = Math.min(2.75, 1.48 * camera.aspect);
    camX = damp(camX, Math.min(94, Math.max(inicioX(), p.x + ahead)), 6.8, dt);
    camY = damp(camY, 1.84 + Math.max(0, p.y - 0.15) * 0.474, 5.2, dt);
    abalo = Math.max(0, abalo - dt);
    camera.position.set(
      camX + abalo * (Math.random() - 0.5),
      camY + dist * 0.106 + abalo * (Math.random() - 0.5),
      dist,
    );
    camera.rotation.x = -Math.atan(0.106);
    loja.sol.position.x = camX + 4;
    loja.sol.target.position.x = camX;
    loja.po.position.x = Math.sin(t * 0.4) * 0.48;
    loja.po.position.y = Math.sin(t * 0.57) * 0.27;
    seta.visible = inicio;
    seta.position.set(p.x, p.y + 2.25 + 0.066 * Math.sin(4 * t), 0);
    let topo = -4;
    for (const [a, b, y] of jogo.pisos)
      if (p.x >= a && p.x <= b && p.y >= y - 0.01) topo = Math.max(topo, y);
    sombra.position.set(p.x, topo + 0.012, 0);
    sombra.visible = topo > -3;
    for (const e of jogo.inimigos) {
      const m = e.mesh;
      m.visible = !e.morto && Math.abs(e.x - camX) < 17;
      m.position.set(e.x, e.y, 0);
      if (e.tipo === 'trena') {
        loja.animarTrena(m, e, t);
        e.sombra.visible = m.visible;
        e.sombra.position.set(e.x, e.h + 0.018, 0.01);
      } else {
        m.rotation.z = 0.15 * Math.sin(t * 4.3);
        for (const s of [-1, 1]) m.userData[s].rotation.z = s * 0.57 * Math.sin(13 * t);
      }
    }
    for (const i of jogo.itens) {
      const m = i.mesh;
      m.visible = !i.pego && Math.abs(i.x - camX) < 17;
      m.position.set(i.x, i.y + Math.sin(t * 3 + i.x) * 0.083, 0);
      m.rotation.z = 0.105 * Math.sin(t * 2.35 + i.x) + 0.12;
      m.rotation.y = 0.31 * Math.sin(2.12 * t + i.x);
    }
  }
  for (const e of efeitos) {
    e.m.position.x += e.vx * dt;
    e.m.position.y += e.vy * dt;
    e.vy -= 9.7 * dt;
    e.t -= dt;
    e.m.rotation.z += dt * 9;
    e.m.scale.multiplyScalar(Math.exp(-dt * 2.4));
    if (e.t <= 0) scene.remove(e.m);
  }
  efeitos = efeitos.filter((e) => e.t > 0);
  if ((tempoDica -= dt) <= 0) $('tip').style.opacity = 0;
  renderer.render(scene, camera);
}
function loop(now) {
  manager.updateGamepad();
  if (manager.take('start')) confirmar();
  const dt = Math.min(0.08, Math.max(0, (now - ultimo) / 1000));
  ultimo = now;
  if (!pausado && jogo.estado === 'jogo') {
    acumulado += dt;
    while (acumulado >= 1 / 120) {
      passo(1 / 120);
      acumulado -= 1 / 120;
    }
    desenhar(dt);
  }
  atualizarMotor();
  requestAnimationFrame(loop);
}
async function iniciar() {
  await Promise.all([document.fonts.load('24px Label'), document.fonts.load('24px Anton')]).catch(
    () => {},
  );
  tamanho();
  window.addEventListener('resize', tamanho);
  loja = new Loja(scene);
  heroi = new Zumpa(scene, loja.chapa());
  sombra = loja.sombraMovel(1.65, 0.93);
  seta = new THREE.Mesh(new THREE.ConeGeometry(0.146, 0.195, 4), loja.mat(0xffce22, null, true));
  seta.rotation.z = Math.PI;
  scene.add(seta);
  esfera = new THREE.BoxGeometry(1, 1, 1);
  for (const i of jogo.itens) i.mesh = loja.item(i.tipo);
  for (const e of jogo.inimigos) {
    e.mesh = loja.inimigo(e.tipo);
    if (e.tipo === 'trena') e.sombra = loja.sombraMovel(1.15, 0.66);
  }
  camX = inicioX();
  hud();
  ultimo = performance.now();
  requestAnimationFrame(loop);
}
iniciar();
