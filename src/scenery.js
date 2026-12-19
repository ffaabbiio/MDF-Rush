// Geometria de cenário em lotes. Elementos interativos são objetos independentes.
class Loja {
  constructor(scene, montarLoja = true) {
    this.scene = scene;
    this.cache = new Map();
    this.lotes = new Map();
    this.cubo = new THREE.BoxGeometry(1, 1, 1);
    this.cilindro = new THREE.CylinderGeometry(1, 1, 1, 24);
    this.plano = new THREE.PlaneGeometry(1, 1);
    this.dummy = new THREE.Object3D();
    this.seed = 7851;
    this.madeira = this.textura(1024, 256, (c, w, h) => {
      c.fillStyle = '#ebbc83';
      c.fillRect(0, 0, w, h);
      for (let k = 0; k < 1300; k++) {
        c.strokeStyle = this.rand() > 0.5 ? '#6f2e0c23' : '#fffcd838';
        c.lineWidth = this.rand() * 1.6;
        c.beginPath();
        const x = this.rand() * w * 1.5 - w * 0.5,
          y = this.rand() * h;
        for (let i = 0; i < 460; i += 6)
          c.lineTo(x + i, y + Math.sin((x + i) * 0.009 + Math.sin(y / 22)) * 3 + this.rand() * 0.6);
        c.stroke();
      }
    });
    this.listras = this.textura(512, 64, (c, w, h) => {
      c.fillStyle = '#ffbd18';
      c.fillRect(0, 0, w, h);
      c.fillStyle = '#19202a';
      c.transform(1, 0, -0.77, 1, 0, 0);
      for (let x = 0; x <= w; x += 128) c.fillRect(x, 0, 64, h);
    });
    this.sombra = this.textura(128, 128, (c) => {
      const g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
      g.addColorStop(0, '#160e0bbc');
      g.addColorStop(0.6, '#110e0b60');
      g.addColorStop(1, '#110e0b00');
      c.fillStyle = g;
      c.fillRect(0, 0, 128, 128);
    });
    this.brilho = this.textura(128, 128, (c) => {
      const g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
      g.addColorStop(0, '#fffde2');
      g.addColorStop(0.24, '#ffbb607a');
      g.addColorStop(1, '#ffab4100');
      c.fillStyle = g;
      c.fillRect(0, 0, 128, 128);
    });
    this.piso = this.textura(512, 128, (c, w, h) => {
      c.fillStyle = '#85909a';
      c.fillRect(0, 0, w, h);
      for (let i = 0; i < 16000; i++) {
        c.fillStyle = this.rand() > 0.55 ? '#ffffff20' : '#0000001c';
        c.fillRect(this.rand() * w, this.rand() * h, 1.7, 1.7);
      }
      c.strokeStyle = '#3c454e';
      c.lineWidth = 3;
      c.strokeRect(0, 0, w, h);
    });
    if (!montarLoja) return;
    this.luzes();
    this.galpao();
    this.plataformas();
    this.escritorio();
    this.agrupar();
    this.particulas();
  }
  rand() {
    this.seed = (Math.imul(this.seed, 1664525) + 1013904223) >>> 0;
    return this.seed / 4294967296;
  }
  textura(w, h, draw) {
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    draw(canvas.getContext('2d'), w, h);
    const t = new THREE.CanvasTexture(canvas);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    return t;
  }
  mat(color, map = null, unlit = false, trans = false) {
    if (color?.isMaterial) return color;
    const key = [color, map?.uuid, unlit, trans].join('_');
    if (!this.cache.has(key)) {
      const M = unlit ? THREE.MeshBasicMaterial : THREE.MeshLambertMaterial;
      this.cache.set(key, new M({ color, map, transparent: trans, depthWrite: !trans }));
    }
    return this.cache.get(key);
  }
  lote(geo, material, x, y, z, w, h, d, rx = 0, ry = 0, rz = 0) {
    const mat = this.mat(material),
      key = geo.id + '|' + mat.id;
    if (!this.lotes.has(key)) this.lotes.set(key, { geo, mat, matrizes: [] });
    const o = this.dummy;
    o.position.set(x, y, z);
    o.scale.set(w, h, d);
    o.rotation.set(rx, ry, rz);
    o.updateMatrix();
    this.lotes.get(key).matrizes.push(o.matrix.clone());
  }
  box(x, y, z, w, h, d, mat, rz = 0, ry = 0, rx = 0) {
    this.lote(this.cubo, mat, x, y, z, w, h, d, rx, ry, rz);
  }
  face(x, y, z, w, h, tex, rx = 0, rz = 0) {
    this.lote(this.plano, this.mat(0xffffff, tex, true, true), x, y, z, w, h, 1, rx, 0, rz);
  }
  agrupar(interior = true) {
    for (const { geo, mat, matrizes } of this.lotes.values()) {
      const m = new THREE.InstancedMesh(geo, mat, matrizes.length);
      matrizes.forEach((a, i) => m.setMatrixAt(i, a));
      m.receiveShadow = !mat.isMeshBasicMaterial;
      if (interior && geo === this.cubo) {
        // Contraste entre a área de ação e o estoque, com luz quente sob as luminárias.
        const tint = new THREE.Color();
        matrizes.forEach((a, i) => {
          const [x, y, z] = a.elements.slice(12, 15);
          const pool = 0.5 + 0.5 * Math.cos(((x + 12) * Math.PI * 2) / 6.1);
          const intensity =
            z < -2.3 ? 0.39 + 0.36 * pool + 0.13 * Math.max(0, 1 - Math.abs(y - 4) / 3) : 1;
          m.setColorAt(i, tint.setRGB(intensity, intensity, intensity + (z < -2.3 ? 0.054 : 0)));
        });
      }
      this.scene.add(m);
    }
    this.lotes.clear();
  }
  luzes() {
    const s = this.scene;
    s.background = new THREE.Color(0xcea37c);
    s.fog = new THREE.FogExp2(0xd8a576, 0.016);
    s.add(new THREE.HemisphereLight(0xfff4ec, 0xc7c8dc, 1.68));
    const key = (this.sol = new THREE.DirectionalLight(0xffdfae, 2.24));
    key.position.set(4, 9, 4.5);
    key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024);
    Object.assign(key.shadow.camera, { left: -10, right: 10, top: 8, bottom: -8, near: 0.5, far: 29 });
    key.shadow.normalBias = 0.022;
    key.shadow.bias = -0.00025;
    s.add(key, key.target);
    const rim = new THREE.DirectionalLight(0xffdda1, 1.75);
    rim.position.set(-2, 4, -5);
    s.add(rim);
    const fill = new THREE.DirectionalLight(0xfff8ee, 0.64);
    fill.position.set(0, 1, 5);
    s.add(fill);
  }
  placa(titulo, sub, cor = '#ffba24') {
    return this.textura(1024, 300, (c, w, h) => {
      c.fillStyle = '#0f212b';
      c.fillRect(0, 0, w, h);
      c.lineWidth = 8;
      c.strokeStyle = '#55636b';
      c.strokeRect(7, 7, w - 14, h - 14);
      c.fillStyle = cor;
      c.fillRect(22, 22, 219, 256);
      c.textAlign = 'center';
      c.fillStyle = '#142432';
      c.font = '171px Anton';
      c.fillText(sub, 131, 223);
      c.textAlign = 'left';
      c.fillStyle = '#fff8df';
      c.font = '114px Label';
      c.fillText(titulo, 278, 191, 545);
      c.strokeStyle = cor;
      c.lineWidth = 27;
      c.beginPath();
      c.moveTo(836, 150);
      c.lineTo(957, 150);
      c.moveTo(900, 83);
      c.lineTo(968, 150);
      c.lineTo(900, 217);
      c.stroke();
      for (const x of [36, 988])
        for (const y of [36, 264]) {
          c.fillStyle = '#bac4c1';
          c.beginPath();
          c.arc(x, y, 7, 0, 7);
          c.fill();
        }
    });
  }
  suspensa(x, y, z, nome, n, larg = 4) {
    for (const dx of [-0.39, 0.39]) this.box(x + dx * larg, y + 2.5, z, 0.035, 5, 0.035, 0x29242e);
    this.box(x, y, z, larg + 0.05, larg * 0.3, 0.14, 0x121923);
    this.face(x, y, z + 0.08, larg, (larg * 300) / 1024, this.placa(nome, n));
  }
  galpao() {
    const azul = 0x183748,
      aco = 0x315066,
      laranja = 0xc45b1a,
      fundo = 0x182934;
    const tipos = [0xb87547, 0xb9b9a6, 0x98532d, 0x5e6f75, 0xc88e5c, 0x9d886c];
    this.box(47, 5, -19, 174, 30, 1, fundo);
    this.box(47, 9.45, -5, 165, 0.5, 33, 0x332e30);
    this.box(47, -0.252, -7, 170, 0.5, 15, this.mat(0x9c8880, this.piso));
    const raio = this.textura(256, 512, (c, w, h) => {
      for (let y = 0; y < h; y++) {
        const grad = c.createLinearGradient(0, 0, w, 0);
        grad.addColorStop(0, '#ffce8000');
        grad.addColorStop(0.5, '#ffcc83');
        grad.addColorStop(1, '#ffce8000');
        c.globalAlpha = 0.23 * (1 - y / h);
        c.fillStyle = grad;
        c.fillRect(0, y, w, 1);
      }
    });
    const etiqueta = this.textura(256, 88, (c, w, h) => {
      c.fillStyle = '#e5d2af';
      c.fillRect(0, 0, w, h);
      c.fillStyle = '#291c16';
      c.font = '36px Label';
      c.fillText('MDF   •   18 mm', 14, 36);
      for (let x = 14; x < 240; x += 6) c.fillRect(x, 46, 1 + this.rand() * 4, 25);
    });
    for (let x = -21; x < 122; x += 7) {
      this.box(x, 4.5, -15, 0.35, 10, 0.44, aco);
      for (let k = 0; k < 9; k++) {
        const a = x + k * 0.77;
        for (let j = 0; j < 2; j++)
          this.box(
            a,
            4.8 + j * 1.55,
            -17,
            0.72,
            1.46,
            0.11,
            this.mat(j ? 0xffe19b : 0xffc582, null, true),
          );
        this.box(a, 1.7, -16, 0.71, 3.4, 0.15, k % 2 ? azul : aco);
      }
      this.face(x + 2, 3.7, -12, 9, 10, raio, 0, -0.51);
      this.box(x, 7.33, -5, 0.22, 0.32, 24, azul);
      this.box(x, 7.95, -5, 0.12, 0.1, 24, aco);
      for (let i = 0; i < 6; i++)
        this.box(x, 7.61, -13 + i * 3, 0.14, 0.1, 3.1, aco, 0, 0, (i % 2 ? 1 : -1) * 0.22);
    }
    // Porta-chapas com montantes perfurados, travessas e etiquetas de estoque.
    for (let i = -3; i < 19; i++) {
      const x = i * 6.8 + 2.2,
        z = i % 4 === 1 ? -8.9 : -6.8;
      if (i % 4 === 1) {
        for (let k = 0; k < 6; k++)
          this.box(x + 1.75 + k * 0.16, 1.38, -7 + k * 0.12, 0.16, 3.2, 1.6, tipos[k], 0.24);
        this.box(x - 2, 3.6, -10, 0.35, 8, 0.5, aco);
        continue;
      }
      this.face(x, 0.008, z + 1.3, 8, 4, this.sombra, -Math.PI / 2);
      this.box(x, 3.48, z - 1.46, 6.8, 7.64, 0.28, 0x13232d);
      for (const a of [x - 3.34, x + 3.34]) {
        for (const b of [z - 1.18, z + 1.18]) {
          this.box(a, 3.63, b, 0.17, 7.8, 0.21, azul);
          this.box(a - 0.062, 3.63, b + 0.109, 0.038, 7.8, 0.02, aco);
        }
        for (let y = 0.2; y < 7.32; y += 0.235) this.box(a, y, z + 1.295, 0.04, 0.102, 0.01, 0x0c1d29);
        this.box(a, 0.25, z + 1.18, 0.29, 0.51, 0.32, 0xe59a2b);
      }
      for (let j = 0; j < 5; j++) {
        const h = 0.08 + j * 1.6;
        this.box(x, h, z, 6.56, 0.16, 2.4, azul);
        this.box(x, h, z + 1.18, 6.51, 0.16, 0.13, laranja);
        this.box(x, h + 0.063, z + 1.25, 6.49, 0.026, 0.02, 0xf69037);
        this.face(x - 2.48, h, z + 1.26, 0.42, 0.126, etiqueta);
        let y = h + 0.13;
        for (let k = 0; k < 3; k++) {
          const n = 2 + Math.floor(this.rand() * 4),
            mat = tipos[Math.floor(this.rand() * tipos.length)];
          const w = 4.9 + this.rand() * 0.99;
          for (let q = 0; q < n && y < h + 1.34; q++) {
            this.box(x, y + 0.04, z + this.rand() * 0.04, w, 0.087, 2.08, mat);
            y += 0.099;
          }
          y += 0.045;
          if (y >= h + 1.32 || this.rand() < 0.25) break;
        }
      }
    }
    for (let x = -12; x < 116; x += 6.1) {
      this.box(x, 6.9, -3, 0.043, 3, 0.05, 0x272627);
      this.lote(this.cilindro, azul, x, 5.69, -3, 0.25, 0.32, 0.25);
      this.lote(new THREE.CylinderGeometry(0.19, 0.59, 0.31, 24), azul, x, 5.44, -3, 1, 1, 1);
      this.lote(this.cilindro, this.mat(0xffebaf, null, true), x, 5.27, -3, 0.56, 0.065, 0.56);
      this.face(x, 5.15, -2.39, 4, 2.8, this.brilho);
      this.face(x, 2.68, -2.38, 5.9, 5.1, raio);
    }
    for (let x = -4; x < 104; x += 10) {
      for (let k = 0; k < 5; k++) {
        const y = 0.14 + k * 0.17;
        this.box(x, y, -3.15, 3.12, 0.151, 1.25, tipos[k % 3]);
        if (k === 2) this.face(x + 0.7, y, -2.52, 0.36, 0.129, etiqueta);
      }
      for (const dx of [-1, 1]) this.box(x + dx, 0.445, -3.15, 0.074, 0.91, 1.31, 0x21262b);
      this.face(x, 0.002, -3.12, 5, 2.36, this.sombra, -Math.PI / 2);
      if (x > 82) continue;
      this.face(x - 2.2, 0.002, -3.05, 3.2, 1.88, this.sombra, -Math.PI / 2);
      for (let k = 0; k < 3; k++) {
        this.box(
          x - 2.7 + 0.43 * k,
          1.165,
          -3.5 + 0.18 * k,
          1.4,
          2.6,
          0.12,
          k === 1 ? 0xd0bea4 : this.mat(k ? 0xb68057 : 0xf1b877, this.madeira),
          -0.21,
          -0.24,
        );
      }
    }
    this.suspensa(1.29, 3.68, -2.02, 'LOJA DOMINGUES', '01', 4.45);
    this.suspensa(20, 4.2, -2.2, 'CORTE', '02', 3.42);
    this.suspensa(30.4, 4.53, -2.2, 'PLANAR', '↑', 3.27);
    this.suspensa(43, 4.33, -2.2, 'ESTOQUE', '03', 3.72);
    this.suspensa(63, 4.4, -2.2, 'EXPEDIÇÃO', '04', 3.85);
    this.suspensa(70.4, 4.53, -2.2, 'PLANAR', '↑', 3.27);
    this.suspensa(83, 4.3, -2.2, 'ESCRITÓRIO', '05', 4.08);
  }

  plataformas() {
    const ferro = 0x243744,
      amarelo = 0xffb21d,
      preto = 0x17232b;
    const mdf = this.mat(0xffe7c8, this.madeira);
    for (const [a, b] of FASE.chao) {
      const n = Math.ceil((b - a) / 2.5),
        w = (b - a) / n;
      for (let i = 0; i < n; i++) {
        const x = a + w * (i + 0.5);
        this.box(x, -1.78, 0.08, w, 3, 2.25, ferro);
        this.box(x, -0.164, 0, w - 0.012, 0.328, 2.65, this.mat(0xebe4d6, this.piso));
        this.box(x, -0.17, 1.331, w - 0.01, 0.2, 0.035, 0x263642);
        this.face(x, -0.164, 1.356, w - 0.025, 0.17, this.listras);
        this.box(x, -0.4, 1.24, w, 0.14, 0.13, 0x415262);
        this.box(x, -0.47, 1.24, w, 0.055, 0.13, 0x111d2b);
        this.box(x, -1.4, 1.245, w - 0.15, 1.73, 0.12, 0x182731);
        this.box(x - w * 0.5, -1.38, 1.352, 0.13, 2.1, 0.13, 0x374553);
        for (const dx of [-0.43, 0.43]) {
          this.lote(this.cilindro, preto, x + dx * w, -0.402, 1.312, 0.053, 0.024, 0.053, Math.PI / 2);
          this.lote(this.cilindro, 0x93a2aa, x + dx * w, -0.396, 1.334, 0.03, 0.023, 0.03, Math.PI / 2);
        }
        for (let j = -2; j < 3; j++)
          this.box(x + (w * j) / 5, -0.72, 1.309, w * 0.15, 0.11, 0.02, 0x0f1922);
      }
    }
    const geo = new THREE.IcosahedronGeometry(1, 0);
    for (let i = 1; i < FASE.chao.length; i++) {
      const a = FASE.chao[i - 1][1],
        b = FASE.chao[i][0];
      for (let x = a; x < b + 0.35; x += 0.27) {
        this.lote(geo, 0xc1823c, x, -1.5 + this.rand() * 0.34, 0, 0.64, 0.74, 1.4);
        for (let k = 0; k < 10; k++)
          this.box(
            x + this.rand() * 0.5,
            -1.15 + this.rand() * 0.62,
            this.rand() * 2 - 1,
            0.17,
            0.05,
            0.062,
            k % 2 ? 0xffbf61 : 0xaa5f27,
            this.rand() * 4,
          );
      }
    }
    for (const [a, b, h, tipo] of FASE.blocos) {
      const x = (a + b) / 2,
        w = b - a,
        cart = tipo === 'carrinho',
        base = cart ? 0.56 : 0.18;
      this.face(x, 0.009, 0, w * 1.41, 2.6, this.sombra, -Math.PI / 2);
      if (cart) {
        for (const dx of [-0.36, 0.36])
          for (const z of [-0.6, 0.6]) {
            this.lote(this.cilindro, preto, x + w * dx, 0.21, z, 0.21, 0.18, 0.21, Math.PI / 2);
            this.lote(this.cilindro, 0xbcc3c2, x + w * dx, 0.21, z, 0.1, 0.2, 0.1, Math.PI / 2);
            this.box(x + w * dx, 0.35, z, 0.12, 0.22, 0.17, ferro);
          }
        this.box(x, 0.484, 0, w, 0.15, 1.69, amarelo);
        this.box(x + 0.43 * w, 0.98, -0.61, 0.08, 1.06, 0.08, amarelo);
        this.box(x + 0.43 * w, 1.5, 0, 0.08, 0.08, 1.31, amarelo);
      } else {
        for (let j = -1; j <= 1; j++) this.box(x + j * w * 0.414, 0.079, 0, 0.29, 0.158, 1.45, 0x935023);
        this.box(x, 0.15, 0, w, 0.082, 1.63, mdf);
      }
      const n = Math.round((h - base) / 0.106),
        dy = (h - base) / n;
      const cor = { branco: 0xfffae9, cinza: 0x98a7af, carrinho: 0xffedcf, carvalho: mdf }[tipo];
      for (let k = 0; k < n; k++) {
        this.box(x, base + dy * (k + 0.5), 0, w - 0.01, dy - 0.009, 1.55, cor);
        this.box(
          x,
          base + dy * (k + 0.46),
          0.78,
          w - 0.022,
          dy * 0.57,
          0.018,
          tipo === 'carvalho' ? 0xc48042 : mdf,
        );
      }
      for (const dx of [-0.33, 0.33])
        this.box(x + w * dx, (base + h) * 0.5, 0, 0.078, h - base + 0.014, 1.61, 0x254353);
      this.box(x, h - 0.022, 0, w, 0.044, 1.65, cor);
    }
  }
  escritorio() {
    this.box(95, 2, -2.91, 9.4, 4.6, 1.3, 0x1a525d);
    this.box(95, 4.3, -2.05, 9.64, 0.2, 2.17, 0xe6ac4e);
    this.box(94.17, 1.54, -2.13, 2.7, 3.1, 0.18, 0xffc136);
    this.box(94.17, 1.49, -2, 2.41, 2.98, 0.13, 0x16242e);
    this.box(94.17, 1.45, -1.91, 2.25, 2.9, 0.15, this.mat(0x986438, this.madeira));
    this.box(94.17, 1.88, -1.8, 1.88, 1.49, 0.1, this.mat(0xffe8af, null, true));
    this.box(95, 1.01, -1.76, 0.105, 0.4, 0.14, 0xffc752);
    for (let i = 0; i < 3; i++) this.box(96.26 + 0.94 * i, 1.96, -2.2, 0.87, 1.81, 0.2, 0x8ab0b8);
    this.box(97, 0.56, -1.1, 3.4, 1.12, 1.8, 0x956243);
    this.box(97, 1.17, -1.1, 3.63, 0.12, 1.91, 0xffe3ac);
    // Venezianas, molduras, luminárias de entrada, balcão e terminal.
    for (let i = 0; i < 9; i++) this.box(97.21, 1.38 + i * 0.167, -2.062, 2.78, 0.033, 0.08, 0x466778);
    for (const x of [92.54, 95.8]) {
      this.box(x, 2.45, -1.91, 0.29, 0.55, 0.22, 0x23323e);
      this.box(x, 2.45, -1.76, 0.18, 0.38, 0.1, this.mat(0xffde81, null, true));
      this.face(x, 2.45, -1.61, 1.26, 1.48, this.brilho);
    }
    for (const x of [93.96, 94.41]) this.box(x, 1.87, -1.73, 0.036, 1.48, 0.08, 0x976039);
    this.box(94.17, 1.87, -1.74, 1.93, 0.042, 0.076, 0x976039);
    this.box(97, 0.64, -0.162, 3.2, 0.82, 0.043, this.mat(0xdba264, this.madeira));
    this.box(97, 0.13, -0.16, 3.41, 0.15, 0.09, 0x2f333b);
    this.box(97.4, 1.49, -1, 0.13, 0.5, 0.11, 0x1c2027);
    this.box(97.4, 1.73, -1, 0.92, 0.58, 0.14, 0x15212d);
    this.box(97.4, 1.73, -0.92, 0.826, 0.49, 0.02, 0x305f7b);
    for (let k = 0; k < 5; k++)
      this.box(96.23, 1.26 + k * 0.044, -0.8, 0.67, 0.04, 0.51, k % 2 ? 0xddd8cd : 0xfff3ea, 0, k * 0.047);
    const tex = this.textura(768, 160, (c, w, h) => {
      c.fillStyle = '#ffc037';
      c.fillRect(0, 0, w, h);
      c.fillStyle = '#13242e';
      c.font = '132px Label';
      c.textAlign = 'center';
      c.fillText('ESCRITÓRIO', 384, 127);
    });
    this.face(94.17, 3.66, -1.77, 4.52, 0.94, tex);
    this.face(94.17, 1.7, -1.57, 4, 4, this.brilho);
  }
  particulas() {
    const p = [];
    for (let i = 0; i < 1150; i++) p.push(this.rand() * 112 - 7, this.rand() * 7, this.rand() * 7 - 5);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    this.po = new THREE.Points(
      geo,
      new THREE.PointsMaterial({
        color: 0xffe9b9,
        size: 0.022,
        transparent: true,
        opacity: 0.5,
        depthWrite: false,
      }),
    );
    this.scene.add(this.po);
  }
  mesh(g, geo, mat, x = 0, y = 0, z = 0) {
    const m = new THREE.Mesh(geo, this.mat(mat));
    m.position.set(x, y, z);
    g.add(m);
    return m;
  }
  bloco(g, x, y, z, w, h, d, mat, round = 0) {
    const m = this.mesh(
      g,
      round ? new THREE.RoundedBoxGeometry(w, h, d, 2, round) : this.cubo,
      mat,
      x,
      y,
      z,
    );
    if (!round) m.scale.set(w, h, d);
    return m;
  }
  sombraMovel(w, d) {
    const m = this.mesh(this.scene, this.plano, this.mat(0xffffff, this.sombra, true, true));
    m.rotation.x = -Math.PI / 2;
    m.scale.set(w, d, 1);
    return m;
  }
  chapa() {
    const g = new THREE.Group();
    this.bloco(g, 0, 0, 0, 2.38, 0.105, 1.1, this.mat(0xffefc2, this.madeira), 0.025);
    for (const dx of [-0.43, 0.43]) this.bloco(g, 0, -0.086, dx, 0.29, 0.07, 0.14, 0x4d331d);
    this.bloco(g, 0, 0.034, 0.553, 2.36, 0.022, 0.017, 0xffefcb);
    return g;
  }
  olho(g, x, y, z, s) {
    const m = this.bloco(g, x, y, z, 0.16, 0.18, 0.053, 0xfffdf1, 0.06);
    m.rotation.z = s * 0.26;
    this.bloco(g, x - s * 0.025, y - 0.013, z + 0.036, 0.057, 0.095, 0.02, 0x180f20, 0.01);
    this.bloco(g, x, y + 0.089, z + 0.043, 0.219, 0.056, 0.04, 0x201823, 0.016).rotation.z = s * 0.41;
  }
  montarTrena(g) {
    const preto = 0x11172b,
      azul = 0x144ba4,
      amarelo = this.mat(0xffbf16, null, true);
    const caixa = (x, y, z, w, h, d, c, r = 0) => this.bloco(g, x, y, z, w, h, d, c, r);
    const disco = (r, d, z, cor) => {
      this.mesh(g, new THREE.CylinderGeometry(r, r, d, 48), cor, 0, 0.003, z).rotation.x = Math.PI / 2;
    };
    disco(0.386, 0.353, 0, preto);
    caixa(0, -0.255, 0, 0.804, 0.264, 0.37, preto, 0.054);
    disco(0.332, 0.03, 0.181, azul);
    disco(0.303, 0.018, 0.202, 0x103482);
    for (let i = -4; i <= 4; i++) {
      const a = i * 0.374;
      caixa(0.381 * Math.sin(a), 0.381 * Math.cos(a), 0, 0.096, 0.023, 0.254, azul, 0.01).rotation.z = -a;
    }
    for (const s of [-1, 1]) this.olho(g, s * 0.109, 0.093, 0.224, s);
    caixa(0, -0.039, 0.234, 0.154, 0.035, 0.039, 0x090720, 0.009);
    const selo = this.textura(384, 120, (c) => {
      c.fillStyle = '#ffbf16';
      c.fillRect(0, 0, 384, 120);
      c.fillStyle = '#102550';
      c.font = 'italic 104px Label';
      c.textAlign = 'center';
      c.fillText('8m / 26ft', 192, 97, 343);
    });
    this.mesh(g, new THREE.PlaneGeometry(0.456, 0.142), this.mat(0xffffff, selo, true), 0, -0.154, 0.22);
    caixa(0, -0.309, 0.19, 0.426, 0.046, 0.024, azul, 0.01);
    const trava = caixa(0, 0.177, 0, 0.097, 0.241, 0.346, amarelo, 0.038);
    const escala = this.textura(1024, 128, (c) => {
      c.fillStyle = '#ffdb35';
      c.fillRect(0, 0, 1024, 128);
      c.font = 'bold 56px Arial';
      c.textAlign = 'center';
      for (let i = 0; i < 80; i++) {
        const x = i * 12.8;
        c.fillStyle = '#171321';
        c.fillRect(x, 0, i % 5 ? 3 : 5, i % 5 ? 22 : i % 10 ? 35 : 58);
        c.fillRect(x, 128, i % 5 ? 3 : 5, i % 5 ? -14 : -26);
        if (i % 10 === 0) c.fillText(String(i / 10 + 1), x + 60, 93);
      }
    });
    escala.wrapS = THREE.RepeatWrapping;
    const fita = caixa(0, -0.238, 0, 1, 0.141, 0.08, this.mat(0xffffff, escala, true));
    const gancho = caixa(0, -0.26, 0, 0.058, 0.232, 0.148, 0xc8d1dd, 0.012);
    const aviso = this.mesh(
      g,
      new THREE.PlaneGeometry(0.2, 0.32),
      this.mat(
        0xffffff,
        this.textura(128, 196, (c) => {
          c.font = '172px Anton';
          c.textAlign = 'center';
          c.strokeStyle = '#321320';
          c.lineWidth = 22;
          c.strokeText('!', 64, 172);
          c.fillStyle = '#ffdc32';
          c.fillText('!', 64, 172);
        }),
        true,
        true,
      ),
      0,
      0.61,
      0.18,
    );
    g.userData = { trava, fita, gancho, aviso, escala };
  }
  animarTrena(m, e, t) {
    const { trava, fita, gancho, aviso, escala } = m.userData;
    trava.position.x = e.lado * 0.341;
    trava.rotation.z = -e.lado * 0.48;
    aviso.visible = e.ataque !== null && t - e.ataque < TRENA.aviso;
    aviso.position.y = 0.621 + 0.036 * Math.sin(t * 22);
    trava.material =
      aviso.visible && Math.sin(t * 36) > 0
        ? this.mat(0xff3124, null, true)
        : this.mat(0xffbf16, null, true);
    const comprimento = e.fita + 0.064;
    fita.position.x = e.lado * (0.356 + comprimento / 2);
    fita.scale.x = comprimento;
    escala.repeat.x = comprimento / 1.134;
    escala.offset.x = e.lado > 0 ? -escala.repeat.x : 0;
    gancho.position.x = e.lado * (0.42 + e.fita);
  }
  inimigo(tipo) {
    const g = new THREE.Group();
    this.scene.add(g);
    if (tipo === 'trena') {
      this.montarTrena(g);
    } else {
      const papel = this.textura(256, 352, (c, w, h) => {
        c.fillStyle = '#fff9e6';
        c.fillRect(0, 0, w, h);
        c.fillStyle = '#dc3923';
        c.fillRect(0, 0, w, 73);
        c.fillStyle = 'white';
        c.font = '56px Label';
        c.textAlign = 'center';
        c.fillText('BOLETO', 128, 56);
        c.fillStyle = '#302231';
        for (let i = 10; i < 245; i += 6) c.fillRect(i, 267, (i % 5) + 1, 63);
        c.fillStyle = '#ac9286';
        for (let i = 0; i < 3; i++) c.fillRect(22, 206 + i * 16, 208, 5);
      });
      this.bloco(g, 0, 0, 0, 0.693, 0.927, 0.065, 0xc7b7a1, 0.026);
      this.mesh(g, new THREE.PlaneGeometry(0.68, 0.917), this.mat(0xffffff, papel, true), 0, 0, 0.04);
      for (const s of [-1, 1]) {
        this.olho(g, s * 0.117, 0.071, 0.071, s);
        const asa = new THREE.Group();
        asa.position.x = s * 0.32;
        g.add(asa);
        g.userData[s] = asa;
        for (let j = 0; j < 3; j++)
          this.bloco(
            asa,
            s * (0.15 - j * 0.033),
            0.12 - j * 0.105,
            0,
            0.4 - j * 0.06,
            0.106,
            0.1,
            0xfff8d6,
            0.05,
          ).rotation.z = s * 0.35;
      }
    }
    return g;
  }
  item(tipo) {
    const g = new THREE.Group();
    this.scene.add(g);
    if (tipo === 'nota') {
      if (!this.nota)
        this.nota = this.textura(384, 192, (c, w, h) => {
          c.fillStyle = '#bbf6a0';
          c.fillRect(0, 0, w, h);
          c.fillStyle = '#128955';
          c.fillRect(8, 8, 368, 176);
          c.lineWidth = 5;
          c.strokeStyle = '#9aef8e';
          c.strokeRect(18, 18, 348, 156);
          for (const x of [19, 365])
            for (const y of [19, 173]) {
              c.fillStyle = '#b9f292';
              c.beginPath();
              c.arc(x, y, 26, 0, 7);
              c.fill();
            }
          c.fillStyle = '#036441';
          c.beginPath();
          c.ellipse(192, 96, 115, 80, 0, 0, 7);
          c.fill();
          c.fillStyle = '#edffb9';
          c.textAlign = 'center';
          c.font = '131px Label';
          c.fillText('100', 192, 142);
          c.font = '41px Label';
          c.fillText('R$', 54, 110);
          c.fillText('R$', 329, 110);
        });
      this.bloco(g, 0, 0, 0, 0.828, 0.433, 0.045, 0x075e3e, 0.02);
      this.mesh(g, new THREE.PlaneGeometry(0.82, 0.422), this.mat(0xffffff, this.nota, true), 0, 0, 0.03);
      this.bloco(g, 0, -0.045, -0.041, 0.8, 0.394, 0.018, 0x51df82).rotation.z = 0.105;
    } else {
      this.bloco(g, 0, 0, 0, 0.95, 0.39, 0.22, 0xf4f8ff, 0.133);
      this.bloco(g, 0, -0.093, 0.02, 0.67, 0.3, 0.231, 0x162449, 0.08);
      this.bloco(g, 0, 0.083, 0.134, 0.34, 0.17, 0.057, 0xe2e9fc, 0.035);
      for (const s of [-1, 1]) {
        this.bloco(g, 0.412 * s, -0.104, 0, 0.241, 0.612, 0.242, 0xffffff, 0.111).rotation.z = s * 0.32;
        this.mesh(g, new THREE.SphereGeometry(0.075, 12, 8), 0x111c30, 0.136 * s, -0.096, 0.14);
      }
      for (let i = 0; i < 4; i++)
        this.mesh(
          g,
          new THREE.SphereGeometry(0.028, 10, 8),
          [0xef445c, 0x52cd7a, 0x3374f2, 0xdb72e8][i],
          0.326 + 0.069 * Math.sin(i * 1.57),
          0.065 + 0.067 * Math.cos(i * 1.57),
          0.15,
        );
      this.bloco(g, -0.33, 0.055, 0.15, 0.168, 0.051, 0.03, 0x13203a);
      this.bloco(g, -0.33, 0.055, 0.15, 0.051, 0.168, 0.03, 0x13203a);
      const halo = this.mesh(
        g,
        new THREE.PlaneGeometry(2.2, 2.2),
        this.mat(0xffffff, this.brilho, true, true),
        0,
        0,
        -0.26,
      );
      halo.renderOrder = -1;
    }
    return g;
  }
}
