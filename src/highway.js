// Estrada e paisagem. Compartilha com a loja as geometrias em lotes, materiais e coletáveis.
class Rodovia extends Loja {
  constructor(scene, jogo, heroi) {
    super(scene, false);
    this.fim = PISTA.fim * PISTA.escala;
    this.planoDeFundo();
    this.asfalto(jogo);
    this.paisagem();
    this.destino();
    this.agrupar(false);
    for (const e of jogo.perigos) {
      if (e.tipo === 'boleto') e.mesh = this.inimigo('boleto');
      if (e.tipo === 'carro') e.mesh = this.carro(e.indice);
    }
    for (const i of jogo.itens) i.mesh = i.tipo === 'turbo' ? this.galao() : this.item(i.tipo);
    this.moto = new Cruiser(scene, this, heroi);
  }
  planoDeFundo() {
    const T = THREE;
    this.scene.add(new T.HemisphereLight(0xffede5, 0xc8bcdb, 1.86));
    this.sol = new T.DirectionalLight(0xffb775, 3.4);
    this.scene.add(this.sol, this.sol.target);
    const frente = new T.DirectionalLight(0xfff3e0, 1.55);
    frente.position.set(-1, 5, 6);
    this.scene.add(frente);
    const ceu = this.textura(2048, 1024, (c, w, h) => {
      const f = c.createLinearGradient(0, 0, 0, h);
      for (const [p, cor] of [
        [0, '#603576'],
        [0.16, '#cc5367'],
        [0.3, '#f98248'],
        [0.48, '#ffcf76'],
        [0.6, '#ffab65'],
        [1, '#61374d'],
      ])
        f.addColorStop(p, cor);
      c.fillStyle = f;
      c.fillRect(0, 0, w, h);
      const x = w * 0.734,
        y = h * 0.365,
        g = c.createRadialGradient(x, y, 50, x, y, 466);
      g.addColorStop(0, '#fff7a5');
      g.addColorStop(0.29, '#ffdf705e');
      g.addColorStop(1, '#ff8a3400');
      c.fillStyle = g;
      c.fillRect(0, 0, w, h);
      c.beginPath();
      c.arc(x, y, 88, 0, 7);
      c.fillStyle = '#fffcd1';
      c.fill();
      for (let i = 0; i < 51; i++) {
        c.fillStyle = this.rand() < 0.4 ? '#ec685b42' : '#ffcb8b48';
        const x = this.rand() * w,
          y = 50 + this.rand() * 375;
        c.beginPath();
        c.ellipse(x, y, 15 + this.rand() * 172, 1 + this.rand() * 5, -0.022, 0, 7);
        c.fill();
      }
    });
    this.scene.background = ceu;
    // Mantém o disco solar redondo também em telas largas.
    this.ajustarSol = (aspect) => {
      const view = Math.min(1, aspect / 2);
      ceu.repeat.set(view, Math.min(1, 2 / aspect));
      ceu.offset.set((1 - view) * 0.734, (1 - ceu.repeat.y) * 0.635);
    };
    this.morros = [];
    for (let k = 0; k < 3; k++) {
      const mat = this.mat([0xe47c57, 0xbb565a, 0x713955][k], null, true);
      const vertices = [],
        indices = [];
      for (let i = 0; i <= 1100; i++) {
        const x = i * 0.36 - 54;
        const y =
          1.1 -
          k * 1.14 +
          1.14 * Math.sin(x * 0.36 + k) +
          1.75 * Math.sin(x * 0.157 + 2 * k) +
          0.49 * Math.cos(x * 0.88) +
          this.rand() * 0.3;
        vertices.push(x, y, 0, x, -18, 0);
        const a = 2 * i;
        if (i) indices.push(a - 2, a - 1, a, a, a - 1, a + 1);
      }
      const geo = new T.BufferGeometry();
      geo.setAttribute('position', new T.Float32BufferAttribute(vertices, 3));
      geo.setIndex(indices);
      this.morros.push(this.mesh(this.scene, geo, mat, 0, 0, -48 + k * 8));
    }
    // Torres ao fundo, com janelas acesas e antenas.
    const janela = this.mat(0xffb465, null, true);
    for (let x = -36; x < this.fim + 40; x += 1.5 + this.rand() * 2) {
      const z = -27 + 7 * this.rand(),
        h = 1 + this.rand() * 4 + 1.7 * Math.cos(x * 0.11);
      const mat = this.mat(this.rand() > 0.52 ? 0x56324e : 0x854255, null, true);
      this.box(x, h * 0.5 - 4, z, 2, h + 4, 2, mat);
      this.box(x, h - 1.77, z, 1.27, 0.56, 1.4, mat);
      this.box(x, h - 1.42, z, 0.047, 1.5, 0.04, mat);
      for (let k = 0; k < 4; k++)
        for (let l = 1; l < 8; l++)
          if (this.rand() < 0.39)
            this.box(x - 0.71 + 0.464 * k, h - 2 - l * 0.4, z + 1.015, 0.19, 0.13, 0.02, janela);
    }
    this.box(175, -4.26, -16, 440, 4, 18, this.mat(0x4a2c41, null, true));
  }
  paisagem() {
    const T = THREE;
    const escuro = this.mat(0x2b263b, null, true),
      folha = new T.IcosahedronGeometry(1, 0);
    for (let x = -21; x < this.fim + 18; x += 1.2 + this.rand() * 4.6) {
      const z = -6 - this.rand() * 9,
        h = 0.7 + this.rand() * 3.2;
      this.box(x, h * 0.5 - 1.6, z, 0.23, h + 2, 0.23, escuro);
      for (let k = 0; k < 5; k++) {
        const a = k * 1.257;
        this.lote(
          folha,
          this.mat([0x35253d, 0x39283f, 0x502e42][k % 3], null, true),
          x + Math.cos(a) * 0.68,
          h - 0.87 + Math.sin(a) * 0.51,
          z + this.rand(),
          0.96,
          1,
          1,
          this.rand(),
          0,
          a,
        );
      }
    }
    for (let x = -9; x < this.fim; x += 15.4) {
      this.box(x, 2.33, -4, 0.108, 5.06, 0.13, escuro);
      this.box(x + 0.45, 5.1, -4, 1.13, 0.102, 0.108, escuro, 0.52);
      this.box(x + 1.14, 5.36, -4, 0.91, 0.17, 0.32, escuro);
      this.box(x + 1.2, 5.255, -4, 0.76, 0.05, 0.34, this.mat(0xfff5bc, null, true));
      this.face(x + 1.19, 5.17, -3.8, 2.1, 1.35, this.brilho);
    }
    for (const [m, linha, extra] of [
      [13, 'LOJA DOMINGUES', '←   2 KM'],
      [91, 'SHOPPING', 'SAÍDA   →'],
      [221, 'RODOVIA', 'BR  •  101'],
      [312, 'SHOPPING', '700 m  →'],
      [518, 'SHOPPING', '500 m  →'],
      [701, 'SHOPPING', '300 m  →'],
      [911, 'SHOPPING', '100 m  →'],
    ]) {
      this.placaVia(m * PISTA.escala, linha, extra);
    }
  }
  placaVia(x, linha, extra) {
    const mapa = this.textura(768, 272, (c, w, h) => {
      c.fillStyle = '#075e57';
      c.fillRect(0, 0, w, h);
      c.strokeStyle = '#fff9df';
      c.lineWidth = 9;
      c.strokeRect(10, 10, w - 20, h - 20);
      c.textAlign = 'center';
      c.fillStyle = '#fffdf1';
      c.font = '100px Label';
      c.fillText(linha, w / 2, 118, w - 56);
      c.fillStyle = '#ffdb65';
      c.font = '78px Label,Arial';
      c.fillText(extra, w / 2, 223, w - 60);
    });
    for (const s of [-1, 1]) this.box(x + s * 1.47, 1.4, -3.6, 0.11, 4.5, 0.11, 0x443749);
    this.box(x, 3.26, -3.55, 4.42, 1.59, 0.11, 0x362838);
    this.face(x, 3.26, -3.485, 4.37, 1.55, mapa);
  }
  asfalto(j) {
    const T = THREE;
    const pav = this.textura(768, 384, (c, w, h) => {
      c.fillStyle = '#373648';
      c.fillRect(0, 0, w, h);
      for (let i = 0; i < 32000; i++) {
        c.fillStyle = this.rand() < 0.5 ? '#fffade16' : '#090c2224';
        c.fillRect(this.rand() * w, this.rand() * h, 2 + this.rand() * 4, 1.9);
      }
      for (const y of [60, 165, 239, 318]) {
        c.fillStyle = '#17111e39';
        c.fillRect(0, y, 768, 19);
      }
    });
    const asfalto = this.mat(0xffffff, pav),
      faixa = this.mat(0xffc137, null, true);
    const chao = (a, b) => {
      const n = Math.ceil((b - a) / 8),
        d = (b - a) / n;
      for (let i = 0; i < n; i++) {
        const x = a + (i + 0.5) * d;
        this.box(x, -0.224, 0, d + 0.005, 0.448, 5.34, asfalto);
        this.box(x, -0.97, 0, d + 0.005, 1.48, 5.22, 0x181928);
        for (const z of [1.28, 1.55]) this.box(x, 0.006, z, d + 0.004, 0.012, 0.109, faixa);
        this.box(x, 0.005, -2.21, d, 0.01, 0.084, 0xffe5c1);
        this.box(x, -0.147, 2.684, d, 0.12, 0.04, 0x68606a);
        this.box(x, -0.15, 2.709, 0.22, 0.085, 0.019, faixa);
      }
      for (let x = a + 0.75; x < b; x += 3.8) {
        this.box(x, 0.007, -1.48, 1.33, 0.015, 0.116, 0xfdf1e5);
      }
    };
    let anterior = -30;
    const buracos = j.perigos.filter((e) => ['obras', 'vao'].includes(e.tipo)).sort((a, b) => a.x - b.x);
    for (const e of buracos) {
      const a = e.x - e.largura,
        b = e.x + e.largura;
      chao(anterior, a);
      anterior = b;
      this.box(e.x, -1.6, 0, b - a, 0.51, 5.2, 0x22182c);
      for (const x of [a - 0.19, b + 0.19]) {
        this.face(x, 0.023, 0, 0.38, 5.25, this.listras, -Math.PI / 2);
        this.cone(x, -1.03);
        this.cone(x, 1);
      }
    }
    chao(anterior, this.fim + 36);
    this.box(155, 0.51, -2.57, 374, 0.29, 0.09, 0x635969);
    this.box(155, 0.66, -2.57, 374, 0.045, 0.15, 0xb89683);
    for (let x = -20; x < 342; x += 2.55) {
      this.box(x, 0.23, -2.6, 0.11, 0.96, 0.11, 0x332c40);
      this.box(x, 0.53, -2.51, 0.175, 0.094, 0.029, faixa);
    }
    for (const e of j.perigos)
      if (e.tipo === 'cones') for (const x of [-0.59, 0, 0.59]) this.cone(e.x + x, 0);
    for (const r of j.rampas) {
      const h = PISTA.altura,
        l = PISTA.subida;
      for (let k = 0; k < 10; k++) {
        const w = l * (1 - k / 10);
        this.box(
          r.x - w / 2,
          ((k + 0.48) * h) / 10,
          0,
          w,
          h / 10 - 0.014,
          1.68,
          this.mat(0xc88b57, this.madeira),
        );
      }
      this.box(
        r.x - l / 2,
        h / 2 + 0.023,
        0,
        Math.hypot(l, h),
        0.116,
        1.8,
        this.mat(0xffd080, this.madeira),
        Math.atan2(h, l),
      );
      for (let k = 0; k < 3; k++)
        for (const s of [-1, 1]) {
          const x = r.x - 0.42 - k * 0.58,
            y = 0.45 - 0.059 * k;
          this.box(x, y + s * 0.108, 0.863, 0.356, 0.084, 0.035, faixa, -s * 0.75 + 0.22);
        }
    }
  }
  cone(x, z) {
    const laranja = this.mat(0xff5213, null, true);
    this.box(x, 0.052, z, 0.54, 0.1, 0.51, 0x311f2c);
    this.box(x, 0.108, z, 0.49, 0.062, 0.48, laranja);
    if (!this.partesCone)
      this.partesCone = Array.from(
        { length: 5 },
        (_, k) => new THREE.CylinderGeometry(0.191 - 0.034 * (k + 1), 0.191 - 0.034 * k, 0.124, 12),
      );
    this.partesCone.forEach((geo, i) =>
      this.lote(geo, i % 2 ? 0xfff9e4 : laranja, x, 0.195 + i * 0.123, z, 1, 1, 1),
    );
  }
  carro(i) {
    const T = THREE,
      g = new T.Group();
    this.scene.add(g);
    const cor = [0x256cb0, 0xea4724, 0xffaf21][i % 3],
      vidro = 0x18213a;
    const caixa = (x, y, z, w, h, d, mat, r = 0.035) => this.bloco(g, x, y, z, w, h, d, mat, r);
    caixa(0, 0.472, 0, 2.95, 0.548, 1.32, cor, 0.144);
    caixa(-0.12, 0.892, 0, 1.86, 0.658, 1.19, cor, 0.23);
    caixa(-0.12, 0.923, 0, 1.72, 0.451, 1.213, vidro, 0.133);
    caixa(-0.18, 0.918, 0.619, 0.079, 0.496, 0.056, cor);
    caixa(-0.36, 0.637, 0.671, 0.179, 0.039, 0.036, vidro);
    caixa(0.61, 0.637, 0.671, 0.179, 0.039, 0.036, vidro);
    caixa(0.0, 0.295, 0.671, 2.85, 0.102, 0.051, 0x161f2f);
    caixa(0.62, 0.779, 0.695, 0.208, 0.102, 0.16, cor);
    caixa(-0.15, 0.528, 0.672, 0.014, 0.344, 0.014, 0x332238);
    caixa(-1.353, 0.35, 0.61, 0.285, 0.067, 0.149, 0x929bae);
    caixa(1.353, 0.35, 0.61, 0.285, 0.067, 0.149, 0x929bae);
    for (const dx of [-0.49, 0.194]) {
      caixa(dx, 1, 0.617, 0.043, 0.312, 0.018, 0x49536c, 0.004).rotation.z = -0.46;
      caixa(dx + 0.086, 1, 0.617, 0.015, 0.312, 0.018, 0x49536c, 0.004).rotation.z = -0.46;
    }
    for (const s of [-1, 1]) {
      for (const z of [-0.65, 0.65]) {
        const pos = [s * 0.958, 0.284, z];
        this.mesh(g, new T.CylinderGeometry(0.286, 0.286, 0.182, 24), 0x171625, ...pos).rotation.x =
          Math.PI / 2;
        this.mesh(g, new T.CylinderGeometry(0.156, 0.156, 0.19, 20), 0xabb0be, ...pos).rotation.x =
          Math.PI / 2;
        this.mesh(g, new T.CylinderGeometry(0.071, 0.071, 0.206, 20), 0x3b3d4b, ...pos).rotation.x =
          Math.PI / 2;
      }
      this.bloco(
        g,
        s * 1.365,
        0.571,
        0.614,
        0.195,
        0.149,
        0.1,
        this.mat(s < 0 ? 0xff2819 : 0xffefd4, null, true),
        0.025,
      );
    }
    this.mesh(g, this.plano, this.mat(0xffffff, this.sombra, true, true), 0, 0.014, 0).rotation.x =
      -Math.PI / 2;
    g.children.at(-1).scale.set(4, 2, 1);
    return g;
  }
  galao() {
    const T = THREE,
      g = new T.Group();
    this.scene.add(g);
    this.bloco(g, 0, 0, 0, 0.625, 0.72, 0.34, 0xe72b16, 0.085);
    this.bloco(g, 0.166, 0.394, 0, 0.241, 0.133, 0.228, 0x181925, 0.028).rotation.z = -0.42;
    this.bloco(g, -0.134, 0.403, 0, 0.322, 0.091, 0.138, 0xff5721, 0.028);
    const logo = this.textura(128, 160, (c, w, h) => {
      c.fillStyle = '#41182a';
      c.fillRect(0, 0, w, h);
      c.fillStyle = '#ffe632';
      c.beginPath();
      for (const [x, y] of [
        [69, 11],
        [21, 93],
        [58, 93],
        [45, 150],
        [108, 63],
        [72, 63],
        [88, 11],
      ])
        c.lineTo(x, y);
      c.fill();
    });
    this.mesh(g, new T.PlaneGeometry(0.37, 0.48), this.mat(0xffffff, logo, true), 0, 0, 0.18);
    this.mesh(
      g,
      new T.PlaneGeometry(2.36, 2.36),
      this.mat(0xffffff, this.brilho, true, true),
      0,
      0,
      -0.21,
    );
    return g;
  }
  destino() {
    const x = this.fim;
    this.box(x + 2, 2, -5.7, 17, 5.05, 3.8, 0x613956);
    this.box(x + 2, 4.5, -3.7, 17.2, 0.23, 1.1, 0xf7bb50);
    for (let i = -4; i < 10; i++) {
      this.box(x + i, 1.43, -3.74, 0.92, 2.74, 0.135, this.mat(i % 3 ? 0xf59852 : 0xffda96, null, true));
      this.box(x + i, 1.91, -3.6, 1, 0.062, 0.1, 0x32253f);
    }
    const t = this.textura(1024, 192, (c, w, h) => {
      c.fillStyle = '#1a293d';
      c.fillRect(0, 0, w, h);
      c.fillStyle = '#4580dc';
      c.fillRect(12, 12, 170, 168);
      c.fillStyle = 'white';
      c.font = '149px Label';
      c.fillText('P', 60, 147);
      c.font = '132px Label';
      c.fillText('SHOPPING', 363, 141);
      c.fillStyle = '#ffbc34';
      c.font = 'bold 102px Arial';
      c.fillText('→', 846, 126);
    });
    this.face(x + 1, 3.59, -3.47, 7.36, 1.38, t);
    const entrada = this.textura(640, 110, (c, w, h) => {
      c.fillStyle = '#154b52';
      c.fillRect(0, 0, w, h);
      c.font = '78px Label';
      c.fillStyle = '#fffce1';
      c.textAlign = 'center';
      c.fillText('ESTACIONAMENTO', 320, 82, 590);
    });
    this.face(x + 1, 2.48, -3.4, 4.46, 0.77, entrada);
    for (const dx of [-2.2, 4.2]) {
      this.box(x + dx, 1.2, -3.24, 0.23, 2.4, 0.22, 0x342635);
      this.box(x + dx, 2.44, -3.24, 0.39, 0.17, 0.39, this.mat(0xffeda3, null, true));
      this.face(x + dx, 2.42, -3, 2, 2, this.brilho);
    }
    for (let q = 0; q < 6; q++) this.box(x - 3 + q * 1.52, 0.02, 0, 0.143, 0.022, 5, 0xffeac3, 0, 0.43);
  }
  atualizar(j, dt, camera, abalo) {
    this.ajustarSol(camera.aspect);
    const a = camera.aspect,
      dist = 13.6 * Math.min(1.8, Math.max(1, 1.63 / a));
    const ahead = Math.min(3.67, dist * a * 0.146, Math.max(0.35, dist * a * 0.305 - 2.85));
    const cx = j.metros * PISTA.escala + ahead;
    const tremor = () => abalo * (Math.random() - 0.5);
    camera.position.set(cx + tremor(), 2.04 + dist * 0.118 + j.p.y * 0.43 + tremor(), dist);
    camera.rotation.x = -Math.atan(0.118);
    this.sol.position.set(cx + 6, 4, -4);
    this.sol.target.position.x = cx;
    this.morros.forEach((m, i) => (m.position.x = cx * (0.89 - i * 0.21)));
    this.moto.atualizar(j, dt);
    const t = j.tempo;
    for (const e of j.perigos) {
      if (!e.mesh) continue;
      const m = e.mesh;
      m.visible = Math.abs(e.x - cx) < 24;
      m.position.set(e.x, e.y, 0);
      if (e.tipo === 'boleto') {
        m.rotation.z = 0.17 * Math.sin(4 * t);
        for (const s of [-1, 1]) m.userData[s].rotation.z = s * 0.56 * Math.sin(t * 14);
      }
    }
    for (const i of j.itens) {
      const m = i.mesh;
      m.visible = !i.pego && Math.abs(i.x - cx) < 21;
      m.position.set(i.x, i.y + 0.061 * Math.sin(t * 4 + i.x), 0);
      m.rotation.z = 0.14 * Math.sin(t * 3 + i.x);
      m.rotation.y = 0.24 * Math.sin(t * 2 + i.x);
    }
  }
}
