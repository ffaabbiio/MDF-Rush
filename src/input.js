// Entradas contínuas e pulsos curtos entre dois passos da física.
class InputManager {
  constructor() {
    this.kb = {};
    this.gp = {};
    this.touch = {};
    this.input = {};
    this.keys = new Set();
    this.pointers = new Map();
    this.pressed = new Set();
    this.pads = new Set();
    this.stage = 1;
    this.coarse = matchMedia('(pointer: coarse)');
    this.mobile = navigator.maxTouchPoints > 0 || /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent);
    this.buttons = [...document.querySelectorAll('#touch button')];
    this.coarse.addEventListener('change', () => this.visibility());
    window.addEventListener('gamepadconnected', (e) => this.connection(e.gamepad.index, true));
    window.addEventListener('gamepaddisconnected', (e) => this.connection(e.gamepad.index, false));
    window.addEventListener('keydown', (e) => this.keyboard(e, true));
    window.addEventListener('keyup', (e) => this.keyboard(e, false));
    for (const b of this.buttons) this.bindPointer(b, b.dataset.action);
    this.bindPointer($('torqueEV'), 'boost');
    this.bindPointer($('view'), 'attack', true);
    this.visibility();
    this.setStage(1);
  }
  merge() {
    const { kb, gp, touch, input } = this;
    for (const key of ['left', 'right', 'up', 'down', 'jump', 'boost', 'attack', 'start']) {
      const active = !!(kb[key] || gp[key] || (key !== 'start' && touch[key]));
      if (active && !input[key] && ['jump', 'boost', 'attack', 'start'].includes(key))
        this.pressed.add(key);
      input[key] = active;
    }
    input.glide = !!(input.jump || kb.glide);
  }
  take(key) {
    return this.pressed.delete(key);
  }
  reset() {
    this.keys.clear();
    this.kb = {};
    this.releasePointers();
    this.pressed.clear();
  }
  setStage(stage) {
    this.stage = stage;
    this.reset();
    for (const b of this.buttons) b.hidden = !b.dataset.stages.includes(String(stage));
    $('jumpLabel').textContent = stage === 4 ? 'PULAR / PLANAR' : 'PULAR';
    $('jumpHint').textContent = stage === 1 ? 'SEGURE PARA PLANAR' : stage === 2 ? 'EMPINE COM ◄' : '';
  }
  keyboard(e, down) {
    if (down && (e.altKey || e.ctrlKey || e.metaKey)) return;
    const code = e.code;
    if (
      ['Space', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Enter', 'NumpadEnter'].includes(code)
    )
      e.preventDefault();
    if (down && e.repeat) return;
    if (down) {
      if (code === 'KeyP' || code === 'Escape') return pausa();
      if (code === 'KeyR') return reiniciar();
      if (code === 'KeyM') return $('audio').click();
      this.keys.add(code);
    } else this.keys.delete(code);
    const held = (...codes) => codes.some((k) => this.keys.has(k));
    const enter = held('Enter', 'NumpadEnter'),
      combat = this.stage === 4 && $('overlay').hidden;
    const up = held('KeyW', 'ArrowUp'),
      space = held('Space'),
      shift = held('ShiftLeft', 'ShiftRight');
    Object.assign(this.kb, {
      left: held('KeyA', 'ArrowLeft'),
      right: held('KeyD', 'ArrowRight'),
      up,
      down: held('KeyS', 'ArrowDown'),
      jump: this.stage !== 3 && (space || up),
      glide: shift,
      boost: this.stage === 3 && (space || shift),
      attack: held('KeyE', 'KeyF') || (enter && combat),
      start: enter && !combat,
    });
    this.merge();
  }
  bindPointer(el, action, mouseOnly = false) {
    el.addEventListener('pointerdown', (e) => {
      if (e.button !== 0 || !$('overlay').hidden || el.disabled) return;
      if (mouseOnly && (this.stage !== 4 || e.pointerType === 'touch')) return;
      e.preventDefault();
      this.pointers.set(e.pointerId, { el, action });
      el.setPointerCapture(e.pointerId);
      this.readPointers();
    });
    const release = (e) => {
      if (this.pointers.get(e.pointerId)?.el !== el) return;
      this.pointers.delete(e.pointerId);
      this.readPointers();
    };
    for (const type of ['pointerup', 'pointercancel', 'pointerleave', 'lostpointercapture'])
      el.addEventListener(type, release);
    el.addEventListener('contextmenu', (e) => e.preventDefault());
  }
  releasePointers() {
    this.pointers.clear();
    this.readPointers();
  }
  readPointers() {
    this.touch = {};
    for (const { action } of this.pointers.values()) this.touch[action] = true;
    for (const b of this.buttons) b.classList.toggle('held', !!this.touch[b.dataset.action]);
    this.merge();
  }
  visibility() {
    const show = this.mobile && this.coarse.matches && !this.pads.size;
    $('game').classList.toggle('touchEnabled', show);
    $('game').classList.toggle('padEnabled', !!this.pads.size);
    if (!show) {
      for (const [id, p] of this.pointers) if (this.buttons.includes(p.el)) this.pointers.delete(id);
      this.readPointers();
    }
    $('torqueEV').querySelector('small').textContent = this.pads.size ? 'B / LB' : 'ESPAÇO / SHIFT';
  }
  connection(index, on) {
    if (this.pads.has(index) === on) return;
    if (on) this.pads.add(index);
    else {
      this.pads.delete(index);
      this.gp = {};
      this.merge();
    }
    this.visibility();
    const toast = $('padToast');
    toast.textContent = on ? 'Controle conectado' : 'Controle desconectado';
    toast.hidden = false;
    clearTimeout(this.toastTimer);
    this.toastTimer = setTimeout(() => (toast.hidden = true), 2000);
  }
  updateGamepad() {
    if (!navigator.getGamepads) return;
    let list;
    try {
      list = navigator.getGamepads();
    } catch {
      return;
    }
    for (const index of this.pads)
      if (!list[index] || list[index].connected === false) this.connection(index, false);
    const gp = this.gp;
    for (const key in gp) gp[key] = false;
    for (const pad of list) {
      if (!pad || pad.connected === false) continue;
      this.connection(pad.index, true);
      const axis = (i) => (Math.abs(pad.axes[i]) > 0.2 ? pad.axes[i] : 0);
      const x = axis(0),
        y = axis(1);
      const button = (i) => !!pad.buttons[i]?.pressed;
      const trigger = (i) => (pad.buttons[i]?.value ?? 0) > 0.2;
      gp.left ||= x < 0 || button(14);
      gp.right ||= x > 0 || button(15);
      gp.up ||= y < 0 || trigger(7) || button(12);
      gp.down ||= y > 0 || trigger(6) || button(13);
      gp.jump ||= button(0);
      gp.attack ||= button(2) || button(5);
      gp.boost ||= button(1) || button(4);
      gp.start ||= button(9);
    }
    this.merge();
  }
}
