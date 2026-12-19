// Cruiser construída em torno dos dois eixos. A roda traseira é o pivô da empinada.
class Cruiser {
  constructor(scene, kit, heroi) {
    const T = THREE;
    this.heroi = heroi;
    this.raiz = new T.Group();
    scene.add(this.raiz);
    const g = (this.chassi = new T.Group());
    this.raiz.add(g);
    g.add(heroi.raiz);
    const ambiente = kit.textura(512, 256, (c, w, h) => {
      const f = c.createLinearGradient(0, 0, 0, h);
      for (const [pos, cor] of [
        [0, '#81728c'],
        [0.26, '#ffe5bf'],
        [0.37, '#ffffff'],
        [0.4, '#bec4d1'],
        [0.5, '#ffca78'],
        [0.515, '#1e1c26'],
        [0.58, '#485265'],
        [0.83, '#17151f'],
        [1, '#483f36'],
      ])
        f.addColorStop(pos, cor);
      c.fillStyle = f;
      c.fillRect(0, 0, w, h);
      for (const x of [24, 158, 230, 470]) {
        c.fillStyle = '#fffdf2';
        c.fillRect(x, 27, 11, 105);
        c.fillStyle = '#303344';
        c.fillRect(x + 13, 55, 16, 73);
      }
    });
    ambiente.mapping = T.EquirectangularReflectionMapping;
    const metal = (color, roughness, metalness = 1) =>
      new T.MeshStandardMaterial({ color, metalness, roughness, envMap: ambiente, envMapIntensity: 1.68 });
    const cromo = metal(0xe8efff, 0.17),
      preto = metal(0x171820, 0.24, 0.72),
      chumbo = metal(0x424457, 0.31, 0.83),
      ouro = metal(0xffa541, 0.29, 0.72),
      pneu = kit.mat(0x101017),
      banco = kit.mat(0x28191a);
    const V = (...p) => new T.Vector3(...p);
    const mesh = (geo, mat, p, parent = g) => kit.mesh(parent, geo, mat, ...p);
    const bola = (pos, tam, mat) => {
      const o = mesh(new T.SphereGeometry(1, 30, 16), mat, pos);
      o.scale.set(...tam);
      return o;
    };
    const tubo = (a, b, r, mat, parent = g) => {
      const dir = V(...b).sub(V(...a));
      const m = mesh(
        new T.CylinderGeometry(r, r, dir.length(), 16),
        mat,
        V(...a)
          .lerp(V(...b), 0.5)
          .toArray(),
        parent,
      );
      m.quaternion.setFromUnitVectors(V(0, 1, 0), dir.normalize());
      return m;
    };
    const curva = (pts, r, mat) =>
      mesh(
        new T.TubeGeometry(new T.CatmullRomCurve3(pts.map((p) => V(...p))), 28, r, 10, false),
        mat,
        [0, 0, 0],
      );
    const anel = (p, r, larg, mat, parent = g, arco = 2 * Math.PI) =>
      mesh(new T.TorusGeometry(r, larg, 10, 48, arco), mat, p, parent);
    this.rodas = [];
    for (const frente of [false, true]) {
      const x = frente ? 0.94 : -0.87,
        r = frente ? 0.388 : 0.354;
      const roda = new T.Group();
      g.add(roda);
      roda.position.set(x, r, 0);
      this.rodas.push(roda);
      const esp = frente ? 0.079 : 0.108;
      anel([0, 0, 0], r - esp, esp, pneu, roda);
      anel([0, 0, 0], r - esp * 1.74, 0.027, cromo, roda);
      anel([0, 0, esp * 0.8], r - esp * 1.25, 0.006, chumbo, roda);
      for (let j = 0; j < 14; j++) {
        const a = (j * Math.PI) / 7;
        tubo(
          [0.075 * Math.cos(a - 0.48), 0.075 * Math.sin(a - 0.48), 0.016],
          [(r - esp * 1.75) * Math.cos(a), (r - esp * 1.75) * Math.sin(a), 0],
          0.009,
          cromo,
          roda,
        );
      }
      tubo([0, 0, -0.088], [0, 0, 0.088], 0.086, chumbo, roda);
      anel([0, 0, 0.063], 0.122, 0.022, cromo, roda);
      tubo([0, 0, 0.082], [0, 0, 0.109], 0.05, ouro, roda);
      const fender = anel([x, r, 0], r + 0.022, 0.039, preto, g, frente ? 1.84 : 2.58);
      fender.rotation.z = frente ? 0.75 : 0.29;
      fender.scale.z = frente ? 2.45 : 3.6;
    }
    for (const s of [-1, 1]) {
      const z = s * 0.12;
      tubo([-0.89, 0.354, z], [-0.1, 0.297, z], 0.036, chumbo);
      tubo([-0.78, 0.365, z], [-0.57, 0.678, z], 0.048, cromo);
      for (let q = 0; q < 6; q++)
        tubo(
          [-0.78 + 0.033 * q, 0.365 + 0.049 * q, z],
          [-0.766 + 0.033 * q, 0.385 + 0.049 * q, z],
          0.052,
          preto,
        );
      curva(
        [
          [-0.63, 0.67, z],
          [-0.32, 0.53, z],
          [-0.25, 0.205, z],
          [0.27, 0.21, z],
          [0.49, 0.84, z],
        ],
        0.042,
        preto,
      );
      tubo([0.94, 0.387, z], [0.476, 1.116, z], 0.033, cromo);
      tubo([0.94, 0.387, z], [0.75, 0.685, z], 0.05, chumbo);
      curva(
        [
          [0.52, 1.02, z],
          [0.435, 1.14, z],
          [0.377, 1.37, s * 0.24],
          [0.29, 1.414, s * 0.334],
          [0.155, 1.418, s * 0.365],
        ],
        0.021,
        cromo,
      );
      tubo([0.19, 1.42, s * 0.29], [0.19, 1.42, s * 0.433], 0.032, pneu);
      tubo([0.277, 1.38, s * 0.28], [0.325, 1.535, s * 0.35], 0.01, cromo);
      bola([0.325, 1.545, s * 0.35], [0.059, 0.041, 0.022], cromo);
      tubo([0.206, 0.213, z], [0.206, 0.213, s * 0.321], 0.027, pneu);
    }
    bola([-0.17, 0.39, 0], [0.277, 0.22, 0.169], chumbo);
    for (const s of [-1, 1]) {
      tubo([0.004, 0.33, 0], [s * 0.164, 0.727, 0], 0.126, preto);
      for (let j = 1; j <= 7; j++) {
        const a = 0.18 + j * 0.086;
        tubo(
          [s * 0.164 * a, 0.33 + 0.397 * a, 0],
          [s * 0.164 * a + 0.005 * s, 0.34 + 0.397 * a, 0],
          0.133,
          cromo,
        );
      }
      tubo([s * 0.147, 0.684, 0], [s * 0.17, 0.742, 0], 0.14, chumbo);
    }
    tubo([0, 0.425, 0.125], [0, 0.425, 0.217], 0.149, cromo);
    tubo([0, 0.425, 0.215], [0, 0.425, 0.225], 0.109, preto);
    anel([0, 0.425, 0.228], 0.091, 0.008, ouro);
    tubo([0, 0.425, 0.226], [0, 0.425, 0.24], 0.047, cromo);
    this.saidas = [];
    for (const j of [0, 1]) {
      const y = 0.176 + j * 0.108,
        z = 0.216 + j * 0.013;
      curva(
        [
          [j ? -0.22 : 0.22, 0.596, 0.105],
          [j ? -0.3 : 0.304, 0.486, z],
          [j ? -0.32 : 0.26, y + 0.052, z],
          [-0.46, y, z],
          [-1.245, y, z],
        ],
        0.039,
        cromo,
      );
      tubo([-0.48, y, z], [-1.26, y + 0.023, z], 0.051, cromo);
      tubo([-1.26, y + 0.023, z], [-1.28, y + 0.023, z], 0.042, pneu);
      this.saidas.push(V(-1.28, y + 0.023, z));
    }
    bola([-0.38, 0.693, 0], [0.341, 0.082, 0.207], banco);
    bola([-0.663, 0.766, 0], [0.193, 0.061, 0.173], banco).rotation.z = -0.26;
    // Tanque afilado atrás e arredondado junto ao garfo.
    const tanque = new T.SphereGeometry(1, 40, 20);
    const v = tanque.attributes.position;
    for (let i = 0; i < v.count; i++) {
      const f = 0.84 + 0.31 * v.getX(i);
      v.setXYZ(i, v.getX(i) * 0.382, v.getY(i) * 0.214 * f + 0.088 * v.getX(i), v.getZ(i) * 0.225 * f);
    }
    tanque.computeVertexNormals();
    mesh(tanque, preto, [0.118, 0.877, 0]);
    bola([0.216, 1.075, 0], [0.068, 0.029, 0.069], cromo);
    bola([0.229, 0.913, 0.188], [0.131, 0.051, 0.014], ouro).rotation.z = 0.16;
    bola([0.229, 0.914, 0.196], [0.087, 0.031, 0.013], preto);
    tubo([0.525, 0.96, 0], [0.715, 0.959, 0], 0.131, preto);
    tubo([0.697, 0.959, 0], [0.747, 0.959, 0], 0.135, cromo);
    bola([0.747, 0.96, 0], [0.043, 0.115, 0.115], kit.mat(0xfffac2, null, true));
    bola([-1.19, 0.619, 0], [0.056, 0.039, 0.112], kit.mat(0xff3523, null, true));
    const luz = kit.textura(256, 128, (c, w, h) => {
      const f = c.createLinearGradient(0, 0, w, 0);
      f.addColorStop(0, '#fffbb9a0');
      f.addColorStop(1, '#ffd55900');
      c.fillStyle = f;
      c.beginPath();
      c.moveTo(0, 56);
      c.lineTo(w, 3);
      c.lineTo(w, 128);
      c.lineTo(0, 72);
      c.fill();
    });
    mesh(
      new T.PlaneGeometry(2.82, 1.03),
      kit.mat(0xffffff, luz, true, true),
      [2.16, 0.787, 0.003],
    ).rotation.z = -0.12;
    mesh(new T.PlaneGeometry(0.65, 0.65), kit.mat(0xffffff, kit.brilho, true, true), [0.78, 0.96, 0.14]);
    this.sombra = kit.sombraMovel(3.48, 1.15);
    this.chamas = this.saidas.map(({ x, y, z }) => {
      const mat = kit.mat(0xff9d23, null, true);
      const m = mesh(new T.ConeGeometry(0.072, 0.85, 12), mat, [x - 0.4, y, z]);
      m.rotation.z = Math.PI / 2;
      mesh(new T.ConeGeometry(0.05, 0.56, 12), kit.mat(0xffffa2, null, true), [0, -0.14, 0.02], m);
      return m;
    });
    this.fumaca = [];
    const geo = new T.IcosahedronGeometry(1, 0);
    for (let i = 0; i < 38; i++) {
      const mat = new T.MeshBasicMaterial({ transparent: true, depthWrite: false });
      const m = mesh(geo, mat, [0, 0, 0], scene);
      m.visible = false;
      this.fumaca.push({ m, vida: 0 });
    }
    this.idx = 0;
    this.timer = 0;
  }
  atualizar(j, dt) {
    const { p, angulo, tempo: t } = j;
    const apoio = angulo > 0 ? 0.87 : 0.94;
    const base = j.naRampa ? Math.atan(PISTA.altura / PISTA.subida) : 0;
    const elevacao = j.naRampa ? 0.09 : 0;
    this.raiz.position.set(
      p.x,
      p.y + elevacao + apoio * Math.abs(Math.sin(angulo - base)) * (p.noChao ? 1 : 0.24),
      0,
    );
    this.chassi.rotation.z = angulo;
    this.chassi.visible = p.inv <= 0 || Math.floor(p.inv * 18) % 4 !== 1;
    this.heroi.pilotar(t, angulo);
    this.sombra.position.set(p.x, (p.noChao ? p.y : 0) + 0.018, 0);
    this.sombra.visible =
      !j.naRampa &&
      !j.perigos.some((e) => (e.tipo === 'vao' || e.tipo === 'obras') && Math.abs(p.x - e.x) < e.largura);
    for (const roda of this.rodas) roda.rotation.z = -p.x / roda.position.y;
    const turbo = j.turbo > 0;
    for (const m of this.chamas) {
      m.visible = turbo;
      m.scale.y = 0.9 + Math.random() * 0.23;
    }
    this.timer -= dt;
    if (this.timer <= 0) {
      this.timer = turbo ? 0.013 : 0.066;
      for (const pos of this.saidas) {
        const f = this.fumaca[this.idx++ % this.fumaca.length];
        f.m.position.copy(this.chassi.localToWorld(pos.clone()));
        f.m.visible = this.chassi.visible;
        f.vida = 1;
        f.faisca = turbo && Math.random() > 0.24;
        f.vy = 0.25 + Math.random() * (f.faisca ? 2 : 0.68);
        f.m.material.color.set(f.faisca ? 0xffbc2f : 0xa99894);
      }
    }
    for (const f of this.fumaca) {
      if (f.vida <= 0) continue;
      f.vida -= dt * 3.1;
      f.m.position.x += dt * (j.kmh * 0.05 - (f.faisca ? 4 : 0));
      f.m.position.y += dt * f.vy;
      f.m.material.opacity = Math.max(0, f.vida) * (f.faisca ? 1 : 0.4);
      f.m.scale.setScalar(f.faisca ? 0.023 : 0.042 + 0.117 * (1 - f.vida));
      if (f.faisca) f.m.scale.x *= 3.2;
      if (f.vida <= 0) f.m.visible = false;
    }
  }
}
