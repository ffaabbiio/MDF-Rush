// Calibração do GLB. Medidas em metros, ângulos em radianos.
const MODELO = {
  arquivo: './assets/personagem.glb',
  scale: 1,
  yOffset: 0,
  rotacao: { x: 0, y: 0, z: 0 },
  frenteDireita: Math.PI / 2, // eixo local +Z aponta para +X
  anguloParado: 0.76,
  alturaChapa: 2.012,
  // Deslocamento do piloto em relação ao centro da moto.
  riderOffsetX: -0.32,
  riderOffsetY: -0.115,
};

class Zumpa {
  constructor(scene, chapa) {
    this.raiz = new THREE.Group();
    scene.add(this.raiz);
    this.giro = new THREE.Group();
    this.raiz.add(this.giro);
    this.giro.rotation.y = MODELO.anguloParado;
    this.chapa = chapa;
    this.raiz.add(chapa);
    chapa.visible = false;
    this.provisorio = this.fallback();
    this.giro.add(this.provisorio);
    this.fase = 0;
    this.corrida = 0;
    this.asas = 0;
    this.clipes = {};
    this.status = 'carregando';
    const aviso = document.getElementById('modeloStatus');
    const texto = document.getElementById('modeloTexto');
    const escolher = document.getElementById('escolher');
    const loader = new THREE.GLTFLoader();
    const falha = (e) => {
      console.warn('Modelo indisponível. Usando o boneco provisório.', e);
      this.status = 'alternativo';
      texto.textContent = 'Zumpa não carregou. Boneco provisório em uso.';
      escolher.hidden = false;
      aviso.hidden = false;
    };
    const pronto = (gltf) => {
      try {
        const modelo = gltf.scene;
        if (!modelo.getObjectByProperty('isMesh', true)) throw Error('GLB sem malha');
        modelo.updateMatrixWorld(true);
        this.ossos = {};
        this.sorrisos = [];
        modelo.traverse((n) => {
          if (n.isMesh) {
            n.castShadow = true;
            const indice = n.morphTargetDictionary?.Sorriso;
            if (indice !== undefined) this.sorrisos.push({ malha: n, indice });
            n.frustumCulled = false;
          }
          if (!n.isBone) return;
          const nome = n.name.replace(/^mixamorig:?/i, '');
          const pai = n.parent.getWorldQuaternion(new THREE.Quaternion());
          this.ossos[nome] = { n, q: n.quaternion.clone(), pai, inverso: pai.clone().invert() };
        });
        this.mixer = new THREE.AnimationMixer(modelo);
        for (const clip of gltf.animations) {
          const nome = clip.name.split('|').pop().toLowerCase();
          if (['idle', 'run', 'jump'].includes(nome)) this.clipes[nome] = this.mixer.clipAction(clip);
        }
        const ajuste = new THREE.Group();
        ajuste.rotation.set(MODELO.rotacao.x, MODELO.rotacao.y, MODELO.rotacao.z);
        ajuste.position.y = MODELO.yOffset;
        ajuste.scale.setScalar(MODELO.scale);
        ajuste.add(modelo);
        this.giro.add(ajuste);
        this.giro.remove(this.provisorio);
        this.modelo = modelo;
        this.status = 'glb';
        aviso.hidden = true;
      } catch (e) {
        falha(e);
      }
    };
    document.getElementById('modeloLocal').onchange = async (ev) => {
      const arquivo = ev.target.files[0];
      if (!arquivo) return;
      ev.target.value = '';
      escolher.hidden = true;
      texto.textContent = 'Carregando personagem…';
      try {
        pronto(await loader.parseAsync(await arquivo.arrayBuffer(), ''));
      } catch (erro) {
        falha(erro);
      }
    };
    if (window.GLB_PORTATIL) {
      try {
        const bruto = atob(window.GLB_PORTATIL);
        window.GLB_PORTATIL = null;
        const bytes = new Uint8Array(bruto.length);
        for (let i = 0; i < bruto.length; i++) bytes[i] = bruto.charCodeAt(i);
        loader.parse(bytes.buffer, '', pronto, falha);
      } catch (erro) {
        falha(erro);
      }
    } else loader.load(MODELO.arquivo, pronto, undefined, falha);
  }
  fallback() {
    const g = new THREE.Group();
    function p(x, y, z, w, h, d, color) {
      const m = new THREE.Mesh(
        new THREE.RoundedBoxGeometry(w, h, d, 2, 0.08),
        new THREE.MeshStandardMaterial({ color }),
      );
      m.position.set(x, y, z);
      m.castShadow = true;
      g.add(m);
      return m;
    }
    const pele = 0xe5a078;
    p(0, 1.03, 0, 0.58, 0.72, 0.41, 0x263b9a);
    p(0, 0.62, 0, 0.55, 0.35, 0.4, 0x242332);
    p(0, 1.59, 0, 0.39, 0.42, 0.38, pele);
    p(0, 1.76, -0.01, 0.42, 0.2, 0.42, 0x241c23);
    p(0, 1.47, 0.12, 0.38, 0.15, 0.24, 0x322226);
    this.pernas = [];
    for (const s of [-1, 1]) {
      p(0.09 * s, 1.62, 0.19, 0.044, 0.05, 0.02, 0x111111);
      p(0.35 * s, 1, 0, 0.15, 0.66, 0.19, pele).name = 'braco' + s;
      this.pernas.push(p(0.15 * s, 0.27, 0, 0.2, 0.54, 0.23, pele));
    }
    return g;
  }
  // Aplica a rotação no referencial do personagem, preservando o repouso de cada osso.
  osso(nome, x = 0, y = 0, z = 0) {
    const o = this.ossos[nome];
    if (!o) return;
    const d = new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, z, 'XYZ'));
    o.n.quaternion.copy(o.inverso).multiply(d).multiply(o.pai).multiply(o.q);
  }
  // Alinha o eixo do osso com uma direção no espaço local do GLB.
  orientar(nome, x, y, z) {
    const o = this.ossos[nome];
    if (!o) return;
    const n = o.n;
    n.quaternion.copy(o.q);
    n.parent.updateWorldMatrix(true, false);
    const inv = new THREE.Matrix4().copy(n.parent.matrixWorld).invert().multiply(this.modelo.matrixWorld);
    const dir = new THREE.Vector3(x, y, z).transformDirection(inv);
    const eixo = new THREE.Vector3(0, 1, 0).applyQuaternion(o.q);
    n.quaternion.premultiply(new THREE.Quaternion().setFromUnitVectors(eixo, dir));
  }
  pilotar(t, angulo, volante = false) {
    this.chapa.visible = false;
    this.raiz.position.set(MODELO.riderOffsetX, MODELO.riderOffsetY, 0);
    this.raiz.visible = true;
    this.giro.rotation.y = MODELO.frenteDireita;
    this.giro.position.y = 0;
    if (!this.modelo) {
      for (const s of [-1, 1]) {
        const m = this.provisorio.getObjectByName('braco' + s);
        m.rotation.x = -1.63;
        m.position.set(0.28 * s, 1.35, 0.3);
        const perna = this.pernas[s > 0 ? 1 : 0];
        perna.position.set(0.245 * s, 0.575, 0.34);
        perna.rotation.x = -0.65;
      }
      return;
    }
    if (this.atual) {
      this.mixer.stopAllAction();
      this.atual = null;
    }
    this.osso('Spine', 0.066 + 0.01 * Math.sin(t * 6));
    this.osso('Spine2', 0.013);
    this.osso('Head', -0.045 + angulo * 0.62, -0.09);
    this.modelo.updateWorldMatrix(true, false);
    for (const s of [-1, 1]) {
      const lado = s > 0 ? 'Left' : 'Right';
      this.orientar(lado + 'UpLeg', s * 0.135, -0.112, 0.395);
      this.orientar(lado + 'Leg', s * 0.02, -0.406, 0.134);
      this.osso(lado + 'Foot', 0.02);
      this.orientar(lado + 'Arm', s * (volante ? 0.061 : 0.13), volante ? -0.158 : -0.088, 0.214);
      this.orientar(lado + 'ForeArm', s * (volante ? -0.078 : 0.012), volante ? 0.131 : 0.164, 0.208);
      this.orientar(lado + 'Hand', 0, 0.036, 0.1);
      for (const dedo of ['Index', 'Middle', 'Ring', 'Pinky']) {
        this.osso(lado + 'Hand' + dedo + '1', 0.53);
        this.osso(lado + 'Hand' + dedo + '2', 0.73);
      }
    }
  }
  desmontar() {
    this.raiz.scale.setScalar(1);
    for (const [i, s] of [-1, 1].entries()) {
      const braco = this.provisorio.getObjectByName('braco' + s);
      braco.rotation.set(0, 0, 0);
      braco.position.set(0.35 * s, 1, 0);
      this.pernas[i].rotation.x = 0;
      this.pernas[i].position.set(0.15 * s, 0.27, 0);
    }
  }
  expressao(valor) {
    for (const { malha, indice } of this.sorrisos ?? []) malha.morphTargetInfluences[indice] = valor;
  }
  comemorar(t, dt, salto, flexao) {
    const suave = THREE.MathUtils.smoothstep;
    const erguer = suave(t, 0.63, 1.31);
    const onda = Math.sin((t - 1.26) * 6.85);
    const ritmo = erguer * (1 - 0.62 * suave(t, 3.8, 5.3));
    this.giro.rotation.y = THREE.MathUtils.damp(this.giro.rotation.y, 0, 9, dt);
    this.giro.position.y = 0;
    this.expressao(suave(t, 0.36, 1.53));
    if (!this.modelo) {
      for (const s of [-1, 1]) {
        const braco = this.provisorio.getObjectByName('braco' + s);
        const a = s * erguer * (2.52 + 0.3 * Math.sin(7 * t + s));
        braco.rotation.z = a;
        braco.position.set(0.35 * s + 0.33 * Math.sin(a), 1.33 - 0.33 * Math.cos(a), 0);
      }
      return;
    }
    if (this.atual) {
      this.mixer.stopAllAction();
      this.atual = null;
    }
    const balanco = onda * ritmo;
    this.osso('Spine', 0.15 * flexao - 0.05 * salto, 0.085 * balanco, 0.057 * balanco);
    this.osso('Spine2', -0.025 * erguer, -0.045 * balanco);
    this.osso(
      'Head',
      -0.06 * salto + 0.047 * Math.sin(6 * t) * ritmo,
      0.065 * Math.sin(3 * t),
      -0.08 * balanco,
    );
    this.modelo.updateWorldMatrix(true, false);
    for (const s of [-1, 1]) {
      const lado = s === 1 ? 'Left' : 'Right';
      const dobra = 0.52 * flexao + salto * (0.32 + 0.12 * s);
      this.osso(lado + 'UpLeg', -dobra, 0, -s * 0.07);
      this.osso(lado + 'Leg', 2 * dobra + 0.19 * salto);
      this.osso(lado + 'Foot', -dobra + 0.25 * salto);
      const a = erguer * (2.17 + 0.24 * salto + 0.27 * ritmo * Math.sin(6.85 * t + s));
      const cotovelo = erguer * (2.84 + 0.51 * balanco * s + 0.16 * Math.sin(t * 9)) + 0.18;
      this.orientar(lado + 'Arm', s * Math.sin(a + 0.18), -Math.cos(a + 0.18), 0.12);
      this.orientar(lado + 'ForeArm', s * Math.sin(cotovelo), -Math.cos(cotovelo), 0.32);
      this.orientar(lado + 'Hand', s * Math.sin(cotovelo + 0.18 * balanco * s), -Math.cos(cotovelo), 0.22);
      for (const dedo of ['Index', 'Middle', 'Ring', 'Pinky']) {
        this.osso(lado + 'Hand' + dedo + '1', 0.22);
        this.osso(lado + 'Hand' + dedo + '2', 0.27);
      }
    }
  }
  animar(p, t, dt) {
    const lerp = THREE.MathUtils.damp;
    const v = Math.abs(p.vx) / FASE.velocidade;
    this.corrida = lerp(this.corrida, p.noChao ? v : 0, 18, dt);
    this.asas = lerp(this.asas, p.planando ? 1 : 0, 32, dt);
    this.fase += dt * (5 + 9 * v);
    const c = this.corrida,
      a = this.asas,
      passo = Math.sin(this.fase),
      ar = !p.noChao;
    this.raiz.position.set(p.x, p.y, 0);
    this.raiz.visible = p.inv <= 0 || Math.floor(p.inv * 12) % 2 === 0;
    const alvo = p.lado * (v > 0.04 || ar ? MODELO.frenteDireita : MODELO.anguloParado);
    this.giro.rotation.y = lerp(this.giro.rotation.y, alvo, 16, dt);
    this.chapa.visible = p.planando;
    this.chapa.position.x = p.lado * 0.19;
    this.chapa.position.y = MODELO.alturaChapa + 0.03 * Math.sin(7 * t);
    this.chapa.rotation.z = -p.lado * 0.06 + 0.035 * Math.sin(6 * t);
    if (!this.modelo) {
      this.pernas.forEach((m, i) => (m.position.z = (i ? 1 : -1) * 0.26 * passo * c));
      return;
    }
    const acao = this.clipes[ar ? 'jump' : v > 0.05 ? 'run' : 'idle'];
    if (acao !== this.atual) {
      if (acao) {
        acao.reset().play();
        if (this.atual) this.atual.crossFadeTo(acao, 0.13, false);
      } else this.mixer.stopAllAction();
      this.atual = acao;
    }
    if (acao) {
      this.giro.position.y = 0;
      this.mixer.update(dt);
      return;
    }
    this.giro.position.y = c * (0.073 * Math.cos(this.fase * 2) - 0.065);
    this.osso('Spine', 0.035 + 0.19 * c + 0.048 * Math.sin(t * 2.8), -0.14 * passo * c);
    this.osso('Spine2', 0.015, 0.27 * passo * c);
    this.osso(
      'Head',
      -0.16 * c - 0.034 * Math.sin(t * 2.8),
      p.lado * 0.27 * (1 - c) * (ar ? 0 : 1) - 0.13 * passo * c,
    );
    for (const s of [-1, 1]) {
      const side = s === 1 ? 'Left' : 'Right';
      const swing = s * passo;
      const perna = ar ? (s === 1 ? -0.85 : 0.28) + a * 0.29 : -0.13 * c - 0.71 * swing * c;
      const dobra = ar
        ? s === 1
          ? 0.93
          : 1.13
        : 0.09 + c * (0.2 + 0.98 * Math.max(0, -s * Math.cos(this.fase)));
      this.osso(side + 'UpLeg', perna, 0, -s * 0.055);
      this.osso(side + 'Leg', dobra);
      this.osso(side + 'Foot', ar ? 0.12 : -0.18 * c - 0.18 * dobra);
      const braco = ar ? (s === 1 ? -0.9 : 0.58) * (1 - a) : 0.11 + 0.73 * swing * c;
      this.osso(side + 'Arm', braco, 0, s * ((ar ? -0.21 : -0.58) + a * 2.42));
      this.osso(side + 'ForeArm', -0.21 - 0.88 * c - 0.29 * (ar ? 1 - a : 0), 0, s * 0.03);
    }
    if (p.braco > 0 && !p.planando) {
      const golpe = Math.min(1, p.braco * 7);
      this.osso('RightArm', -1.42 * golpe, 0, 0.21);
      this.osso('RightForeArm', -0.31 * golpe);
    }
  }
}
