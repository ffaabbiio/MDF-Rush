// O Extrato, a mira e o carimbo compartilham o relógio da simulação.
class Extrato3D {
  constructor(k) {
    const g = (this.raiz = k.grupo());
    this.corpo = k.grupo(0, 0, 0, g);
    const corpo = this.corpo,
      preto = 0x160f25,
      vermelho = 0xcf1234;
    const led = k.mat(0xff1839, null, true),
      branco = k.mat(0xfff4ce, null, true);
    const tex = k.textura(640, 896, (c, w, h) => {
      c.fillStyle = '#fff1d6';
      c.fillRect(0, 0, w, h);
      c.fillStyle = '#a01d3d';
      c.textAlign = 'center';
      c.font = '61px Label';
      c.fillText('FATURA DO SERJÃO', 320, 126, 570);
      for (let x = 12; x < 635; x += 23) {
        c.fillRect(x, 142, 15, 6);
        c.fillRect(x, 715, 15, 5);
      }
      c.fillStyle = '#f6d9c1';
      for (let y = 144; y < 423; y += 36) c.fillRect(39, y, 562, 4);
      c.fillStyle = '#b42c32';
      c.font = '35px Label';
      ['HARLEY', 'CARRO ELÉTRICO', 'PC GAMER', 'PS5'].forEach((nome, i) => {
        c.textAlign = 'left';
        c.fillText(nome, 39, 515 + i * 53);
        c.textAlign = 'right';
        c.fillText('R$  $$$$ ,00', 598, 515 + i * 53);
        for (let x = 285; x < 395; x += 13) c.fillRect(x, 510 + i * 53, 5, 4);
      });
      c.fillStyle = '#29172a';
      for (let x = 50; x < 598; x += 9) c.fillRect(x, 749, 2 + Math.floor(k.rand() * 6), 73);
    });
    this.folha = new THREE.MeshBasicMaterial({ map: tex });
    k.bloco(corpo, 0, 0, 0, 2.53, 3.38, 0.42, 0xc89971, 0.11);
    k.mesh(corpo, new THREE.PlaneGeometry(2.5, 3.39, 1, 8), this.folha, 0, 0, 0.219);
    for (let i = 0; i < 12; i++)
      k.bloco(corpo, -1.14 + i * 0.207, -1.683, 0.105, 0.15, 0.15, 0.19, branco).rotation.z = 0.785;
    for (const [r, w, mat] of [
      [0.336, 2.92, 0xffebca],
      [0.267, 3.015, 0xc8a580],
      [0.197, 3.09, preto],
      [0.12, 3.12, led],
    ])
      k.mesh(corpo, new THREE.CylinderGeometry(r, r, w, 40), mat, 0, 1.74, -0.08).rotation.z = Math.PI / 2;
    this.maos = [];
    for (const s of [-1, 1]) {
      const olho = k.grupo(s * 0.518, 0.62, 0.235, corpo);
      olho.rotation.z = s * 0.306;
      k.bloco(olho, 0, 0, 0.038, 0.942, 0.589, 0.155, preto, 0.077);
      k.bloco(olho, 0, 0.022, 0.132, 0.789, 0.432, 0.079, led, 0.032);
      k.bloco(olho, -s * 0.107, -0.01, 0.188, 0.26, 0.338, 0.055, preto, 0.024);
      k.bloco(olho, -s * 0.053, 0.071, 0.222, 0.095, 0.122, 0.032, branco);
      k.bloco(olho, 0, 0.289, 0.159, 1.158, 0.162, 0.156, preto, 0.048).rotation.z = s * 0.1;
      k.luz(olho, 0, 0, 0.268, 1.37, 0.85, 0xff0632, 0.54);
      k.bloco(corpo, s * 0.208, 0.081, 0.24, 0.46, 0.118, 0.09, preto, 0.038).rotation.z = -s * 0.25;
      const mao = k.grupo(s * 1.57, 0.19, 0, corpo);
      this.maos.push(mao);
      k.bloco(mao, 0, 0, 0, 0.577, 0.94, 0.652, preto, 0.143);
      k.bloco(mao, 0, 0, 0.325, 0.58, 0.81, 0.164, vermelho, 0.067);
      for (let i = 0; i < 3; i++)
        k.bloco(mao, 0.057 * s, 0.25 - i * 0.25, 0.441, 0.51, 0.214, 0.212, 0x33243b, 0.06);
      k.bloco(mao, -0.23 * s, -0.114, 0.51, 0.202, 0.45, 0.2, led, 0.057);
    }
    this.aura = k.luz(g, 0, 0, -0.62, 7.66, 7.88, 0xff153e, 0.44);
    this.carimbo = k.grupo();
    const stamp = this.carimbo;
    k.bloco(stamp, 0, 0.53, 0, 3.04, 0.97, 1.32, vermelho, 0.115);
    k.bloco(stamp, 0, 0.105, 0, 3.21, 0.196, 1.37, preto, 0.042);
    k.bloco(stamp, 0, 1.037, 0, 2.51, 0.157, 1.07, led, 0.07);
    k.mesh(stamp, new THREE.CylinderGeometry(0.32, 0.49, 0.75, 24), 0x87122a, 0, 1.37, 0);
    k.mesh(stamp, new THREE.SphereGeometry(0.624, 24, 16), 0xff173d, 0, 1.94, 0).scale.y = 0.76;
    k.etiqueta(stamp, k.texto('NEGADO!', '#fff', '#bb0824', 512, 125), 0, 0.576, 0.67, 2.82, 0.706);
    this.mira = k.grupo();
    k.bloco(this.mira, 0, 0.042, 0, 3.09, 0.066, 1.32, led);
    k.luz(this.mira, 0, 0.15, 0.22, 4.62, 1.64, 0xff1738, 0.94);
    for (const x of [-1.5, 1.5]) k.bloco(this.mira, x, 2.11, 0, 0.032, 4.24, 0.032, led);
    this.perigo = k.grupo();
    for (let i = 0; i < 13; i++)
      for (const s of [-1, 1])
        k.bloco(this.perigo, i + 1, 1.08 + s * 0.154, 0.23, 0.435, 0.079, 0.11, led).rotation.z = s * 0.84;
  }
  animar(j, t) {
    const { b } = j,
      g = this.raiz;
    g.visible = b.vida > 0;
    g.position.set(b.x, b.y, 0);
    g.rotation.set(
      0.035 * Math.sin(t * 3),
      -0.23 + 0.091 * Math.sin(t * 2.4),
      j.investida ? 0.22 : Math.sin(t * 2.63) * 0.061,
    );
    this.corpo.scale.set(1 + (b.flash > 0 ? 0.044 : 0), b.escala, 1);
    this.folha.color.set(
      b.flash > 0 ? 0xff995e : j.fase === 3 ? 0xff5851 : j.vulneravel ? 0xffe766 : 0xffffff,
    );
    this.maos.forEach((m, i) => {
      m.position.y = 0.12 + 0.205 * Math.sin(4.81 * t + i * 3);
      m.rotation.z = (i ? 1 : -1) * (0.24 + Math.sin(t) * 0.13);
    });
    this.aura.material.opacity = (j.fase === 3 ? 0.82 : 0.41) + 0.13 * Math.sin(t * 7);
    this.carimbo.visible = !!j.carimbo;
    this.mira.visible = !!j.carimbo?.mira;
    if (j.carimbo) {
      this.carimbo.position.set(j.carimbo.x, j.carimbo.y, 0.45);
      this.mira.position.set(j.carimbo.x, 0, 0);
    }
    this.perigo.visible = !!(j.fase === 3 && j.aviso) && Math.sin(t * 15) > -0.6;
  }
}
