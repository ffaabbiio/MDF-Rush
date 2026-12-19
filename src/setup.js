// Cenário do quarto. A jogabilidade fica no plano Z=0, com a mesa em Y=0.
class SetupGamer extends Loja {
  constructor(scene, heroi) {
    super(scene, false);
    this.heroi = heroi;
    scene.add(heroi.raiz);
    heroi.desmontar();
    this.relogio = 0;
    this.fans = [];
    this.teclas = [];
    this.partes = [];
    this.azul = this.mat(0x40faff, null, true);
    this.rosa = this.mat(0xff39cc, null, true);
    this.rgb = new THREE.MeshBasicMaterial({ color: 0x4dfcff });
    this.halo = this.textura(128, 128, (c) => {
      const g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
      g.addColorStop(0, '#fff');
      g.addColorStop(0.32, '#ffffff66');
      g.addColorStop(1, '#ffffff00');
      c.fillStyle = g;
      c.fillRect(0, 0, 128, 128);
    });
    scene.background = new THREE.Color(0x09091c);
    scene.add(new THREE.HemisphereLight(0xcad9ff, 0xaa7dcd, 1.63));
    for (const [x, y, z, cor, f] of [
      [3, 8, 6, 0xfff1db, 2.15],
      [-7, 3, -5, 0x1dadff, 3.6],
      [8, 4, -6, 0xff1b9d, 3.2],
    ]) {
      const l = new THREE.DirectionalLight(cor, f);
      l.position.set(x, y, z);
      scene.add(l);
    }
    this.luzFesta = new THREE.DirectionalLight(0xffeee3, 0);
    this.luzFesta.position.set(-1, 1, 4);
    scene.add(this.luzFesta);
    this.quarto();
    this.monitor();
    this.gabinete();
    this.mesa();
    this.agrupar(false);
    this.sombraP = this.sombraMovel(1.66, 0.94);
    this.sombraB = this.sombraMovel(4, 1.7);
    this.extrato = new Extrato3D(this);
    this.pools = {};
    this.fragmentos = new THREE.InstancedMesh(this.cubo, this.mat(0xffffff, null, true), 300);
    this.fragmentos.frustumCulled = false;
    this.fragmentos.count = 0;
    scene.add(this.fragmentos);
  }
  grupo(x = 0, y = 0, z = 0, pai = this.scene) {
    const g = new THREE.Group();
    pai.add(g);
    g.position.set(x, y, z);
    return g;
  }
  luz(pai, x, y, z, w, h, cor, opacity = 0.45) {
    const m = this.mesh(
      pai,
      this.plano,
      new THREE.MeshBasicMaterial({
        map: this.halo,
        color: cor,
        transparent: true,
        opacity,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
      x,
      y,
      z,
    );
    m.scale.set(w, h, 1);
    return m;
  }
  texto(txt, cor = '#fff', fundo = null, w = 512, h = 100) {
    return this.textura(w, h, (c) => {
      if (fundo) {
        c.fillStyle = fundo;
        c.fillRect(0, 0, w, h);
      }
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillStyle = cor;
      c.font = 'italic ' + Math.round(0.84 * h) + 'px Label';
      c.fillText(txt, w / 2, h * 0.51, w * 0.94);
    });
  }
  etiqueta(pai, mapa, x, y, z, w, h) {
    const m = this.mesh(pai, this.plano, this.mat(0xffffff, mapa, true, true), x, y, z);
    m.scale.set(w, h, 1);
    return m;
  }
  quarto() {
    this.box(8, 5, -12, 65, 28, 0.4, 0x110c28);
    for (let i = -12; i <= 30; i += 0.66) this.box(i, 6, -11.68, 0.27, 25, 0.19, 0x191131);
    for (const x of [-1, 18]) {
      for (let i = 0; i < 5; i++) {
        this.box(x + i * 0.84, 7.63, -11.23, 0.092, 7, 0.08, i % 2 ? this.rosa : this.azul, -0.55);
      }
    }
    this.luz(this.scene, 5, 7, -11, 25, 15, 0x6531ff, 0.77);
    this.luz(this.scene, 20, 6, -10, 20, 13, 0xe6158c, 0.66);
    // Encosto esportivo com almofada, aberturas para cintos e abas laterais.
    const chair = this.grupo(15.4, 2.45, -8.9);
    chair.rotation.y = -0.32;
    this.bloco(chair, 0, 0, 0, 4.39, 10.4, 1.52, 0x111123, 0.69);
    this.bloco(chair, 0, 1, 0.59, 3.45, 7.3, 0.7, 0x28243e, 0.33);
    this.bloco(chair, 0, 3.65, 0.97, 3.28, 1.38, 0.68, 0x101023, 0.32);
    for (const s of [-1, 1]) {
      this.bloco(chair, 1.83 * s, 0.22, 0.86, 0.84, 7.2, 0.87, 0x621895, 0.35).rotation.z = -s * 0.1;
      this.bloco(chair, 2.07 * s, 0.22, 1.23, 0.075, 7, 0.09, this.rosa).rotation.z = -s * 0.1;
      this.bloco(chair, 0.87 * s, 2.34, 1.04, 1.11, 0.64, 0.3, 0x090815, 0.13).rotation.z = s * 0.23;
    }
    this.etiqueta(chair, this.texto('RUSH', '#d097ff'), 0, 3.66, 1.33, 1.95, 0.68);
    // Console com duas carenagens curvas envolvendo o núcleo escuro.
    const ps = this.grupo(18.15, 3.35, -3.85);
    ps.rotation.y = -0.44;
    this.bloco(ps, 0, -0.25, 0, 1.18, 6.86, 3.07, 0x0a0d22, 0.25);
    this.bloco(ps, 0, -3.65, 0, 2.18, 0.28, 3.31, 0x14132b, 0.13);
    for (const s of [-1, 1]) {
      const geo = new THREE.BoxGeometry(0.133, 7.46, 3.56, 1, 26, 4),
        pos = geo.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const y = pos.getY(i),
          z = pos.getZ(i);
        pos.setX(i, pos.getX(i) + s * (0.72 + 0.035 * y * y + 0.079 * z));
        pos.setY(i, y + 0.13 * z);
      }
      geo.computeVertexNormals();
      this.mesh(ps, geo, 0xe9e9ff);
      this.bloco(ps, 0.556 * s, -0.18, 1.51, 0.049, 6.27, 0.08, this.azul);
    }
    for (let i = 0; i < 3; i++) this.bloco(ps, 0, -1.34 + i * 0.42, 1.56, 0.13, 0.27, 0.05, 0x68789a);
    this.luz(ps, 0, 2.34, 1.77, 2.83, 4.67, 0x174aff, 0.48);
    // Rodapé e canais de fios.
    for (let i = 0; i < 3; i++)
      this.box(8, 0.48 + i * 0.22, -6.58, 34, 0.069, 0.19, i === 1 ? this.azul : this.rosa);
  }
  monitor() {
    const g = this.grupo(8.62, 5.08, -6.15);
    this.bloco(g, 0, -3.3, -0.22, 1.4, 4, 0.5, 0x101126, 0.17);
    this.bloco(g, 0, 0, -0.1, 12.68, 5.29, 0.43, 0x0c0a19, 0.2);
    this.bloco(g, 0, -2.45, 0.11, 12.04, 0.045, 0.044, this.rgb);
    this.luz(g, 0, 0, -0.56, 22, 13, 0xa32dff, 0.82);
    const tela = this.textura(1536, 600, (c, w, h) => {
      const grad = c.createLinearGradient(0, 0, 0, h);
      ['#0b102e', '#331575', '#a32d92', '#331564', '#100f35'].forEach((v, i) =>
        grad.addColorStop(i / 4, v),
      );
      c.fillStyle = grad;
      c.fillRect(0, 0, w, h);
      for (let i = 0; i < 250; i++) {
        c.fillStyle = '#edf1ff88';
        c.fillRect(this.rand() * w, this.rand() * 315, 2, 2);
      }
      c.fillStyle = '#ff5c96';
      c.beginPath();
      c.arc(762, 304, 202, 0, 7);
      c.fill();
      for (let i = 0; i < 13; i++) {
        c.fillStyle = '#501768';
        c.fillRect(500, 162 + i * 19, 534, 2 + i * 0.69);
      }
      for (let x = 0; x < w; x += 43) {
        const top = 326 - (this.rand() * 175 * Math.abs(x - 760)) / 760;
        c.fillStyle = '#16123d';
        c.fillRect(x, top, 44, 98 + 315 - top);
        for (let y = top + 6; y < 361; y += 13) {
          c.fillStyle = this.rand() > 0.5 ? '#25dfef' : '#ab44cb';
          c.fillRect(x + 7, y, 12, 3);
        }
      }
      c.strokeStyle = '#603ab2';
      c.lineWidth = 3;
      c.beginPath();
      for (let x = -4800; x < 6500; x += 190) {
        c.moveTo(768, 358);
        c.lineTo(x, 600);
      }
      for (let y = 372; y < 600; y += (y - 350) * 0.3) {
        c.moveTo(0, y);
        c.lineTo(w, y);
      }
      c.stroke();
      c.fillStyle = '#0a0d2aeb';
      c.fillRect(190, 100, 1156, 246);
      c.strokeStyle = '#35ffef';
      c.lineWidth = 5;
      c.strokeRect(190, 100, 1156, 246);
      c.fillStyle = '#fff';
      c.textAlign = 'center';
      c.font = '64px Label';
      c.fillText('—  LOJA DOMINGUES  —', 768, 304);
    });
    this.etiqueta(g, tela, 0, 0, 0.14, 12.23, 4.75);
    this.aprovada = this.etiqueta(
      g,
      this.texto('COMPRA APROVADA', '#57ffdb', null, 1200, 145),
      0,
      1.01,
      0.17,
      8.58,
      0.97,
    );
    this.aprovada.renderOrder = 1;
  }
  gabinete() {
    const g = this.grupo(0.06, 3.78, -4.55);
    g.rotation.y = 0.28;
    this.bloco(g, 0, 0, 0, 4.19, 9.1, 3.91, 0x0d1026, 0.2);
    this.bloco(g, 0, 0.02, 1.98, 3.76, 8.64, 0.12, 0x09091b, 0.052);
    for (const s of [-1, 1]) {
      this.bloco(g, s * 1.86, 0, 2.06, 0.047, 8.52, 0.07, this.rgb);
      for (let i = -2; i <= 2; i++) this.bloco(g, 2.1 * s, 0, i * 0.61, 0.055, 8.4, 0.07, 0x343155);
    }
    const mapa = this.textura(512, 512, (c) => {
      for (let i = 0; i < 180; i++) {
        c.strokeStyle = 'hsl(' + i * 2 + ',100%,64%)';
        c.lineWidth = 21;
        c.beginPath();
        c.arc(256, 256, 238, (i * Math.PI) / 90, ((i + 1.18) * Math.PI) / 90);
        c.stroke();
      }
    });
    for (let i = -1; i <= 1; i++) {
      const f = this.grupo(0, i * 2.76, 2.12, g);
      this.fans.push(f);
      this.etiqueta(f, mapa, 0, 0, 0.12, 2.66, 2.66);
      this.luz(f, 0, 0, 0.15, 4.7, 4.7, [0x1a96ff, 0xc612ff, 0x2fceff][i + 1], 0.67);
      for (let n = 0; n < 9; n++) {
        const a = (n * 2 * Math.PI) / 9;
        this.bloco(
          f,
          0.68 * Math.cos(a),
          0.68 * Math.sin(a),
          0,
          0.95,
          0.31,
          0.11,
          0x303967,
          0.055,
        ).rotation.z = a + 0.48;
      }
      this.mesh(f, new THREE.CircleGeometry(0.39, 32), this.rgb, 0, 0, 0.18);
      this.mesh(f, new THREE.CircleGeometry(0.32, 32), 0x101021, 0, 0, 0.19);
    }
  }
  mesa() {
    const trama = this.textura(128, 128, (c) => {
      for (let i = 0; i < 16; i++)
        for (let j = 0; j < 16; j++) {
          c.fillStyle = ['#22263d', '#1c2033', '#161a2d', '#131829'][(i + j) % 4];
          c.fillRect(i * 8, j * 8, 8, 8);
        }
    });
    trama.wrapS = trama.wrapT = THREE.RepeatWrapping;
    trama.repeat.set(20, 5);
    this.box(8.8, -0.45, -1.24, 29, 0.9, 6.45, this.mat(0xffffff, trama));
    this.box(8.8, -0.97, -1.24, 29, 0.18, 6.45, 0x060813);
    this.box(8.8, -0.24, 2, 29, 0.036, 0.062, this.azul);
    this.box(8.8, -0.81, 2, 29, 0.075, 0.062, this.rgb);
    this.luz(this.scene, 8.8, -0.22, 2.05, 33, 0.59, 0x00aeff, 0.83);
    for (const [a, b, h, tipo] of FINAL.pisos) {
      const x = (a + b) / 2,
        w = b - a;
      if (tipo === 'caixa') {
        this.box(x, h / 2, 0, w, h, 1.59, this.mat(0xb77945, this.madeira));
        for (let i = 0; i < 6; i++) this.box(x, 0.115 + i * 0.195, 0.802, w, 0.029, 0.04, 0x592736);
        for (const s of [-1, 1]) this.box(x + 0.73 * s, h / 2, 0, 0.104, h + 0.032, 1.66, 0x261831);
        this.face(
          x,
          0.63,
          0.848,
          1.37,
          0.56,
          this.texto('LOJA DOMINGUES', '#151126', '#ffc430', 512, 133),
        );
      }
      if (tipo !== 'teclado') continue;
      this.box(x, h - 0.42, 0, w + 0.11, 0.26, 1.43, 0x141431);
      this.box(x, h - 0.32, 0.704, w + 0.11, 0.064, 0.062, this.rgb);
      this.luz(this.scene, x, h - 0.31, 0.72, 4.9, 0.63, 0xa737ff, 0.65);
      const letras = a < 6 ? 'QWERTY' : 'ASDFGH';
      for (let i = 0; i < 6; i++) {
        const k = this.grupo(a + ((i + 0.5) * w) / 6, h, 0);
        this.teclas.push(k);
        this.bloco(k, 0, -0.167, 0, w / 6 - 0.036, 0.335, 1.27, 0x282548, 0.065);
        this.bloco(k, 0, -0.046, 0, w / 6 - 0.09, 0.089, 1.19, 0x53447b, 0.041);
        this.etiqueta(
          k,
          this.texto(letras[i], i % 2 ? '#7bfaff' : '#fda6ff', null, 128, 128),
          0,
          -0.164,
          0.643,
          0.299,
          0.299,
        );
      }
    }
  }

  criarObjeto(tipo) {
    if (tipo === 'controle' || tipo === 'nota') return this.item(tipo);
    if (tipo === 'boleto' || tipo === 'vertical') {
      const obj = this.inimigo('boleto');
      obj.scale.setScalar(tipo === 'vertical' ? 1.24 : 0.86);
      return obj;
    }
    const obj = this.grupo();
    if (tipo === 'fita') {
      for (const [r, t, c] of [
        [0.187, 0.077, 0xff9c17],
        [0.128, 0.024, 0xfff2bc],
        [0.251, 0.014, 0xfff04d],
      ])
        this.mesh(obj, new THREE.TorusGeometry(r, t, 10, 32), this.mat(c, null, true));
      this.bloco(obj, 0.193, 0.157, 0, 0.29, 0.063, 0.144, this.mat(0xffbc1a, null, true)).rotation.z =
        -0.59;
      this.luz(obj, 0, 0, -0.15, 1.17, 1.17, 0xffb216, 0.75);
    } else if (tipo === 'rtx') {
      this.bloco(obj, 0, 0, 0, 1.24, 0.65, 0.21, 0x171f30, 0.067);
      const verde = this.mat(0x7dff28, null, true);
      for (const x of [-0.35, 0.35]) {
        this.mesh(obj, new THREE.TorusGeometry(0.195, 0.027, 8, 24), verde, x, 0, 0.13);
        for (let i = 0; i < 4; i++)
          this.bloco(obj, x, 0, 0.137, 0.38, 0.052, 0.04, 0x779182).rotation.z = i * 0.785;
      }
      this.bloco(obj, 0, -0.34, 0, 0.84, 0.09, 0.12, 0xffbd31);
      this.etiqueta(obj, this.texto('RTX', '#10270a', '#a3ff39', 192, 72), 0, 0.395, 0.14, 0.8, 0.305);
      this.luz(obj, 0, 0, -0.25, 2.56, 1.96, 0x58ff32, 0.94);
    } else {
      const led = this.mat(0xff3922, null, true);
      for (let i = 0; i < 3; i++)
        this.bloco(obj, 0, 0.05 - i * 0.16, 0, 0.12, 0.81 - i * 0.11, 0.4, led).rotation.z =
          (i - 1) * 0.78;
      this.luz(obj, 0, 0, 0, 2, 1.67, 0xff4207, 0.95);
    }
    return obj;
  }
  objetos(j) {
    for (const pool of Object.values(this.pools)) pool.forEach((m) => (m.visible = false));
    for (const o of j.objetos) {
      const pool = (this.pools[o.tipo] ??= []);
      let m = pool.find((a) => !a.visible);
      if (!m) {
        m = this.criarObjeto(o.tipo);
        pool.push(m);
      }
      m.visible = true;
      m.position.set(o.x, o.y, 0.44);
      if (o.tipo === 'fita') m.rotation.z = -o.idade * 19;
      else if (o.tipo === 'boleto' || o.tipo === 'vertical') {
        m.rotation.z = 0.21 * Math.sin(o.idade * 10);
        for (const s of [-1, 1]) m.userData[s].rotation.z = s * 0.68 * Math.sin(o.idade * 16);
      } else if (o.tipo !== 'onda') {
        m.rotation.y = 0.41 * Math.sin(o.idade * 3);
        m.position.y += 0.08 * Math.sin(o.idade * 5);
      }
    }
  }
  chuva(x, y, quantidade) {
    const cores = [0xffefac, 0xff376b, 0x26fff0, 0xffbf17, 0x974cff, 0xfdf5ff];
    for (let i = 0; i < quantidade; i++) {
      const fim = quantidade > 40;
      this.partes.push({
        x,
        y,
        z: 0.72 + this.rand(),
        vx: (this.rand() - (fim ? 0.74 : 0.5)) * (fim ? 24 : 6),
        vy: this.rand() * (fim ? 13 : 4),
        cor: i % 3 ? cores[i % 6] : 0xfff8e6,
        tempo: fim ? 2.47 : 0.44 + this.rand() * 0.19,
        ang: this.rand() * 6,
        tam: i % 3 ? 0.088 : 0.2,
      });
    }
  }
  animarChuva(dt) {
    this.partes = this.partes.filter((p) => p.tempo > 0).slice(-300);
    const m = this.fragmentos,
      o = this.dummy;
    m.count = this.partes.length;
    this.partes.forEach((p, i) => {
      p.tempo -= dt;
      p.x += p.vx * dt;
      p.vx *= Math.exp(-dt);
      p.vy -= (p.leve ? 1.6 : 12) * dt;
      p.y += p.vy * dt;
      p.ang += dt * 9;
      o.position.set(p.x, p.y, p.z);
      o.scale.set(p.tam, p.tam * 1.9, 0.013);
      o.rotation.set(p.ang, p.ang * 0.58, p.ang * 1.4);
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
      m.setColorAt(i, new THREE.Color(p.cor));
    });
    m.instanceMatrix.needsUpdate = true;
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
  }
  resetFesta() {
    this.luzFesta.intensity = 0;
    this.heroi.desmontar();
    this.heroi.expressao(0);
    this.heroi.giro.position.y = 0;
    this.heroi.giro.rotation.y = MODELO.anguloParado;
    this.proximoConfete = 0;
  }
  celebrar(j, dt, camera, h) {
    const t = j.tempoFesta,
      p = j.p;
    const suave = THREE.MathUtils.smoothstep;
    const foco = suave(t, 0.28, 2.05),
      close = suave(t, 3.25, 5.38);
    const ator = this.heroi;
    let salto = 0,
      flexao = 0;
    for (const inicio of [1.15, 2.02, 2.89]) {
      const u = (t - inicio) / 0.62;
      if (u >= 0 && u <= 1) salto = 4 * u * (1 - u);
      for (const centro of [inicio - 0.11, inicio + 0.72])
        flexao = Math.max(flexao, 1 - suave(Math.abs(t - centro), 0, 0.115));
    }
    if (p.noChao && t > 0.25) {
      ator.comemorar(t, dt, salto, flexao);
      ator.raiz.position.y += 0.54 * salto - 0.108 * flexao;
      // No chão da mesa a aproximação traz o personagem para a frente dos teclados.
      ator.raiz.position.z = (p.y === 0 ? 1.19 : 0.27) * suave(t, 0.44, 1.46);
      this.sombraP.position.z = ator.raiz.position.z;
    }
    const aberto = Math.max(3.27, 2.23 / camera.aspect);
    const retrato = Math.max(0.77, 0.59 / camera.aspect);
    const altura = THREE.MathUtils.lerp(THREE.MathUtils.lerp(h, aberto, foco), retrato, close);
    const d = altura / (2 * Math.tan((camera.fov * Math.PI) / 360));
    const x = THREE.MathUtils.lerp(camera.position.x, p.x, foco);
    const y = THREE.MathUtils.lerp(3.38, p.y + 1.28 + 0.24 * close, foco);
    const inclinacao = 0.127 - 0.095 * foco;
    camera.position.set(x, y + d * inclinacao, d + ator.raiz.position.z * foco);
    camera.rotation.x = -Math.atan(inclinacao);
    this.luzFesta.intensity = 1.12 * foco;
    if (t > 1 && t >= this.proximoConfete) {
      this.proximoConfete = t + 0.06;
      for (const s of [-1, 1])
        this.partes.push({
          x: p.x + s * (0.24 + this.rand() * 1.54),
          y: p.y + 2.7 + this.rand(),
          z: -0.32 - this.rand() * 1.5,
          vx: s * (this.rand() - 0.5),
          vy: -this.rand(),
          cor: [0xffcb25, 0xff47ac, 0x6effff, 0x9370ff][Math.floor(this.rand() * 4)],
          tempo: 3,
          ang: this.rand() * 6,
          tam: 0.017 + this.rand() * 0.025,
          leve: true,
        });
    }
  }
  atualizar(j, dt, camera, abalo) {
    this.relogio += dt;
    const { p, b } = j,
      t = this.relogio;
    const h = Math.max(10.2, 19.9 / camera.aspect),
      d = h / (2 * Math.tan((camera.fov * Math.PI) / 360));
    this.camX = THREE.MathUtils.damp(this.camX ?? 8.8, 8.8 + (p.x - 8.8) * 0.081, 4, dt);
    camera.position.set(
      this.camX + abalo * (Math.random() - 0.5),
      3.38 + d * 0.127 + abalo * (Math.random() - 0.5),
      d,
    );
    camera.rotation.set(-Math.atan(0.127), 0, 0);
    this.fans.forEach((f, i) => (f.rotation.z = (i === 1 ? -1 : 1) * t * 3.9));
    this.rgb.color.setHSL((0.52 + t * 0.115) % 1, 1, 0.62);
    this.aprovada.material.opacity = 0.33 + 0.67 * Math.pow(0.5 + 0.5 * Math.sin(t * 4), 0.34);
    if (j.tempoFesta > 0.25 && p.noChao) {
      this.heroi.raiz.position.set(p.x, p.y, 0);
      this.heroi.raiz.visible = true;
      this.heroi.chapa.visible = false;
    } else this.heroi.animar(p, j.tempo, dt);
    const pulando = j.tempoFesta >= 1.15 && j.tempoFesta < 3.51 && (j.tempoFesta - 1.15) % 0.87 < 0.62;
    for (const k of this.teclas) {
      const h = (k.userData.h ??= k.position.y);
      const pisou = !pulando && p.noChao && p.y === h && Math.abs(p.x - k.position.x) < 0.379;
      k.position.y = THREE.MathUtils.damp(k.position.y, h - (pisou ? 0.092 : 0), 22, dt);
      if (pisou) this.heroi.raiz.position.y = k.position.y;
    }
    let piso = 0;
    for (const [a, c, y] of j.pisos) if (p.x >= a && p.x <= c && p.y >= y - 0.01) piso = Math.max(piso, y);
    this.sombraP.position.set(p.x, piso + 0.014, 0);
    if (j.celebrando) this.celebrar(j, dt, camera, h);
    this.sombraB.position.set(b.x, 0.028, 0);
    this.sombraB.visible = b.vida > 0;
    this.extrato.animar(j, t);
    this.objetos(j);
    this.animarChuva(dt);
  }
}
