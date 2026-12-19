const provocacoesEV = [
  'Tchau, BYD!',
  'Bateria fraca, hein, Zumpa?',
  'Sente esse perfume de gasolina!',
  'Aqui tem pistão, não tem tomada!',
  'Até a próxima tomada!',
  'TOMA FUMAÇA',
];
let proximaFalaEV = Math.floor(Math.random() * provocacoesEV.length);

function mostrarProvocacao(j) {
  if (j.tempo < j.falaAte) return;
  if (!j.falasPendentes) {
    $('callout').textContent = '';
    return;
  }
  j.falasPendentes--;
  const fala = provocacoesEV[proximaFalaEV];
  proximaFalaEV = (proximaFalaEV + 1) % provocacoesEV.length;
  $('callout').textContent = fala;
  j.falaAte = j.tempo + (fala.length > 22 ? 2 : 1.45);
}

function instrucoesEV() {
  const comandos = manager.pads.size
    ? 'Acelere com RT, freie com LT e use B ou LB para o torque.'
    : manager.coarse.matches
      ? 'Use ACELERAR, FREAR e TORQUE à direita.'
      : 'Acelere com W, freie com S e use Espaço ou Shift para o torque.';
  return (
    'Termine entre os três primeiros. ' +
    comandos +
    ' Entre na faixa verde à direita para recarregar a bateria e repor os dois impulsos. Se a bateria zerar, a corrida acaba.'
  );
}
function iniciarEletrica() {
  if (stage !== 2 || jogo.estado !== 'venceu' || jogo.metros < PISTA.fim) return;
  audio();
  stage = 3;
  if (motor) {
    motor.o.stop();
    motor = null;
  }
  if (ctx) {
    const o = ctx.createOscillator(),
      g = ctx.createGain();
    o.type = 'sine';
    g.gain.value = 0;
    o.connect(g);
    g.connect(ctx.destination);
    o.start();
    motor = { o, g };
  }
  scene = new THREE.Scene();
  camera.far = 310;
  camera.fov = 55;
  camera.updateProjectionMatrix();
  jogo = new Eletrica(evento, jogo.gastos);
  loja = new Autodromo(scene, jogo, heroi);
  rodovia = null;
  $('game').classList.add('ev');
  $('view').setAttribute(
    'aria-label',
    'Corrida elétrica. Recarregue à direita e termine entre os três primeiros.',
  );
  $('evHud').hidden = false;
  document.querySelector('#roadHud .route span:last-child').textContent =
    'CHEGADA · ' + EV.distancia.toLocaleString('pt-BR') + ' m';
  document
    .querySelector('.bar')
    .replaceChildren(...Array.from({ length: 10 }, () => document.createElement('i')));
  reiniciar();
}
function painelEV() {
  const j = jogo;
  $('electricStart').hidden = !j.pronta;
  if (j.pronta)
    $('electricStart').lastElementChild.textContent =
      (manager.pads.size ? 'RT para largar' : 'Acelere para largar') + ' · 3 voltas · Termine no top 3';
  $('kmh').textContent = Math.round(j.kmh);
  $('meters').textContent =
    'VOLTA ' + j.volta + '/' + EV.voltas + ' · ' + Math.floor(j.metros).toLocaleString('pt-BR') + ' m';
  $('progress').style.width = (100 * j.metros) / EV.distancia + '%';
  $('rank').textContent = j.posicao + 'º';
  $('level').style.width = j.bateria + '%';
  $('level').style.background = j.bateria < 25 ? '#ff4e49' : j.bateria < 52 ? '#ffd432' : '#47ed96';
  $('charge').classList.toggle('critico', j.bateria < 25 && j.box?.fase !== 'carga');
  $('percent').textContent =
    (j.box?.fase === 'carga'
      ? Math.floor(j.bateria)
      : j.bateria > 0
        ? Math.max(1, Math.floor(j.bateria))
        : 0) + '%';
  $('smog').style.opacity = Math.min(0.82, j.fumaca * 0.86 + Math.max(0, (j.nuvem || 0) - j.tempo));
  $('cargasEV').textContent = j.cargas + '/' + EV.cargasTorque;
  $('torqueEV').disabled =
    !j.cargas || j.intervalo > 0 || !j.bateria || !!(j.box && j.box.fase !== 'saida');
  $('boost').textContent =
    j.turbo > 0 ? '⚡ TORQUE' : j.cargas && j.intervalo > 0 ? Math.ceil(j.intervalo) + ' s' : '';
  if (j.tempo >= (j.corAte || 0)) $('rank').style.color = '';
  mostrarProvocacao(j);
  const proximo = EV.boxes.find((b) => b - j.metros >= EV.faixaVerde.fim);
  let aviso = '';
  if (j.box?.fase === 'entrada') aviso = 'BOX EV · FRENAGEM AUTOMÁTICA';
  else if (j.box?.fase === 'carga')
    aviso = '⚡ RECARREGANDO · ' + (EV.tempoRecarga - j.box.tempo).toFixed(1).replace('.', ',') + ' s';
  else if (!j.bateria) aviso = 'SEM BATERIA';
  else if (!j.box && proximo - j.metros <= EV.faixaVerde.inicio)
    aviso = 'RECARGA · ENTRE NA FAIXA VERDE →';
  else if (!j.box && proximo - j.metros < EV.faixaVerde.inicio + 125)
    aviso = 'FAIXA VERDE EM ' + Math.ceil(proximo - j.metros - EV.faixaVerde.inicio) + ' m →';
  else if (j.bateria < 25 && proximo) aviso = 'BATERIA BAIXA · PROCURE RECARGA!';
  $('warning').textContent = aviso;
  $('warning').style.color = j.bateria < 25 && !j.box ? '#ff8468' : '';
}
function eventoEV(tipo, valor) {
  if (tipo === 'posicao') {
    $('rank').style.color = valor < 0 ? '#7dff8e' : '#ff595a';
    jogo.corAte = jogo.tempo + 0.53;
  } else if (tipo === 'buzina') {
    // Limita a fila para não prolongar as provocações muito além da saída do box.
    jogo.falasPendentes = Math.min(2, jogo.falasPendentes + 1);
    mostrarProvocacao(jogo);
    jogo.nuvem = jogo.tempo + 0.72;
  } else if (tipo === 'dano') {
    abalo = 0.31;
    dica('Batida  − R$ 500,00', 0.82);
  } else if (tipo === 'controle') dica('+ R$ 1.000,00 de limite', 1);
  else if (tipo === 'torque') dica('⚡ TORQUE INSTANTÂNEO', 1.12);
}
function mensagemEV() {
  const j = jogo;
  if (j.estado === 'jogo') return ['Jogo pausado', instrucoesEV()];
  const titulo =
    j.estado === 'venceu'
      ? j.posicao === 1
        ? 'Campeão da corrida!'
        : 'Zumpa no pódio!'
      : {
          cartao: 'Bateu o carro e o Serjão bloqueou o cartão!',
          bateria: 'Sem bateria!',
          podio: 'Fora do pódio!',
        }[j.motivo];
  const dica =
    j.estado === 'venceu'
      ? 'Agora enfrente o Extrato Gigante no quarto gamer. Segure o ataque para atirar e pule para desviar dos boletos.'
      : j.motivo === 'bateria'
        ? 'O carro parou na pista. Entre na faixa verde à direita antes de a bateria zerar.'
        : 'Termine em 1º, 2º ou 3º para vencer.';
  return [
    titulo,
    j.posicao +
      'º de 12 · ' +
      Math.floor(j.metros).toLocaleString('pt-BR') +
      ' m · ' +
      reais(j.gastos) +
      ' em gastos. ' +
      dica,
  ];
}
