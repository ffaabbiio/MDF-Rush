class Autodromo extends Loja {
  constructor(scene, j, heroi) {
    super(scene, false);
    this.j = j;
    this.heroi = heroi;
    this.ceu();
    this.pista();
    this.decorar();
    this.estacoes = EV.boxes.map((m) => this.boxEV(m));
    this.agrupar(false);
    const garagem = new Garagem(this);
    this.carroEV = garagem.criarEletrico(0xc1e4df);
    this.carroEV.add(heroi.raiz);
    const cores = [
      0xff4229, 0xffca16, 0x6c35d6, 0x00ad95, 0xef2586, 0xccdcf1, 0xf05913, 0x50b72d, 0x3854be, 0xffb606,
      0xcb2424,
    ];
    for (const e of j.rivais) e.mesh = garagem.criar(cores[e.i], e.i);
    for (const i of j.itens) {
      i.mesh = this.item(i.tipo);
      i.mesh.scale.setScalar(1.95);
    }
    this.criarEfeitos();
  }
  ponto(m, x = 0, h = 0) {
    const k = tangenteEV(m),
      a = x / Math.hypot(1, k);
    return new THREE.Vector3(curvaEV(m) + a, alturaEV(m) + h, -m + a * k);
  }
  colocar(g, m, x, h = 0) {
    g.position.copy(this.ponto(m, x, h));
    g.rotation.set(Math.atan(subidaEV(m)), -Math.atan(tangenteEV(m)), 0, 'YXZ');
  }
  blocoVia(m, x, h, w, y, d, mat, rot = 0) {
    const p = this.ponto(m, x, h);
    this.box(p.x, p.y, p.z, w, y, d, mat, 0, -Math.atan(tangenteEV(m)) + rot);
  }
  placaVia(m, x, h, w, y, mapa, rot = 0) {
    const p = this.ponto(m, x, h);
    this.lote(
      this.plano,
      this.mat(0xffffff, mapa, true, true),
      p.x,
      p.y,
      p.z,
      w,
      y,
      1,
      0,
      -Math.atan(tangenteEV(m)) + rot,
    );
  }
  letreiro(txt, cor, fundo, sub = '') {
    return this.textura(1024, 224, (c, w, h) => {
      c.fillStyle = fundo;
      c.fillRect(0, 0, w, h);
      c.lineWidth = 6;
      c.strokeStyle = cor;
      c.strokeRect(9, 9, w - 18, h - 18);
      c.fillStyle = cor;
      c.textAlign = 'center';
      c.font = 'italic 137px Label, Arial';
      c.fillText(txt, 512, sub ? 131 : 160, 960);
      if (sub) {
        c.font = '61px Label';
        c.fillText(sub, 512, 201);
      }
    });
  }
  ceu() {
    this.scene.background = this.textura(2048, 1024, (c, w, h) => {
      const gr = c.createLinearGradient(0, 0, 0, h * 0.7);
      gr.addColorStop(0, '#2775cb');
      gr.addColorStop(0.59, '#87d6ff');
      gr.addColorStop(0.84, '#ffeac4');
      gr.addColorStop(1, '#7babb7');
      c.fillStyle = gr;
      c.fillRect(0, 0, w, h);
      for (let i = 0; i < 38; i++) {
        const x = this.rand() * w,
          y = 100 + this.rand() * 380;
        c.fillStyle = '#ffffff42';
        c.beginPath();
        for (let q = 0; q < 9; q++) {
          const py = y - this.rand() * 19,
            rx = 42 + this.rand() * 51;
          c.moveTo(x + q * 24 + rx, py);
          c.ellipse(x + q * 24, py, rx, 5 + this.rand() * 28, 0, 0, 2 * Math.PI);
        }
        c.fill();
      }
    });
    this.scene.fog = new THREE.Fog(0xc5e1f1, 70, 274);
    this.scene.add(new THREE.HemisphereLight(0xe0f1ff, 0x9295ab, 1.64));
    const sol = new THREE.DirectionalLight(0xffefd2, 2.21);
    sol.position.set(-65, 65, 35);
    this.scene.add(sol);
    const montanha = new THREE.ConeGeometry(1, 1, 7);
    for (let m = -30; m < EV.distancia + 400; m += 25) {
      for (const s of [-1, 1]) {
        const h = 25 + this.rand() * 58;
        this.lote(
          montanha,
          this.mat(this.rand() < 0.5 ? 0x8098b3 : 0x637d9d, null, true),
          s * (85 + this.rand() * 115),
          h * 0.27,
          -m,
          68,
          h,
          89,
        );
      }
    }
  }
  faixa(a, b, x1, x2, h, mat, passo = 2, repetir = 8) {
    const v = [],
      f = [],
      uv = [];
    const n = Math.ceil((b - a) / passo);
    for (let i = 0; i <= n; i++) {
      const m = a + ((b - a) * i) / n;
      for (const x of [x1, x2]) v.push(...this.ponto(m, x, h).toArray());
      uv.push(0, (m - a) / repetir, 1, (m - a) / repetir);
      const j = i * 2;
      if (i) f.push(j - 2, j - 1, j, j, j - 1, j + 1);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geo.setIndex(f);
    geo.computeVertexNormals();
    this.mesh(this.scene, geo, mat);
  }
  pista() {
    const pav = this.textura(1024, 512, (c, w, h) => {
      c.fillStyle = '#39414b';
      c.fillRect(0, 0, w, h);
      for (let q = 0; q < 62000; q++) {
        c.fillStyle = this.rand() < 0.4 ? '#ffffff18' : '#0a0e201c';
        c.fillRect(this.rand() * w, this.rand() * h, 2, 2);
      }
      for (let k = 0; k < 4; k++)
        for (const x of [75, 176]) {
          const g = c.createLinearGradient(k * 256 + x - 34, 0, k * 256 + x + 34, 0);
          g.addColorStop(0, '#0a0c1c00');
          g.addColorStop(0.5, '#060e1b32');
          g.addColorStop(1, '#0a0c1c00');
          c.fillStyle = g;
          c.fillRect(k * 256 + x - 34, 0, 68, h);
        }
    });
    pav.wrapT = THREE.RepeatWrapping;
    const zebr = this.textura(64, 256, (c, w, h) => {
      c.fillStyle = '#ef2537';
      c.fillRect(0, 0, w, h);
      c.fillStyle = 'white';
      c.fillRect(0, 0, w, h / 2);
    });
    zebr.wrapT = THREE.RepeatWrapping;
    const checker = this.textura(1024, 128, (c, w, h) => {
      for (let x = 0; x < 32; x++)
        for (let y = 0; y < 4; y++) {
          c.fillStyle = (x + y) % 2 ? '#131721' : '#ffffff';
          c.fillRect(32 * x, 32 * y, 32, 32);
        }
    });
    const gramado = this.textura(16, 128, (c, w, h) => {
      c.fillStyle = '#77a044';
      c.fillRect(0, 0, w, h);
      c.fillStyle = '#689a42';
      c.fillRect(0, 0, w, h / 2);
    });
    gramado.wrapT = THREE.RepeatWrapping;
    const fim = EV.distancia + 260;
    this.faixa(-50, fim, -74, 74, -0.08, this.mat(0xffffff, gramado), 2, 21);
    this.faixa(-50, fim, -9, 9, 0, this.mat(0xffffff, pav), 2, 9);
    for (const s of [-1, 1]) {
      const lat = s * 9;
      this.faixa(-50, fim, lat - 0.86, lat + 0.86, 0.014, this.mat(0xffffff, zebr), 2, 5);
      this.faixa(-50, fim, s * 8.13 - 0.079, s * 8.13 + 0.079, 0.026, this.mat(0xfffdf1));
    }
    for (let m = -32; m < fim; m += 8) {
      for (const x of [-4.11, 0, 4.11]) this.blocoVia(m, x, 0.012, 0.123, 0.026, 3.52, 0xd6e0e3);
    }
    for (const meta of [...EV.inicios, EV.distancia]) {
      this.faixa(meta, meta + 2.25, -8.16, 8.16, 0.049, this.mat(0xffffff, checker, true), 1, 2.25);
      const m = meta || 74;
      for (const s of [-1, 1]) {
        this.blocoVia(m, s * 10, 4.16, 0.68, 8.5, 0.72, 0x10283e);
        this.blocoVia(m, s * 10, 3, 0.73, 4.8, 0.74, 0x007ba7);
      }
      this.blocoVia(m, 0, 7.55, 21, 2.79, 0.78, 0x102134);
      this.placaVia(
        m - 0.43,
        0,
        7.55,
        13.8,
        2.64,
        this.letreiro(
          meta === EV.distancia
            ? 'CHEGADA'
            : meta
              ? 'VOLTA ' + (1 + meta / EV.porVolta) + ' / ' + EV.voltas
              : 'CORRIDA ELÉTRICA',
          '#eeffff',
          '#075497',
        ),
      );
      for (const s of [-1, 1]) this.placaVia(m - 0.43, s * 8.49, 7.55, 3.01, 2.58, checker);
    }
  }
  decorar() {
    const placas = [
      ['LOJA DOMINGUES • MDF', '#12283d', '#ffbe2a'],
      ['CARTÃO DO SERJÃO', '#fff7ec', '#df3047'],
      ['RECARGA RÁPIDA', '#83fffd', '#103345'],
      ['MDF RUSH', '#ffcc34', '#10233d'],
    ].map((args) => this.letreiro(...args));
    const tronco = new THREE.CylinderGeometry(0.18, 0.29, 1, 6),
      folha = new THREE.ConeGeometry(1, 1, 8);
    for (let m = -20; m < EV.distancia + 240; m += 5) {
      for (const s of [-1, 1]) {
        const margem = s < 0 ? 12.6 : EV.boxes.some((b) => m > b - 125 && m < b + 80) ? 17.4 : 12.6;
        const x = margem * s;
        if (m >= 0 && m % 40 === 0) {
          this.blocoVia(m, x, 4.71, 0.167, 9.53, 0.167, 0x253241);
          this.blocoVia(m, x - s * 1.41, 9.54, 3.04, 0.136, 0.25, 0x253241);
          this.blocoVia(m, x - s * 2.73, 9.4, 1.46, 0.17, 0.75, this.mat(0xffffff, null, true));
        }
        if (m % 25 === 0) this.blocoVia(m, x, 0.53, 0.22, 1.28, 0.25, 0xb2bdc4);
        const p = this.ponto(m + this.rand() * 4, s * (19 + this.rand() * 14));
        const h = 4.4 + this.rand() * 7.8;
        this.lote(tronco, 0x493331, p.x, p.y + h * 0.17, p.z, 1, h * 0.41, 1);
        for (let i = 0; i < 3; i++)
          this.lote(
            folha,
            [0x14443d, 0x1b6354, 0x34805a][i],
            p.x,
            p.y + h * (0.416 + 0.191 * i),
            p.z,
            h * (0.285 - 0.052 * i),
            h * 0.54,
            h * (0.285 - 0.052 * i),
          );
        if (m % 60 === 0 && m > 0) {
          const ang = -s * 1.09;
          this.blocoVia(m, x, 1.61, 10.8, 2.38, 0.28, 0x202c39, ang);
          this.placaVia(
            m - 0.12,
            x - s * 0.175,
            1.61,
            10.75,
            2.34,
            placas[(Math.round(m / 60) + (s > 0 ? 2 : 0)) % 4],
            ang,
          );
        }
      }
    }
    const torcida = this.textura(1024, 256, (c, w, h) => {
      c.fillStyle = '#293541';
      c.fillRect(0, 0, w, h);
      for (let j = 0; j < 10; j++)
        for (let i = 0; i < 83; i++) {
          c.fillStyle = ['#d1f6fd', '#e94136', '#fed445', '#2279cc', '#427457', '#384758'][
            Math.floor(this.rand() * 6)
          ];
          c.fillRect(i * 12 + 1, j * 25 + 7, 10, 15);
          c.fillStyle = '#e6ab76';
          c.fillRect(i * 12 + 3, j * 25 + 1, 6, 7);
        }
    });
    for (const inicio of EV.inicios.flatMap((base) =>
      [4, 345, 762, 1196, 1435, 1890].map((m) => base + m),
    )) {
      for (let q = 0; q < 9; q++) {
        const m = inicio + q * 12;
        for (const s of [-1, 1]) {
          this.blocoVia(m, s * 18, 2.52, 5.1, 5.34, 12.4, 0x324664);
          this.placaVia(m, s * 15.28, 3.12, 12.76, 4.4, torcida, (-s * Math.PI) / 2);
          this.blocoVia(m, s * 17, 6.17, 7.45, 0.42, 12.7, 0x214461);
          this.blocoVia(m, s * 13.22, 6.09, 0.15, 0.33, 12.76, q % 2 ? 0x0c88df : 0xeaeaea);
          this.blocoVia(m, s * 14.84, 3.15, 0.12, 6.14, 0.135, 0x203244);
        }
      }
    }
  }
  boxEV(m) {
    const ciano = this.mat(0x32ffec, null, true),
      base = 0x17334c;
    const { inicio, fim, esquerda, direita } = EV.faixaVerde;
    const verde = this.mat(0x52ff8f, null, true);
    this.faixa(m - inicio, m - fim, esquerda, direita, 0.043, this.mat(0x06834d));
    this.faixa(m - inicio, m - fim, esquerda, esquerda + 0.17, 0.059, verde);
    this.faixa(m - fim, m + 75, esquerda, direita, 0.043, this.mat(0x1e626b));
    this.faixa(m - inicio, m + 75, 15.48, 15.67, 0.061, ciano);
    for (const d of [-5, 5]) {
      for (const x of [9.37, 15.46]) {
        this.blocoVia(m + d, x, 2.22, 0.41, 4.44, 0.59, base);
        this.blocoVia(m + d - 0.32, x, 2.22, 0.186, 4.43, 0.055, ciano);
      }
      this.blocoVia(m + d, 12.4, 4.42, 6.5, 0.41, 0.59, base);
      this.blocoVia(m + d - 0.319, 12.4, 4.42, 6.52, 0.115, 0.07, ciano);
    }
    this.placaVia(m - 5.36, 12.4, 5.041, 6.55, 1.324, this.letreiro('RECARGA EV', '#163743', '#46ffda'));
    const sinal = this.letreiro('BOX RECARGA EV  →', '#76fff4', '#0d3849');
    for (const d of [-169, -116, -65, -19]) {
      this.blocoVia(m + d, EV.faixaVerde.direita + 0.35, 2.25, 0.21, 4.6, 0.24, base);
      this.placaVia(m + d, 12.81, 4.62, 8.6, 1.9, sinal, -0.32);
    }
    for (let q = 0; q < 5; q++) {
      const dist = m - 81 + q * 14;
      this.blocoVia(dist, 12.21, 0.075, 3.1, 0.029, 0.42, verde);
    }
    this.blocoVia(m, 14.67, 1.15, 1.02, 2.3, 0.842, base);
    this.blocoVia(m, 14.112, 1.57, 0.122, 0.74, 0.69, ciano);
    const cable = new THREE.Group();
    this.scene.add(cable);
    this.colocar(cable, m, EV.lateralBox);
    for (let i = 0; i < 8; i++) this.mesh(cable, this.cilindro, ciano);
    return { m, cable };
  }

  criarEfeitos() {
    const map = this.textura(64, 64, (c) => {
      const g = c.createRadialGradient(32, 32, 1, 32, 32, 32);
      g.addColorStop(0, '#ffffff');
      g.addColorStop(0.46, '#ffffffbd');
      g.addColorStop(1, '#ffffff00');
      c.fillStyle = g;
      c.fillRect(0, 0, 64, 64);
    });
    this.fumos = Array.from({ length: 176 }, () => {
      const s = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map,
          color: 0x343641,
          transparent: true,
          opacity: 0,
          depthWrite: false,
        }),
      );
      s.visible = false;
      this.scene.add(s);
      return { s, vida: 0 };
    });
    this.idx = 0;
    this.timer = 0;
    this.raios = [];
    for (let i = 0; i < 40; i++) {
      const m = this.bloco(
        this.carroEV,
        0,
        0,
        0,
        0.025,
        0.025,
        1,
        this.mat(i % 2 ? 0x7ffeff : 0x00aaff, null, true),
      );
      this.raios.push(m);
    }
    this.brilhos = [];
    for (const s of [-1, 1]) {
      const b = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map,
          color: 0x00edff,
          transparent: true,
          opacity: 0.74,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
        }),
      );
      b.position.set(s * 1.04, 0.247, 1.67);
      b.scale.set(1.73, 1.43, 1);
      this.carroEV.add(b);
      this.brilhos.push(b);
    }
    this.fov = 55;
    this.giro = 0;
  }
  particulasEV(dt) {
    const j = this.j;
    this.timer -= dt;
    if (this.timer <= 0 && !j.pronta) {
      this.timer = 0.054;
      for (const e of j.rivais) {
        if (!e.mesh.visible) continue;
        const p = this.fumos[this.idx++ % this.fumos.length];
        p.s.position.copy(
          e.mesh.localToWorld(new THREE.Vector3(this.rand() > 0.5 ? 0.73 : -0.73, 0.335, 2.27)),
        );
        p.s.visible = true;
        p.vida = 1;
        // A fumaça herda parte da velocidade do rival e se dispersa atrás dele.
        p.avanco = (e.kmh / 3.6) * 0.38;
        p.drift = this.rand() - 0.5 + tangenteEV(e.m) * p.avanco;
      }
    }
    for (const f of this.fumos) {
      if (!f.s.visible) continue;
      f.vida -= dt * 1.4;
      if (f.vida <= 0) {
        f.s.visible = false;
        continue;
      }
      f.s.position.z -= dt * f.avanco;
      f.s.position.y += dt * 2.17;
      f.s.position.x += f.drift * dt;
      f.s.scale.setScalar(1.04 + 2.7 * (1 - f.vida));
      f.s.material.opacity = 0.68 * f.vida;
    }
    for (const b of this.brilhos) b.visible = j.turbo > 0;
    this.raios.forEach((m, i) => {
      m.visible = j.turbo > 0;
      if (!m.visible) return;
      const t = (j.tempo * 4.5 + i * 0.237) % 1;
      m.position.set(
        (i % 2 ? 1 : -1) * (1.074 + t * (0.16 + 0.16 * Math.sin(i))),
        0.15 + t * 0.44 * (1 + Math.sin(i * 2.2)),
        1.42 + t * 3.78,
      );
      m.rotation.x = -0.12 * (1 + Math.sin(i * 2.2));
      m.scale.set(0.014, 0.018, 0.55 * (1 - t) + 0.13);
    });
    for (const est of this.estacoes) {
      est.cable.visible = j.box?.m === est.m && j.box.fase === 'carga';
      if (!est.cable.visible) continue;
      let a = new THREE.Vector3(1.96, 1.62, 0);
      est.cable.children.forEach((mesh, i) => {
        const u = (i + 1) / 8;
        const b = new THREE.Vector3(
          1.96 - u,
          1.62 - u * 0.91 + (i === 7 ? 0 : 0.22 * Math.sin(36 * j.tempo + i * 3)),
          u * 0.9,
        );
        const d = b.clone().sub(a);
        mesh.position.lerpVectors(a, b, 0.5);
        mesh.scale.set(0.055, d.length() + 0.032, 0.055);
        mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
        a = b;
      });
    }
  }
  atualizar(j, dt, camera, abalo) {
    const m = j.metros,
      x = j.p.x;
    this.colocar(this.carroEV, m, x);
    this.carroEV.rotation.y -= j.p.vx * 0.012;
    this.carroEV.rotation.z = -j.p.vx * 0.003;
    this.heroi.pilotar(j.tempo, 0, true);
    this.heroi.raiz.position.set(EV.piloto.x, EV.piloto.y, EV.piloto.z);
    this.heroi.raiz.scale.setScalar(EV.piloto.scale);
    this.heroi.giro.rotation.y = MODELO.frenteDireita + Math.PI / 2;
    for (const wheel of this.carroEV.userData.rodas) wheel.rotation.x = -m / 0.35;
    for (const e of j.rivais) {
      e.mesh.visible = e.m - m > -8 && e.m - m < 210 && !(e.m - m < -3.8 && Math.abs(x - e.x) < 1.98);
      if (!e.mesh.visible) continue;
      this.colocar(e.mesh, e.m, e.x);
      for (const wheel of e.mesh.userData.rodas) wheel.rotation.x = -e.m / 0.35;
    }
    for (const item of j.itens) {
      const o = item.mesh;
      o.visible = !item.pego && item.m - m < 125 && item.m > m - 5;
      if (!o.visible) continue;
      this.colocar(o, item.m, item.x, 1.07 + 0.17 * Math.sin(3 * j.tempo + item.m));
      o.rotation.y += 0.34 * Math.sin(3 * j.tempo);
      o.rotation.z = 0.12;
    }
    const k = tangenteEV(m),
      box = clampEV((x - 7) / 5, 0, 1);
    const dist = 7.42 + Math.max(0, 1.14 - camera.aspect) * 3.5 + box * 1.8;
    const cam = this.ponto(m, x * 0.91 + box * 3.55, 3.24 + box * 1.12);
    cam.z += dist / Math.hypot(1, k);
    cam.x -= (k * dist) / Math.hypot(1, k);
    cam.y -= dist * subidaEV(m) * 0.67;
    camera.position.copy(cam);
    camera.position.x += abalo * (Math.random() - 0.5);
    camera.position.y += abalo * (Math.random() - 0.5);
    const alvo = this.ponto(m + 13, x * 0.64 - box * 4, -0.4);
    camera.lookAt(alvo);
    const tilt = clampEV((tangenteEV(m + 14) - k) * 0.45 - j.p.vx * 0.002, -0.065, 0.065);
    this.giro = THREE.MathUtils.damp(this.giro, tilt, 4.6, dt);
    camera.rotateZ(this.giro);
    this.fov = THREE.MathUtils.damp(this.fov, 54 + (j.turbo > 0 ? 9 : 0) + j.kmh * 0.015, 6, dt);
    camera.fov = this.fov;
    camera.updateProjectionMatrix();
    this.particulasEV(dt);
  }
}
