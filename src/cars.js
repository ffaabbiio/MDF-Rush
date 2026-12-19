// Modelos do autódromo. O nariz aponta para -Z e a traseira para +Z.
class Garagem {
  constructor(kit) {
    this.kit = kit;
    const mapa = kit.textura(512, 256, (c, w, h) => {
      const g = c.createLinearGradient(0, 0, 0, h);
      for (const [p, v] of [
        [0, '#579aff'],
        [0.24, '#98ceff'],
        [0.42, '#fff'],
        [0.47, '#a2cdf5'],
        [0.51, '#172238'],
        [0.56, '#667588'],
        [0.84, '#182233'],
        [1, '#394454'],
      ])
        g.addColorStop(p, v);
      c.fillStyle = g;
      c.fillRect(0, 0, w, h);
      for (const x of [15, 145, 190, 368, 419]) {
        c.fillStyle = '#ffffff';
        c.fillRect(x, 32, 26, 88);
      }
    });
    mapa.mapping = THREE.EquirectangularReflectionMapping;
    this.mapa = mapa;
    this.preto = this.pintura(0x111725, 0.33);
    this.aro = this.pintura(0xbcc6ce, 0.19);
    this.vidro = this.pintura(0x142844, 0.15);
    this.roda = this.criarRoda();
    this.unirPecas(this.roda);
    this.fundo = kit.textura(256, 80, (c, w, h) => {
      c.fillStyle = '#eff5ff';
      c.fillRect(0, 0, w, h);
      c.fillStyle = '#0257b2';
      c.fillRect(0, 0, w, 16);
      c.font = '55px Label';
      c.textAlign = 'center';
      c.fillStyle = '#101629';
      c.fillText('ZUMPA', 128, 69);
    });
  }
  pintura(color, roughness = 0.26) {
    return new THREE.MeshStandardMaterial({
      color,
      metalness: 0.48,
      roughness,
      envMap: this.mapa,
      envMapIntensity: 1.1,
    });
  }
  // Reduz chamadas de desenho no pelotão. Cada roda gira como grupo independente.
  unirPecas(grupo) {
    const lotes = new Map();
    for (const obj of grupo.children) {
      if (!obj.isMesh || obj.material.map || obj.material.transparent) continue;
      if (!lotes.has(obj.material)) lotes.set(obj.material, []);
      lotes.get(obj.material).push(obj);
    }
    for (const [mat, pecas] of lotes) {
      if (pecas.length < 2) continue;
      const pos = [],
        normais = [],
        indices = [];
      for (const p of pecas) {
        p.updateMatrix();
        const geo = p.geometry.clone().applyMatrix4(p.matrix);
        const offset = pos.length / 3;
        pos.push(...geo.attributes.position.array);
        normais.push(...geo.attributes.normal.array);
        const n = geo.index?.count ?? geo.attributes.position.count;
        for (let i = 0; i < n; i++) indices.push(offset + (geo.index ? geo.index.getX(i) : i));
        grupo.remove(p);
      }
      const malha = new THREE.BufferGeometry();
      malha.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      malha.setAttribute('normal', new THREE.Float32BufferAttribute(normais, 3));
      malha.setIndex(indices);
      grupo.add(new THREE.Mesh(malha, mat));
    }
  }
  criarRoda() {
    const g = new THREE.Group(),
      k = this.kit;
    for (const [r, l, mat] of [
      [0.351, 0.283, 0x11151e],
      [0.243, 0.29, this.aro],
      [0.205, 0.302, this.preto],
      [0.079, 0.324, this.aro],
    ]) {
      k.mesh(g, new THREE.CylinderGeometry(r, r, l, 24), mat).rotation.z = Math.PI / 2;
    }
    for (let j = 0; j < 5; j++)
      k.bloco(g, 0, 0, 0, 0.318, 0.038, 0.433, this.aro).rotation.x = (j * Math.PI) / 5;
    return g;
  }
  // Seções transversais contínuas para para-lamas, cintura e teto.
  casco(g, perfil, mat) {
    const v = [],
      f = [];
    perfil.forEach(([z, w, baixo, alto, raio], i) => {
      const faixa = [
        [0, baixo],
        [0.89 * w, baixo],
        [w, baixo + 0.068],
        [w, baixo + (alto - baixo) * 0.57],
        [w * 0.96, alto - 0.054],
        [w * raio, alto],
        [0, alto + 0.017],
      ];
      const linha = [
        ...faixa,
        ...faixa
          .slice(1, -1)
          .reverse()
          .map(([x, y]) => [-x, y]),
      ];
      linha.forEach(([x, y], j) => {
        v.push(x, y, z);
        const a = i * 12 + j,
          b = i * 12 + ((j + 1) % 12);
        if (i) f.push(a - 12, b - 12, b, b, a, a - 12);
      });
    });
    const n = (perfil.length - 1) * 12;
    for (let j = 1; j < 11; j++) f.push(0, j + 1, j, n, n + j, n + j + 1);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
    geo.setIndex(f);
    geo.computeVertexNormals();
    return this.kit.mesh(g, geo, mat);
  }
  // Aion Y Plus. Perfil alto, capô curto e tampa traseira quase vertical.
  criarEletrico(cor) {
    const g = new THREE.Group(),
      k = this.kit,
      tinta = this.pintura(cor, 0.29),
      preto = this.preto;
    tinta.metalness = 0.23;
    const led = k.mat(0xff1936, null, true),
      gelo = k.mat(0xf4ffff, null, true);
    const bloco = (x, y, z, w, h, d, mat, r = 0) => k.bloco(g, x, y, z, w, h, d, mat, r);
    const rodas = [];
    this.casco(
      g,
      [
        [-2.26, 0.825, 0.235, 0.88, 0.83],
        [-2.19, 0.94, 0.21, 0.95, 0.84],
        [-1.96, 0.992, 0.19, 1, 0.88],
        [-1.4, 1, 0.18, 1.058, 0.9],
        [-0.55, 0.984, 0.18, 1.075, 0.92],
        [0.61, 0.986, 0.18, 1.1, 0.92],
        [1.42, 1.006, 0.18, 1.158, 0.89],
        [1.98, 0.992, 0.204, 1.177, 0.9],
        [2.19, 0.951, 0.249, 1.15, 0.92],
        [2.225, 0.86, 0.28, 1.13, 0.88],
      ],
      tinta,
    );
    const vidro = new THREE.MeshPhongMaterial({
      color: 0x152840,
      transparent: true,
      opacity: 0.52,
      depthWrite: false,
      shininess: 95,
      side: THREE.DoubleSide,
    });
    this.casco(
      g,
      [
        [-1.52, 0.883, 1.01, 1.065, 0.95],
        [-0.62, 0.852, 1.043, 1.646, 0.88],
        [-0.32, 0.848, 1.05, 1.707, 0.88],
        [1.46, 0.861, 1.096, 1.687, 0.89],
        [1.879, 0.89, 1.107, 1.627, 0.86],
        [2.143, 0.909, 1.129, 1.175, 0.94],
      ],
      vidro,
    );
    this.casco(
      g,
      [
        [-0.73, 0.76, 1.581, 1.625, 0.85],
        [-0.4, 0.824, 1.641, 1.732, 0.85],
        [0.61, 0.837, 1.67, 1.752, 0.84],
        [1.84, 0.83, 1.614, 1.698, 0.9],
        [2.057, 0.813, 1.609, 1.657, 0.89],
      ],
      tinta,
    );
    // Vidro panorâmico acompanha o arco da carroceria.
    this.casco(
      g,
      [
        [-0.32, 0.664, 1.687, 1.746, 0.92],
        [0.61, 0.689, 1.717, 1.766, 0.92],
        [1.6, 0.677, 1.673, 1.723, 0.92],
      ],
      this.vidro,
    );
    bloco(0, 1.384, 2.067, 1.777, 0.555, 0.054, this.vidro, 0.026).rotation.x = -0.53;
    bloco(-0.152, 1.216, 2.212, 0.691, 0.023, 0.028, preto, 0.009).rotation.z = -0.046;
    bloco(0.16, 1.196, 2.213, 0.129, 0.041, 0.037, preto, 0.013);
    bloco(0, 1.605, 1.986, 1.644, 0.069, 0.26, preto, 0.028);
    bloco(0, 1.623, 2.124, 0.53, 0.024, 0.016, led);
    // Tampa, barra de luz contínua e assinatura central.
    bloco(0, 0.801, 2.216, 1.495, 0.552, 0.081, tinta, 0.038);
    bloco(0, 0.765, 2.245, 0.814, 0.265, 0.05, preto, 0.022);
    bloco(0, 0.917, 2.266, 1.05, 0.037, 0.105, tinta, 0.016);
    k.mesh(g, new THREE.PlaneGeometry(0.634, 0.195), k.mat(0xffffff, this.fundo, true), 0, 0.761, 2.274);
    bloco(0, 1.101, 2.207, 1.89, 0.115, 0.12, preto, 0.048);
    bloco(0, 1.096, 2.269, 1.84, 0.032, 0.009, led);
    bloco(0, 1.104, 2.274, 1.78, 0.008, 0.004, k.mat(0xffb8a0, null, true));
    const assinatura = k.textura(512, 96, (c, w, h) => {
      c.fillStyle = '#101320';
      c.fillRect(0, 0, w, h);
      c.fillStyle = '#ffb19f';
      c.textAlign = 'center';
      c.font = 'bold 82px Arial';
      c.fillText('A I O N', w / 2, 78);
    });
    k.mesh(g, new THREE.PlaneGeometry(0.401, 0.082), k.mat(0xffffff, assinatura, true), 0, 1.1, 2.281);
    bloco(0, 0.303, 2.119, 1.939, 0.275, 0.312, preto, 0.096);
    bloco(0, 0.393, 2.253, 1.65, 0.058, 0.065, this.aro, 0.025);
    bloco(0, 0.255, 2.266, 0.635, 0.061, 0.048, 0x080b10, 0.019);
    bloco(0, 0.323, -2.219, 1.57, 0.194, 0.126, preto, 0.052);
    for (let i = -12; i <= 12; i++)
      bloco(i * 0.058, 0.32, -2.286, 0.012, 0.15, 0.011, 0x34383c).rotation.z = -i * 0.022;
    const logo = k.mesh(g, new THREE.TorusGeometry(0.062, 0.009, 8, 32), preto, 0, 0.817, -2.268);
    logo.scale.y = 0.68;
    bloco(-0.023, 0.816, -2.27, 0.078, 0.011, 0.01, preto);
    bloco(0, 1.047, -0.865, 1.58, 0.14, 0.396, preto, 0.041);
    k.mesh(g, new THREE.TorusGeometry(0.18, 0.021, 8, 32), preto, EV.piloto.x, 1.13, -0.46).rotation.x =
      -0.32;
    for (const s of [-1, 1]) {
      const lado = (x, ...args) => bloco(s * x, ...args);
      lado(0.4, 1.107, 0.395, 0.5, 0.529, 0.146, preto, 0.067);
      lado(0.4, 1.383, 0.386, 0.248, 0.204, 0.137, preto, 0.056);
      lado(0.758, 1.738, 0.64, 0.052, 0.058, 2.137, this.aro, 0.024);
      lado(0.852, 1.354, -1.025, 0.087, 0.073, 1.176, tinta, 0.032).rotation.x = -0.57;
      lado(0.851, 1.385, 0.087, 0.056, 0.594, 0.095, preto);
      lado(0.86, 1.379, 1.31, 0.066, 0.543, 0.094, preto).rotation.x = -0.195;
      lado(0.86, 1.377, 1.796, 0.112, 0.579, 0.464, tinta, 0.041).rotation.x = -0.426;
      lado(0.91, 1.071, -0.962, 0.295, 0.083, 0.091, preto, 0.032);
      lado(1.063, 1.161, -0.956, 0.265, 0.146, 0.203, tinta, 0.057);
      lado(1.068, 1.159, -0.85, 0.199, 0.097, 0.019, this.vidro, 0.009);
      lado(0.981, 0.259, 0, 0.075, 0.155, 2.148, preto, 0.032);
      lado(1.018, 0.322, 0, 0.013, 0.028, 1.94, this.aro);
      for (const z of [-0.134, 1.005]) lado(0.982, 0.946, z, 0.036, 0.04, 0.212, tinta, 0.017);
      for (const z of [-1.402, 1.402]) {
        const roda = this.roda.clone();
        roda.position.set(s * 0.939, 0.351, z);
        g.add(roda);
        rodas.push(roda);
        const borda = k.mesh(
          g,
          new THREE.TorusGeometry(0.39, 0.062, 8, 22, Math.PI),
          preto,
          s * 0.987,
          0.351,
          z,
        );
        borda.rotation.y = Math.PI / 2;
        for (const dz of [-0.39, 0.39]) lado(0.99, 0.288, z + dz, 0.099, 0.164, 0.121, preto, 0.025);
      }
      lado(0.95, 1.094, 2.06, 0.082, 0.099, 0.389, preto, 0.036).rotation.y = -s * 0.183;
      lado(0.978, 1.1, 2.067, 0.051, 0.031, 0.365, led, 0.014).rotation.y = -s * 0.183;
      lado(0.714, 0.544, 2.218, 0.353, 0.049, 0.084, preto, 0.022).rotation.z = s * 0.104;
      lado(0.716, 0.55, 2.263, 0.311, 0.018, 0.01, led).rotation.z = s * 0.104;
      lado(0.652, 0.838, -2.244, 0.519, 0.104, 0.106, preto, 0.034).rotation.y = -s * 0.119;
      lado(0.65, 0.855, -2.302, 0.479, 0.022, 0.022, gelo).rotation.y = -s * 0.119;
      lado(0.832, 0.626, -2.225, 0.167, 0.437, 0.104, preto, 0.049).rotation.z = -s * 0.154;
      for (let i = 0; i < 5; i++)
        lado(
          0.849 - i * 0.009,
          0.769 - i * 0.064,
          -2.285,
          0.14 - i * 0.014,
          0.018,
          0.014,
          gelo,
        ).rotation.z = s * (0.1 + i * 0.182);
    }
    return this.finalizar(g, rodas);
  }
  criar(cor, id = 0) {
    const g = new THREE.Group(),
      k = this.kit,
      paint = this.pintura(cor),
      black = this.preto;
    const box = (x, y, z, w, h, d, mat, r = 0) => k.bloco(g, x, y, z, w, h, d, mat, r);
    const led = k.mat(0xff1532, null, true),
      branco = k.mat(0xfffef4, null, true);
    const rodas = [];
    this.casco(
      g,
      [
        [-2.18, 0.84, 0.247, 0.632, 0.75],
        [-1.98, 1, 0.195, 0.78, 0.79],
        [-1.32, 1.056, 0.176, 0.87, 0.7],
        [-0.32, 0.965, 0.17, 0.889, 0.78],
        [0.54, 0.994, 0.17, 0.9, 0.73],
        [1.32, 1.093, 0.168, 0.989, 0.66],
        [1.91, 1.046, 0.23, 0.956, 0.86],
        [2.092, 0.985, 0.3, 0.89, 0.83],
      ],
      paint,
    );
    // Teto panorâmico e vigias laterais
    const vidro = this.vidro;
    const teto = 1.38 + 0.052 * (id % 3);
    this.casco(
      g,
      [
        [-1.29, 0.794, 0.77, 0.91, 0.78],
        [-0.52, 0.796, 0.804, teto - 0.055, 0.806],
        [-0.28, 0.793, 0.818, teto, 0.817],
        [0.47, 0.798, 0.829, teto, 0.8],
        [0.72, 0.818, 0.84, teto - 0.058, 0.805],
        [1.63, 0.895, 0.89, 1.002, 0.77],
      ],
      vidro,
    );
    box(0, teto - 0.012, 0.113, 1.39, 0.058, 1.025, paint, 0.024);
    for (const s of [-1, 1]) {
      box(s * 0.754, teto - 0.061, 0.093, 0.078, 0.083, 1.14, paint, 0.032);
      box(s * 0.798, 1.175, 1.095, 0.105, 0.086, 1.138, paint, 0.032).rotation.x = 0.428;
      box(s * 0.795, 1.126, -0.873, 0.088, 0.084, 0.998, paint, 0.029).rotation.x = -0.553;
      box(s * 0.805, 1.11, 0.254, 0.06, 0.522, 0.067, black);
      box(s * 0.988, 0.244, 0.012, 0.131, 0.146, 2.19, black, 0.045);
      box(s * 1.046, 0.994, -0.529, 0.303, 0.126, 0.19, paint, 0.054);
      box(s * 1.064, 0.994, -0.421, 0.204, 0.079, 0.03, this.vidro);
      for (const z of [-1.34, 1.326]) {
        const roda = this.roda.clone();
        roda.position.set(s * 0.974, 0.351, z);
        g.add(roda);
        rodas.push(roda);
      }
      box(s * 0.674, 0.61, -2.112, 0.487, 0.085, 0.119, branco, 0.026);
      box(s * 0.95, 0.789, 1.867, 0.11, 0.111, 0.366, led, 0.031);
    }
    box(0, 0.248, 1.973, 1.93, 0.23, 0.303, black, 0.078);
    box(0, 0.377, 2.09, 1.71, 0.116, 0.071, black, 0.04);
    box(0, 0.783, 2.088, 1.94, 0.188, 0.094, black, 0.047);
    for (let i = -3; i <= 3; i++) box(i * 0.185, 0.182, 2.048, 0.036, 0.143, 0.227, black, 0.017);

    box(0, 0.506, 2.097, 0.43, 0.143, 0.03, 0xd5dee0);
    for (const s of [-1, 1]) {
      box(0.691 * s, 0.782, 2.151, 0.495, 0.082, 0.023, led, 0.011);
      for (const r of [0.107, 0.075])
        k.mesh(
          g,
          new THREE.CylinderGeometry(r, r, r > 0.08 ? 0.281 : 0.312, 16),
          r > 0.08 ? this.aro : 0x07080b,
          0.729 * s,
          0.304,
          2.082,
        ).rotation.x = Math.PI / 2;
      if (id % 2 === 0) box(s * 0.66, 1.016, 1.91, 0.06, 0.27, 0.08, black);
    }
    if (id % 2 === 0) box(0, 1.154, 1.91, 2.03, 0.073, 0.264, black);
    if (id % 3 === 0)
      for (const s of [-1, 1]) box(s * 0.168, teto + 0.026, 0.114, 0.189, 0.008, 1.001, black);
    return this.finalizar(g, rodas);
  }
  finalizar(g, rodas) {
    const k = this.kit;
    const sombra = k.mesh(g, k.plano, k.mat(0xffffff, k.sombra, true, true), 0, 0.044, 0.036);
    sombra.rotation.x = -Math.PI / 2;
    sombra.scale.set(3.46, 6.38, 1);
    this.unirPecas(g);
    g.userData.rodas = rodas;
    k.scene.add(g);
    return g;
  }
}
