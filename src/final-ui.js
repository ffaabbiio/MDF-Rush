function iniciarSetup() {
  if (
    stage !== 3 ||
    jogo.estado !== 'venceu' ||
    jogo.metros < EV.distancia ||
    jogo.posicao > 3 ||
    !jogo.paradas
  )
    return;
  audio();
  if (motor) {
    motor.o.stop();
    motor = null;
  }
  stage = 4;
  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(35, innerWidth / innerHeight, 0.1, 130);
  jogo = new Batalha(evento, jogo.gastos);
  loja = new SetupGamer(scene, heroi);
  $('game').classList.replace('ev', 'final');
  $('smog').style.opacity = 0;
  $('roadHud').hidden = $('evHud').hidden = true;
  $('bossHud').hidden = false;
  $('view').setAttribute(
    'aria-label',
    'O Setup Gamer. Derrote o Extrato Gigante do Serjão com rolos de fita de borda.',
  );
  document
    .querySelector('.bar')
    .replaceChildren(...Array.from({ length: 5 }, () => document.createElement('i')));
  document.querySelector('header').append(document.querySelector('.spend'));
  reiniciar();
}
function painelFinal() {
  const j = jogo;
  $('hpText').textContent = j.percentual + '%';
  $('hp').style.width = j.percentual + '%';
  $('billTrack').setAttribute('aria-valuenow', j.percentual);
  $('pattern').textContent = j.b.vida
    ? ['', 'I   /   CHUVA DE BOLETOS', 'II   /   CARIMBO NEGADO!', 'III   /   JUROS COMPOSTOS'][j.fase]
    : 'FATURA QUITADA';
  $('rapid').textContent =
    j.rajada > 0 && !j.festa ? 'RTX  •  RAJADA   ' + j.rajada.toFixed(1).replace('.', ',') + ' s' : '';
  const hint = $('combatHint');
  hint.classList.toggle('aviso', !!j.aviso && !j.vulneravel);
  hint.textContent = j.pronta
    ? manager.pads.size
      ? 'A para pular e planar · X ou RB para atacar'
      : manager.coarse.matches
        ? 'Segure ATACAR para lançar fitas'
        : 'A / D   Mover      Espaço   Pular e planar      E ou clique   Atirar'
    : j.aviso;
}
function modalFinal(fim, venceu) {
  $('game').classList.toggle('zerou', venceu);
  $('total').hidden = !venceu;
  $('eyebrow').textContent = venceu ? 'VITÓRIA FINAL' : fim ? 'GAME OVER' : 'FASE 04  /  O SETUP GAMER';
  $('message').textContent = venceu
    ? 'VOCÊ VENCEU A FATURA!'
    : fim
      ? 'Cartão bloqueado pelo Serjão!'
      : 'Jogo pausado';
  $('detail').textContent = venceu
    ? 'O Zumpa escondeu o extrato, garantiu a Harley, o carro elétrico, o PC Gamer e o PS5... até o próximo fechamento do cartão na Loja Domingues!'
    : (fim ? 'Restam ' + jogo.percentual + '% da fatura. ' : '') +
      'Segure o ataque para lançar fitas. Pule com Espaço e segure para planar. Pegue uma RTX para disparar mais rápido.';
  if (venceu) {
    $('total').textContent = 'Gastos Totais  •  ' + reais(jogo.gastos);
    $('restart').textContent = 'Jogar Novamente (Desde a Fase 1)';
  }
}
function eventoFinal(tipo, x, y) {
  if (tipo === 'explodir') {
    $('game').classList.add('comemorando');
    abalo = 0.58;
    loja.chuva(x, y, 245);
    tempoDica = 0;
  }
  if (tipo === 'acerto' || tipo === 'rasgar') {
    loja.chuva(x, y, tipo === 'rasgar' ? 21 : 8);
  }
  if (tipo === 'carimbo') {
    abalo = 0.3;
    loja.chuva(x, y, 19);
  }
  if (tipo === 'dano') {
    abalo = 0.23;
    dica('− ' + reais(FINAL.danoRecebido) + ' de limite', 0.92);
  }
  if (tipo === 'controle') dica('+ R$ 1.000,00 de limite', 1);
  if (tipo === 'nota') dica('+ R$ 100,00 em gastos', 0.92);
}
