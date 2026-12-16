// รองรับ roundRect บนเบราว์เซอร์รุ่นเก่า
if (window.CanvasRenderingContext2D && !CanvasRenderingContext2D.prototype.roundRect) {
  CanvasRenderingContext2D.prototype.roundRect = function (x, y, w, h, r) {
    if (typeof r === 'number') r = [r, r, r, r];
    const [tl, tr, br, bl] = r;
    this.beginPath();
    this.moveTo(x + tl, y);
    this.lineTo(x + w - tr, y);
    this.quadraticCurveTo(x + w, y, x + w, y + tr);
    this.lineTo(x + w, y + h - br);
    this.quadraticCurveTo(x + w, y + h, x + w - br, y + h);
    this.lineTo(x + bl, y + h);
    this.quadraticCurveTo(x, y + h, x, y + h - bl);
    this.lineTo(x, y + tl);
    this.quadraticCurveTo(x, y, x + tl, y);
    this.closePath();
    return this;
  };
}

export class SceneRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.viewW = window.innerWidth;
    this.viewH = window.innerHeight;
    this.particles = [];
    this.motes = Array.from({ length: 24 }, (_, i) => ({
      x: (i * 0.137) % 1,
      y: (i * 0.293) % 0.85,
      r: 1.5 + (i % 3) * 0.9,
      sp: 0.4 + (i % 5) * 0.15,
      phase: i * 1.1
    }));
    this.butterflies = [
      { x: 0.25, y: 0.56, phase: 0, color: '#F7D060' },
      { x: 0.72, y: 0.46, phase: 2.3, color: '#9FD8F5' }
    ];
    this.clouds = [
      { x: 0.12, y: 0.12, s: 0.95, v: 0.0035 },
      { x: 0.52, y: 0.09, s: 1.25, v: 0.0025 },
      { x: 0.86, y: 0.15, s: 0.82, v: 0.0042 }
    ];
    this.resize();
  }

  resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.viewW = window.innerWidth;
    this.viewH = window.innerHeight;
    this.canvas.width = Math.floor(this.viewW * dpr);
    this.canvas.height = Math.floor(this.viewH * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  getPathPoint(t) {
    const { viewW, viewH } = this;
    const p0 = { x: viewW * 0.17, y: viewH * 0.73 };
    const p1 = { x: viewW * 0.56, y: viewH * 0.77 };
    const p2 = { x: viewW * 0.80, y: viewH * 0.56 };
    const p3 = { x: viewW * 0.56, y: viewH * 0.44 };
    const p4 = { x: viewW * 0.29, y: viewH * 0.36 };

    if (t <= 0.52) {
      const u = t / 0.52;
      const m = 1 - u;
      return {
        x: m * m * p0.x + 2 * m * u * p1.x + u * u * p2.x,
        y: m * m * p0.y + 2 * m * u * p1.y + u * u * p2.y,
        scale: 1.06 - u * 0.14
      };
    }
    const u = (t - 0.52) / 0.48;
    const m = 1 - u;
    return {
      x: m * m * p2.x + 2 * m * u * p3.x + u * u * p4.x,
      y: m * m * p2.y + 2 * m * u * p3.y + u * u * p4.y,
      scale: 0.92 - u * 0.17
    };
  }

  spawnParticles(x, y, count, kind, calmMode) {
    const total = calmMode ? Math.min(count, 6) : count;
    const colors = kind === 'heart'
      ? ['#EB786E', '#F5A65B', '#F8D486']
      : ['#68B984', '#F6BD56', '#EB7E68', '#7EBCE8'];
    for (let i = 0; i < total; i++) {
      const angle = (Math.PI * 2 * i) / total + (Math.random() - 0.5) * 0.4;
      const speed = 45 + Math.random() * 95;
      this.particles.push({
        x, y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 68,
        life: 1,
        size: 6 + Math.random() * 6,
        color: colors[i % colors.length]
      });
    }
  }

  render(state, dt) {
    const { ctx, viewW, viewH } = this;
    ctx.clearRect(0, 0, viewW, viewH);

    if (!state.arEnabled) {
      this.drawStorybookBackground(state);
      this.drawAmbientMagic(state);
    }

    this.drawPath(state);
    this.drawHome(this.getPathPoint(1), state);
    this.drawFood(this.getPathPoint(0.52), state);
    this.drawAnimal(this.getPathPoint(state.progress), state);
    this.updateAndDrawParticles(dt);
  }

  drawStorybookBackground(state) {
    const { ctx, viewW, viewH } = this;
    const sky = ctx.createLinearGradient(0, 0, 0, viewH * 0.52);
    sky.addColorStop(0, '#96C9E8');
    sky.addColorStop(0.5, '#D4EAF6');
    sky.addColorStop(1, '#FDF4DC');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, viewW, viewH);

    // ดวงอาทิตย์และลำแสงแดด
    const sunX = viewW * 0.80;
    const sunY = viewH * 0.15;
    const sunGlow = ctx.createRadialGradient(sunX, sunY, 12, sunX, sunY, 150);
    sunGlow.addColorStop(0, 'rgba(255, 250, 215, 0.98)');
    sunGlow.addColorStop(0.32, 'rgba(255, 238, 175, 0.45)');
    sunGlow.addColorStop(1, 'rgba(255, 238, 175, 0)');
    ctx.fillStyle = sunGlow;
    ctx.beginPath();
    ctx.arc(sunX, sunY, 150, 0, Math.PI * 2);
    ctx.fill();

    if (!state.calmMode) {
      ctx.save();
      const beamAlpha = 0.065 + Math.sin(state.idleTime * 0.9) * 0.015;
      ctx.fillStyle = rgba(255, 248, 210, ${beamAlpha});
      [
        [sunX - 30, sunY + 20, viewW * 0.18, viewH * 0.72, viewW * 0.34, viewH * 0.72],
        [sunX - 10, sunY + 25, viewW * 0.45, viewH * 0.68, viewW * 0.62, viewH * 0.68]
      ].forEach(([x1, y1, x2, y2, x3, y3]) => {
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.lineTo(x3, y3);
        ctx.closePath();
        ctx.fill();
      });
      ctx.restore();
    }

    this.clouds.forEach((c) => {
      if (!state.calmMode) {
        c.x += c.v * 0.012;
        if (c.x > 1.18) c.x = -0.18;
      }
      this.drawCloud(c.x * viewW, c.y * viewH, c.s * 36);
    });

    // ทิวเขาไกล + เนินเขากลาง
    const farMtn = ctx.createLinearGradient(0, viewH * 0.22, 0, viewH * 0.44);
    farMtn.addColorStop(0, '#9EC0D6');
    farMtn.addColorStop(1, '#CFE2E8');
    ctx.fillStyle = farMtn;
    ctx.beginPath();
    ctx.moveTo(0, viewH * 0.39);
    ctx.quadraticCurveTo(viewW * 0.18, viewH * 0.23, viewW * 0.38, viewH * 0.35);
    ctx.quadraticCurveTo(viewW * 0.62, viewH * 0.21, viewW * 0.85, viewH * 0.34);
    ctx.lineTo(viewW, viewH * 0.31);
    ctx.lineTo(viewW, viewH);
    ctx.lineTo(0, viewH);
    ctx.closePath();
    ctx.fill();

    const midHill = ctx.createLinearGradient(0, viewH * 0.28, 0, viewH * 0.48);
    midHill.addColorStop(0, '#8BBF9A');
    midHill.addColorStop(1, '#B3D7AD');
    ctx.fillStyle = midHill;
    ctx.beginPath();
    ctx.moveTo(0, viewH * 0.41);
    ctx.quadraticCurveTo(viewW * 0.30, viewH * 0.28, viewW * 0.58, viewH * 0.38);
    ctx.quadraticCurveTo(viewW * 0.82, viewH * 0.29, viewW, viewH * 0.39);
    ctx.lineTo(viewW, viewH);
    ctx.lineTo(0, viewH);
    ctx.closePath();
    ctx.fill();

    // ทุ่งหญ้าหลัก
    const grass = ctx.createLinearGradient(0, viewH * 0.33, 0, viewH);
    grass.addColorStop(0, '#A5CE8E');
    grass.addColorStop(0.35, '#86BA72');
    grass.addColorStop(0.75, '#6CA35B');
    grass.addColorStop(1, '#588D4A');
    ctx.fillStyle = grass;
    ctx.beginPath();
    ctx.moveTo(0, viewH * 0.38);
    ctx.quadraticCurveTo(viewW * 0.48, viewH * 0.31, viewW, viewH * 0.40);
    ctx.lineTo(viewW, viewH);
    ctx.lineTo(0, viewH);
    ctx.closePath();
    ctx.fill();

    this.drawStream(state);
    this.drawTree(viewW * 0.09, viewH * 0.37, 0.96);
    this.drawTree(viewW * 0.90, viewH * 0.38, 1.06);
    this.drawTree(viewW * 0.46, viewH * 0.32, 0.58);
    this.drawWoodenFence(viewW * 0.14, viewH * 0.37);
    this.drawWildflowers(state);
  }

  drawCloud(x, y, r) {
    const { ctx } = this;
    ctx.save();
    ctx.fillStyle = 'rgba(195, 218, 232, 0.55)';
    ctx.beginPath();
    ctx.arc(x, y + 4, r, 0, Math.PI * 2);
    ctx.arc(x + r * 0.9, y - r * 0.15 + 4, r * 0.82, 0, Math.PI * 2);
    ctx.arc(x + r * 1.68, y + r * 0.08 + 4, r * 0.66, 0, Math.PI * 2);
    ctx.arc(x - r * 0.82, y + r * 0.14 + 4, r * 0.66, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = 'rgba(255, 254, 249, 0.88)';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.arc(x + r * 0.9, y - r * 0.2, r * 0.82, 0, Math.PI * 2);
    ctx.arc(x + r * 1.68, y + r * 0.06, r * 0.66, 0, Math.PI * 2);
    ctx.arc(x - r * 0.82, y + r * 0.12, r * 0.66, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  drawStream(state) {
    const { ctx, viewW, viewH } = this;
    ctx.save();
    const streamGrad = ctx.createLinearGradient(viewW * 0.68, viewH * 0.62, viewW * 0.95, viewH);
    streamGrad.addColorStop(0, 'rgba(155, 216, 236, 0.85)');
    streamGrad.addColorStop(1, 'rgba(110, 184, 214, 0.92)');
    ctx.fillStyle = streamGrad;
    ctx.beginPath();
    ctx.moveTo(viewW * 0.72, viewH * 0.65);
    ctx.quadraticCurveTo(viewW * 0.86, viewH * 0.72, viewW * 0.74, viewH * 0.86);
    ctx.quadraticCurveTo(viewW * 0.66, viewH * 0.95, viewW * 0.76, viewH);
    ctx.lineTo(viewW * 0.94, viewH);
    ctx.quadraticCurveTo(viewW * 0.84, viewH * 0.92, viewW * 0.92, viewH * 0.81);
    ctx.quadraticCurveTo(viewW * 0.99, viewH * 0.70, viewW * 0.80, viewH * 0.65);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    const shift = state.calmMode ? 0 : Math.sin(state.idleTime * 2) * 4;
    [[0.79, 0.72, 18], [0.83, 0.82, 22], [0.77, 0.91, 20]].forEach(([rx, ry, rw]) => {
      ctx.beginPath();
      ctx.moveTo(viewW * rx - rw / 2 + shift, viewH * ry);
      ctx.lineTo(viewW * rx + rw / 2 + shift, viewH * ry);
      ctx.stroke();
    });
    ctx.restore();
  }

  drawTree(x, y, scale) {
    const { ctx } = this;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);

    ctx.fillStyle = 'rgba(38, 68, 34, 0.22)';
    ctx.beginPath();
    ctx.ellipse(0, 30, 42, 11, 0, 0, Math.PI * 2);
    ctx.fill();

    const trunkGrad = ctx.createLinearGradient(-9, 0, 9, 0);
    trunkGrad.addColorStop(0, '#9B6E4E');
    trunkGrad.addColorStop(1, '#6E4A32');
    ctx.fillStyle = trunkGrad;
    ctx.beginPath();
    ctx.roundRect(-9, -18, 18, 48, 6);
    ctx.fill();

    [
      [-19, -24, 25, '#4F8649'],
      [19, -22, 23, '#589251'],
      [0, -42, 29, '#69A45E'],
      [-6, -48, 19, '#84BD73']
    ].forEach(([px, py, pr, col]) => {
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.arc(px, py, pr, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.restore();
  }

  drawWoodenFence(x, y) {
    const { ctx } = this;
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = '#B88B63';
    ctx.strokeStyle = '#7E5A3B';
    ctx.lineWidth = 1.5;
    ctx.fillRect(0, -10, 68, 4);
    ctx.fillRect(0, -2, 68, 4);
    [4, 24, 44, 62].forEach((px) => {
      ctx.beginPath();
      ctx.roundRect(px, -16, 6, 22, 2);
      ctx.fill();
      ctx.stroke();
    });
    ctx.restore();
  }

  drawWildflowers(state) {
    const { ctx, viewW, viewH } = this;
    const sway = state.calmMode ? 0 : Math.sin(state.idleTime * 2.2) * 2.2;
    [
      [0.08, 0.56, '#FFF6CC'], [0.12, 0.62, '#F7B7C2'], [0.34, 0.62, '#FFF6CC'],
      [0.44, 0.55, '#D7C6F5'], [0.64, 0.66, '#FFF6CC'], [0.91, 0.53, '#F7B7C2'],
      [0.24, 0.46, '#FFF6CC'], [0.68, 0.39, '#D7C6F5']
    ].forEach(([fx, fy, petalColor]) => {
      const x = viewW * fx;
      const y = viewH * fy;
      ctx.strokeStyle = '#4B8242';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(x + sway * 0.5, y - 6, x + sway, y - 11);
      ctx.stroke();
      ctx.fillStyle = petalColor;
      [[-3, 0], [3, 0], [0, -3], [0, 3]].forEach(([dx, dy]) => {
        ctx.beginPath();
        ctx.arc(x + sway + dx, y - 12 + dy, 2.6, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.fillStyle = '#F2B441';
      ctx.beginPath();
      ctx.arc(x + sway, y - 12, 2, 0, Math.PI * 2);
      ctx.fill();
    });
  }

  drawAmbientMagic(state) {
    if (state.calmMode) return;
    const { ctx, viewW, viewH } = this;
    ctx.save();
    this.motes.forEach((m) => {
      const mx = ((m.x + Math.sin(state.idleTime * m.sp + m.phase) * 0.025) % 1) * viewW;
      const my = (((m.y - state.idleTime * m.sp * 0.015) % 0.85) + 0.85) % 0.85 * viewH;
      const alpha = 0.28 + Math.sin(state.idleTime * 2 + m.phase) * 0.18;
      ctx.fillStyle = rgba(255, 248, 205, ${Math.max(0.08, alpha)});
      ctx.beginPath();
      ctx.arc(mx, my, m.r, 0, Math.PI * 2);
      ctx.fill();
    });

    this.butterflies.forEach((b, idx) => {
      const bx = viewW * b.x + Math.sin(state.idleTime * 0.9 + b.phase) * 26;
      const by = viewH * b.y + Math.cos(state.idleTime * 1.4 + b.phase) * 14;
      const flap = Math.abs(Math.sin(state.idleTime * 8 + idx));
      ctx.save();
      ctx.translate(bx, by);
      ctx.fillStyle = b.color;
      ctx.beginPath();
      ctx.ellipse(-3, 0, 5.5 * flap + 1.5, 4, -0.3, 0, Math.PI * 2);
      ctx.ellipse(3, 0, 5.5 * flap + 1.5, 4, 0.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });
    ctx.restore();
  }

  drawPath(state) {
    const { ctx, viewW } = this;
    ctx.save();
    const samples = 48;
    const pts = Array.from({ length: samples + 1 }, (_, i) => this.getPathPoint(i / samples));

    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    ctx.beginPath();
    pts.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y + 5) : ctx.lineTo(p.x, p.y + 5)));
    ctx.strokeStyle = state.arEnabled ? 'rgba(35, 28, 20, 0.32)' : 'rgba(56, 88, 46, 0.30)';
    ctx.lineWidth = Math.max(40, viewW * 0.06);
    ctx.stroke();

    ctx.beginPath();
    pts.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
    ctx.strokeStyle = state.arEnabled ? 'rgba(242, 224, 188, 0.82)' : '#EDD9B2';
    ctx.lineWidth = Math.max(33, viewW * 0.05);
    ctx.stroke();

    const progIdx = Math.floor(state.progress * samples);
    if (progIdx > 0) {
      ctx.beginPath();
      for (let i = 0; i <= progIdx; i++) {
        if (i === 0) ctx.moveTo(pts[i].x, pts[i].y);
        else ctx.lineTo(pts[i].x, pts[i].y);
      }
      ctx.strokeStyle = 'rgba(92, 184, 126, 0.62)';
      ctx.lineWidth = Math.max(16, viewW * 0.024);
      ctx.stroke();
    }

    for (let i = 2; i < samples - 1; i += 3) {
      const p = pts[i];
      const passed = i <= progIdx;
      ctx.fillStyle = passed ? 'rgba(255, 252, 236, 0.94)' : 'rgba(222, 198, 156, 0.9)';
      ctx.strokeStyle = passed ? 'rgba(116, 186, 138, 0.55)' : 'rgba(176, 148, 108, 0.45)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.ellipse(p.x, p.y, 9.5 * p.scale, 5.2 * p.scale, i % 2 === 0 ? 0.14 : -0.14, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    ctx.fillStyle = 'rgba(255, 253, 246, 0.95)';
    ctx.beginPath();
    ctx.arc(pts[0].x, pts[0].y, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#488864';
    ctx.beginPath();
    ctx.arc(pts[0].x, pts[0].y, 6.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  drawHome(pt, state) {
    const { ctx, viewW } = this;
    ctx.save();
    ctx.translate(pt.x, pt.y - 18 * pt.scale);
    const s = pt.scale * (viewW < 600 ? 0.85 : 1.04);
    ctx.scale(s, s);

    ctx.fillStyle = 'rgba(26, 38, 26, 0.28)';
    ctx.beginPath();
    ctx.ellipse(0, 26, 70, 17, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#B9684E';
    ctx.beginPath();
    ctx.roundRect(24, -70, 18, 34, 4);
    ctx.fill();
    ctx.fillStyle = '#8F4832';
    ctx.fillRect(22, -73, 22, 5);

    if (!state.calmMode) {
      const smokeY = -80 - ((state.idleTime * 15) % 26);
      const smokeAlpha = Math.max(0, 0.65 - ((state.idleTime * 15) % 26) / 40);
      ctx.fillStyle = rgba(255, 255, 255, ${smokeAlpha});
      ctx.beginPath();
      ctx.arc(33 + Math.sin(state.idleTime * 2) * 4, smokeY, 8.5, 0, Math.PI * 2);
      ctx.fill();
    }

    const wallGrad = ctx.createLinearGradient(-48, -24, 48, 26);
    wallGrad.addColorStop(0, '#FFF8E7');
    wallGrad.addColorStop(1, '#ECD6B0');
    ctx.fillStyle = wallGrad;
    ctx.beginPath();
    ctx.roundRect(-48, -24, 96, 50, 9);
    ctx.fill();
    ctx.strokeStyle = '#C4A57B';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = '#B6B1A4';
    ctx.beginPath();
    ctx.roundRect(-49, 17, 98, 9, 4);
    ctx.fill();

    const roofGrad = ctx.createLinearGradient(0, -74, 0, -16);
    roofGrad.addColorStop(0, '#DE7456');
    roofGrad.addColorStop(1, '#B24E36');
    ctx.fillStyle = roofGrad;
    ctx.beginPath();
    ctx.moveTo(-62, -18);
    ctx.lineTo(0, -74);
    ctx.lineTo(62, -18);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#8A3824';
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.fillStyle = '#FFE89E';
    ctx.beginPath();
    ctx.arc(0, -40, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#8D5B3C';
    ctx.lineWidth = 1.8;
    ctx.stroke();

    ctx.fillStyle = '#8B5838';
    ctx.beginPath();
    ctx.roundRect(-15, -7, 30, 33, [15, 15, 0, 0]);
    ctx.fill();
    ctx.fillStyle = '#F5CC66';
    ctx.beginPath();
    ctx.arc(8, 10, 3, 0, Math.PI * 2);
    ctx.fill();

    [[-31, 2], [31, 2]].forEach(([wx, wy]) => {
      ctx.fillStyle = state.completed ? '#FFE47A' : '#D4EAF2';
      ctx.beginPath();
      ctx.arc(wx, wy, 9.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#8B5838';
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.fillStyle = '#C76D4E';
      ctx.fillRect(wx - 8, wy + 10, 16, 5);
      ctx.fillStyle = '#F28B9C';
      ctx.beginPath();
      ctx.arc(wx - 4, wy + 9, 2.5, 0, Math.PI * 2);
      ctx.arc(wx + 4, wy + 9, 2.5, 0, Math.PI * 2);
      ctx.fill();
    });

    ctx.restore();
  }

  drawFood(pt, state) {
    if (state.foodEaten) return;
    const { ctx, viewW } = this;
    ctx.save();
    const bob = Math.sin(state.idleTime * 3) * 2.5;
    ctx.translate(pt.x, pt.y - 6 + bob);
    const s = pt.scale * (viewW < 600 ? 0.88 : 1.04);
    ctx.scale(s, s);

    ctx.fillStyle = 'rgba(26, 38, 26, 0.24)';
    ctx.beginPath();
    ctx.ellipse(0, 12 - bob * 0.5, 30, 9.5, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#E4C8A2';
    ctx.beginPath();
    ctx.ellipse(0, 7, 27, 8.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#B89364';
    ctx.lineWidth = 1.6;
    ctx.stroke();

    if (state.animal === 'rabbit') {
      ctx.save();
      ctx.rotate(-0.22);
      const grad = ctx.createLinearGradient(-20, 0, 20, 0);
      grad.addColorStop(0, '#F69240');
      grad.addColorStop(1, '#DC6620');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(-21, 2);
      ctx.quadraticCurveTo(6, -13, 19, -2);
      ctx.quadraticCurveTo(19, 10, -21, 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(155, 58, 14, 0.38)';
      ctx.lineWidth = 1.5;
      [-4, 4, 10].forEach((lx) => {
        ctx.beginPath();
        ctx.moveTo(lx, -5);
        ctx.lineTo(lx - 1, 3);
        ctx.stroke();
      });
      ctx.fillStyle = '#5CA354';
      ctx.beginPath();
      ctx.ellipse(23, -6, 9.5, 4.2, -0.4, 0, Math.PI * 2);
      ctx.ellipse(24, 0, 8.5, 3.6, 0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    } else if (state.animal === 'cat') {
      const fishGrad = ctx.createLinearGradient(0, -10, 0, 10);
      fishGrad.addColorStop(0, '#648FB2');
      fishGrad.addColorStop(0.5, '#C8DCE8');
      fishGrad.addColorStop(1, '#EAF2F6');
      ctx.fillStyle = fishGrad;
      ctx.beginPath();
      ctx.ellipse(-2, -1, 19, 9.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#6F95B4';
      ctx.beginPath();
      ctx.moveTo(15, -1);
      ctx.lineTo(25, -8.5);
      ctx.lineTo(25, 6.5);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#2A343B';
      ctx.beginPath();
      ctx.arc(-11, -3, 2.3, 0, Math.PI * 2);
      ctx.fill();
    } else {
      const potGrad = ctx.createLinearGradient(-15, -16, 15, 8);
      potGrad.addColorStop(0, '#E6A758');
      potGrad.addColorStop(1, '#B8732E');
      ctx.fillStyle = potGrad;
      ctx.beginPath();
      ctx.ellipse(0, -4, 16, 13.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#F7C646';
      ctx.beginPath();
      ctx.ellipse(0, -14, 12.5, 4.8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(-5, -9, 3.6, 0, Math.PI * 2);
      ctx.arc(4, -8, 4.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  drawAnimal(pt, state) {
    const { ctx, viewW } = this;
    ctx.save();
    const moving = state.isVocalizing && !state.completed;
    const hop = moving ? Math.abs(Math.sin(state.walkCycle * 9)) * 15 : 0;
    const breath = moving ? 0 : Math.sin(state.idleTime * 2.6) * 1.4;
    const legSwing = moving ? Math.sin(state.walkCycle * 9) * 7.5 : 0;
    const blink = (state.idleTime % 4.2) > 4.05;

    const baseScale = pt.scale * (viewW < 600 ? 0.88 : 1.08);
    ctx.translate(pt.x, pt.y);

    ctx.fillStyle = 'rgba(26, 36, 26, 0.28)';
    ctx.beginPath();
    ctx.ellipse(0, 6, (31 - hop * 0.45) * baseScale, (10.5 - hop * 0.15) * baseScale, 0, 0, Math.PI * 2);
    ctx.fill();

    if (moving) {
      ctx.strokeStyle = 'rgba(108, 198, 138, 0.65)';
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.ellipse(0, 6, (38 + Math.sin(state.idleTime * 10) * 3) * baseScale, 12.5 * baseScale, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.translate(0, -hop * baseScale);
    ctx.scale(state.facing * baseScale, baseScale);

    if (state.animal === 'rabbit') this.drawRabbit(legSwing, breath, blink, moving, state.idleTime);
    else if (state.animal === 'cat') this.drawCat(legSwing, breath, blink, state.idleTime);
    else this.drawBear(legSwing, breath, blink);

    ctx.restore();
  }

  drawEyesAndCheeks(x, y, blink) {
    const { ctx } = this;
    ctx.fillStyle = 'rgba(240, 136, 130, 0.40)';
    ctx.beginPath();
    ctx.ellipse(x - 4, y + 6, 6.2, 3.8, 0, 0, Math.PI * 2);
    ctx.fill();

    if (blink) {
      ctx.strokeStyle = '#3B2F2A';
      ctx.lineWidth = 2.1;
      ctx.beginPath();
      ctx.arc(x, y, 4, 0.15, Math.PI - 0.15);
      ctx.stroke();
    } else {
      ctx.fillStyle = '#2B221F';
      ctx.beginPath();
      ctx.arc(x, y, 4.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(x + 1.5, y - 1.5, 1.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(x - 1.1, y + 1.3, 0.8, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  drawRabbit(legSwing, breath, blink, moving, idleTime) {
    const { ctx } = this;
    ctx.fillStyle = '#FFFDF9';
    ctx.beginPath();
    ctx.arc(-26, -16 + breath * 0.5, 9, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#E6D9CB';
    ctx.beginPath();
    ctx.ellipse(-14 - legSwing * 0.7, -3, 10.5, 6.5, 0.1, 0, Math.PI * 2);
    ctx.fill();

    const bodyGrad = ctx.createRadialGradient(-4, -25, 5, -4, -18, 29);
    bodyGrad.addColorStop(0, '#FFFFFF');
    bodyGrad.addColorStop(0.75, '#F6EEE2');
    bodyGrad.addColorStop(1, '#DFD0BE');
    ctx.fillStyle = bodyGrad;
    ctx.beginPath();
    ctx.ellipse(-4, -18 + breath * 0.5, 24.5, 18.5, -0.1, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#F8F1E7';
    ctx.beginPath();
    ctx.ellipse(10 + legSwing * 0.8, -3, 8.8, 6, -0.1, 0, Math.PI * 2);
    ctx.fill();

    const earTilt = moving ? -0.26 : -0.08 + Math.sin(idleTime * 2) * 0.04;
    [-4, 5].forEach((offset, idx) => {
      ctx.save();
      ctx.translate(10 + offset, -44 + breath);
      ctx.rotate(earTilt + idx * 0.18);
      ctx.fillStyle = idx === 0 ? '#E8DDD0' : '#FBF6EE';
      ctx.beginPath();
      ctx.ellipse(0, -14, 7, 17.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#F4C2BE';
      ctx.beginPath();
      ctx.ellipse(0, -13, 3.4, 12, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });

    const headGrad = ctx.createRadialGradient(14, -39, 4, 14, -34, 21);
    headGrad.addColorStop(0, '#FFFFFF');
    headGrad.addColorStop(1, '#EAE0D1');
    ctx.fillStyle = headGrad;
    ctx.beginPath();
    ctx.ellipse(14, -35 + breath, 17.5, 16, 0.08, 0, Math.PI * 2);
    ctx.fill();

    this.drawEyesAndCheeks(20, -37 + breath, blink);
    ctx.fillStyle = '#E68B88';
    ctx.beginPath();
    ctx.ellipse(30, -33 + breath, 3.3, 2.4, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  drawCat(legSwing, breath, blink, idleTime) {
    const { ctx } = this;
    ctx.strokeStyle = '#DF8F4F';
    ctx.lineWidth = 7.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-22, -18 + breath * 0.5);
    ctx.quadraticCurveTo(-36, -34 + Math.sin(idleTime * 3) * 4, -26, -46);
    ctx.stroke();

    ctx.fillStyle = '#D98645';
    ctx.beginPath();
    ctx.roundRect(-18 - legSwing * 0.6, -12, 9, 15, 4);
    ctx.fill();
    ctx.fillStyle = '#F3B478';
    ctx.beginPath();
    ctx.roundRect(8 + legSwing * 0.6, -12, 9, 15, 4);
    ctx.fill();

    const bodyGrad = ctx.createRadialGradient(-2, -24, 4, -2, -18, 28);
    bodyGrad.addColorStop(0, '#F8C184');
    bodyGrad.addColorStop(0.75, '#E49452');
    bodyGrad.addColorStop(1, '#C87638');
    ctx.fillStyle = bodyGrad;
    ctx.beginPath();
    ctx.ellipse(-3, -18 + breath * 0.5, 24.5, 16.5, -0.05, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = 'rgba(155, 81, 31, 0.42)';
    ctx.lineWidth = 3;
    [-10, -3, 4].forEach((sx) => {
      ctx.beginPath();
      ctx.moveTo(sx, -32 + breath * 0.5);
      ctx.lineTo(sx - 2, -23 + breath * 0.5);
      ctx.stroke();
    });

    [[5, -48], [18, -49]].forEach(([ex, ey]) => {
      ctx.fillStyle = '#E59654';
      ctx.beginPath();
      ctx.moveTo(ex - 6, ey + 9);
      ctx.lineTo(ex, ey - 8);
      ctx.lineTo(ex + 7, ey + 7);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#F6C7BE';
      ctx.beginPath();
      ctx.moveTo(ex - 3, ey + 6);
      ctx.lineTo(ex, ey - 3);
      ctx.lineTo(ex + 4, ey + 5);
      ctx.closePath();
      ctx.fill();
    });

    const headGrad = ctx.createRadialGradient(14, -37, 3, 14, -34, 19);
    headGrad.addColorStop(0, '#FBD2A0');
    headGrad.addColorStop(1, '#E18E4B');
    ctx.fillStyle = headGrad;
    ctx.beginPath();
    ctx.ellipse(14, -34 + breath, 17.5, 15.5, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#FFF5E8';
    ctx.beginPath();
    ctx.ellipse(23, -29 + breath, 8, 5.5, 0, 0, Math.PI * 2);
    ctx.fill();

    this.drawEyesAndCheeks(19, -36 + breath, blink);
    ctx.fillStyle = '#D9726A';
    ctx.beginPath();
    ctx.arc(27, -31 + breath, 2.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = 'rgba(90, 56, 36, 0.55)';
    ctx.lineWidth = 1.2;
    [-2, 1.5].forEach((wy) => {
      ctx.beginPath();
      ctx.moveTo(26, -29 + wy + breath);
      ctx.lineTo(36, -30 + wy * 1.4 + breath);
      ctx.stroke();
    });
  }

  drawBear(legSwing, breath, blink) {
    const { ctx } = this;
    ctx.fillStyle = '#8F6243';
    ctx.beginPath();
    ctx.arc(-25, -16 + breath * 0.5, 6, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#82563A';
    ctx.beginPath();
    ctx.roundRect(-18 - legSwing * 0.6, -13, 12, 17, 6);
    ctx.fill();
    ctx.fillStyle = '#9D6C4A';
    ctx.beginPath();
    ctx.roundRect(7 + legSwing * 0.6, -13, 12, 17, 6);
    ctx.fill();

    const bodyGrad = ctx.createRadialGradient(-2, -25, 5, -2, -19, 30);
    bodyGrad.addColorStop(0, '#B8845D');
    bodyGrad.addColorStop(0.75, '#966542');
    bodyGrad.addColorStop(1, '#774C30');
    ctx.fillStyle = bodyGrad;
    ctx.beginPath();
    ctx.ellipse(-3, -20 + breath * 0.5, 26.5, 19.5, -0.05, 0, Math.PI * 2);
    ctx.fill();

    [[5, -48], [20, -49]].forEach(([ex, ey]) => {
      ctx.fillStyle = '#8D5E3E';
      ctx.beginPath();
      ctx.arc(ex, ey + breath, 7.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#D7B394';
      ctx.beginPath();
      ctx.arc(ex, ey + breath, 3.8, 0, Math.PI * 2);
      ctx.fill();
    });

    const headGrad = ctx.createRadialGradient(13, -39, 4, 13, -35, 21);
    headGrad.addColorStop(0, '#BF8C65');
    headGrad.addColorStop(1, '#8C5C3D');
    ctx.fillStyle = headGrad;
    ctx.beginPath();
    ctx.ellipse(14, -36 + breath, 18.5, 16.5, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#E8CEB2';
    ctx.beginPath();
    ctx.ellipse(24, -32 + breath, 8.5, 6.5, 0, 0, Math.PI * 2);
    ctx.fill();

    this.drawEyesAndCheeks(19, -38 + breath, blink);
    ctx.fillStyle = '#3E291D';
    ctx.beginPath();
    ctx.ellipse(29, -34 + breath, 3.6, 2.7, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  updateAndDrawParticles(dt) {
    const { ctx } = this;
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt * 1.1;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 170 * dt;

      ctx.save();
      ctx.globalAlpha = Math.max(0, p.life);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * p.life, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }
}
