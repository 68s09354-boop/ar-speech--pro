import { AudioEngine } from './audioEngine.js';
import { AREngine } from './arEngine.js';
import { SceneRenderer } from './renderer.js';
import { AuthService } from './authService.js';

const audio = new AudioEngine();
const ar = new AREngine(document.getElementById('camera-feed'));
const renderer = new SceneRenderer(document.getElementById('game-canvas'));
const auth = new AuthService();

let curriculum = null;
let currentUser = null;
let selectedAvatar = '🐰';
let selectedAvatarAnimal = 'rabbit';
let lastFrameTime = performance.now();

const state = {
  category: 'vowels',
  index: 0,
  animal: 'rabbit',
  progress: 0,
  foodEaten: false,
  completed: false,
  isVocalizing: false,
  volumeLevel: 0,
  threshold: 14,
  targetDuration: 6,
  continuousSec: 0,
  arEnabled: false,
  rearCamera: true,
  sfxEnabled: true,
  calmMode: false,
  autoSpeak: false,
  walkCycle: 0,
  idleTime: 0,
  facing: 1
};

// อ้างอิง DOM
const el = {
  meterFill: document.getElementById('meter-fill'),
  meterThreshold: document.getElementById('meter-threshold'),
  voiceStatus: document.getElementById('voice-status'),
  sustainTimer: document.getElementById('sustain-timer'),
  btnMic: document.getElementById('btn-mic-toggle'),
  btnAr: document.getElementById('btn-ar-toggle'),
  letterMain: document.getElementById('letter-main'),
  letterSub: document.getElementById('letter-sub'),
  stepFood: document.getElementById('step-food'),
  stepHome: document.getElementById('step-home'),
  celebBanner: document.getElementById('celebration-banner'),
  celebTitle: document.getElementById('celeb-title'),
  celebDesc: document.getElementById('celeb-desc'),
  toast: document.getElementById('toast-msg'),
  loginOverlay: document.getElementById('login-overlay'),
  gameUi: document.getElementById('game-ui'),
  settingsModal: document.getElementById('settings-modal'),
  teacherModal: document.getElementById('teacher-modal')
};

function showToast(msg) {
  el.toast.textContent = msg;
  el.toast.classList.add('show');
  clearTimeout(showToast._t);
  showToast._t = setTimeout(() => el.toast.classList.remove('show'), 2800);
}

function getCurrentItem() {
  return curriculum[state.category][state.index];
}

function updateLetterUI() {
  if (!curriculum) return;
  const list = curriculum[state.category];
  state.index = (state.index + list.length) % list.length;
  const item = list[state.index];
  el.letterMain.textContent = item.char;
  el.letterSub.textContent = item.hint;
  renderLetterGrid();
  if (state.autoSpeak) audio.speak(item.speak, item.lang);
}

function resetMission() {
  state.progress = 0;
  state.foodEaten = false;
  state.completed = false;
  state.continuousSec = 0;
  state.facing = 1;
  el.sustainTimer.textContent = '0.0 วิ';
  el.stepFood.classList.remove('done');
  el.stepHome.classList.remove('done');
  if (curriculum) {
    el.stepFood.textContent = ${curriculum.animals[state.animal].foodIcon} กินอาหาร;
  }
  el.celebBanner.classList.remove('show');
}

function renderLetterGrid() {
  const grid = document.getElementById('letter-grid');
  const list = curriculum[state.category];
  grid.innerHTML = '';
  list.forEach((item, idx) => {
    const btn = document.createElement('button');
    const isMastered = currentUser?.mastered?.[`${state.category}:${item.char}`];
    btn.className = 'letter-tile' + (idx === state.index ? ' selected' : '') + (isMastered ? ' mastered' : '');
    btn.textContent = item.char;
    btn.onclick = () => {
      state.index = idx;
      updateLetterUI();
      resetMission();
    };
    grid.appendChild(btn);
  });
}

function renderSavedProfiles() {
  const users = Object.values(auth.loadAllStudents()).sort((a, b) => (b.lastTs || 0) - (a.lastTs || 0));
  const box = document.getElementById('saved-profiles-box');
  const listEl = document.getElementById('saved-profiles-list');

  if (users.length === 0) {
    box.style.display = 'none';
    return;
  }

  box.style.display = 'block';
  listEl.innerHTML = '';
  users.forEach((u) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'saved-user-btn';
    btn.innerHTML = `
      <div style="display:flex; align-items:center; gap:10px;">
        <span style="font-size:24px;">${u.avatar || '🐰'}</span>
        <div>
          <div style="font-weight:700; font-size:14.5px;">${u.name}</div>
          <div style="font-size:12px; color:var(--text-soft);">${u.className || 'ผู้เรียนทั่วไป'}</div>
        </div>
      </div>
      <span class="star-badge">⭐ ${u.stars || 0}</span>
    `;
    btn.onclick = () => enterAsStudent(u);
    listEl.appendChild(btn);
  });
}

function enterAsStudent(profile) {
  currentUser = auth.loginStudent(profile);
  state.animal = currentUser.animal;

  document.querySelectorAll('#animal-choices .chip').forEach((b) => {
    b.classList.toggle('selected', b.dataset.animal === state.animal);
  });

  document.getElementById('hud-avatar').textContent = currentUser.avatar;
  document.getElementById('hud-name').textContent = currentUser.name;
  document.getElementById('hud-stars').textContent = ⭐ ${currentUser.stars};

  el.loginOverlay.classList.add('hidden');
  el.gameUi.classList.remove('hidden');

  updateLetterUI();
  resetMission();
  showToast(ยินดีต้อนรับ ${currentUser.name} กดปุ่มสีเขียวด้านล่างเพื่อเริ่มฝึกเสียงได้เลย);
}

function openTeacherReport() {
  const users = Object.values(auth.loadAllStudents());
  const body = document.getElementById('teacher-report-body');

  if (users.length === 0) {
    body.innerHTML = <p style="text-align:center; color:var(--text-soft); padding:20px 0;">ยังไม่มีประวัติการฝึกของนักเรียนในอุปกรณ์นี้</p>;
  } else {
    const rows = users.map((u) => {
      const letters = Object.keys(u.mastered || {}).map((k) => k.split(':')[1]).join(', ') || '-';
      return `
        <tr>
          <td><strong>${u.avatar || '🐰'} ${u.name}</strong><br><span style="font-size:11.5px; color:var(--text-soft);">${u.className || '-'}</span></td>
          <td>⭐ ${u.stars || 0}</td>
          <td>${(u.totalVocalSec || 0).toFixed(1)} วิ</td>
          <td style="max-width:140px; word-break:break-word;">${letters}</td>
        </tr>
      `;
    }).join('');

    body.innerHTML = `
      <div style="overflow-x:auto;">
        <table class="report-table">
          <thead>
            <tr><th>ชื่อนักเรียน</th><th>ดาวสะสม</th><th>เวลารวม</th><th>เสียงที่ฝึกสำเร็จ</th></tr>
          </thead>
          <tbody>${rows}</tbody>
        </table>
      </div>
    `;
  }
  el.teacherModal.classList.add('open');
}

function updateThresholdUI() {
  el.meterThreshold.style.left = ${Math.min(92, state.threshold * 1.6)}%;
  const lbl = document.getElementById('threshold-val-label');
  lbl.textContent = state.threshold <= 10 ? 'ไวมาก (เสียงเบา)' : state.threshold <= 22 ? 'ปานกลาง' : 'กันเสียงรบกวนสูง';
}

function stopMicAndResetUI() {
  audio.stop();
  state.isVocalizing = false;
  state.volumeLevel = 0;
  el.btnMic.classList.remove('listening');
  el.btnMic.innerHTML = '&#127908; เริ่มฝึกเปล่งเสียง';
  el.voiceStatus.textContent = 'พักไมโครโฟนอยู่';
  el.voiceStatus.classList.remove('active');
  el.meterFill.style.width = '0%';
}

function bindEvents() {
  window.addEventListener('resize', () => renderer.resize());

  // แท็บ Login
  document.getElementById('tab-student').onclick = () => {
    document.getElementById('tab-student').classList.add('active');
    document.getElementById('tab-teacher').classList.remove('active');
    document.getElementById('panel-student').style.display = 'block';
    document.getElementById('panel-teacher').style.display = 'none';
  };

  document.getElementById('tab-teacher').onclick = () => {
    document.getElementById('tab-teacher').classList.add('active');
    document.getElementById('tab-student').classList.remove('active');
    document.getElementById('panel-teacher').style.display = 'block';
    document.getElementById('panel-student').style.display = 'none';
  };

  document.querySelectorAll('.avatar-opt').forEach((btn) => {
    btn.onclick = () => {
      document.querySelectorAll('.avatar-opt').forEach((b) => b.classList.remove('selected'));
      btn.classList.add('selected');
      selectedAvatar = btn.dataset.avatar;
      selectedAvatarAnimal = btn.dataset.animal;
    };
  });

  document.getElementById('btn-student-login').onclick = () => {
    const name = document.getElementById('input-student-name').value.trim();
    const className = document.getElementById('input-student-class').value.trim();
    if (!name) {
      showToast('กรุณาพิมพ์ชื่อนักเรียนก่อนเริ่มเข้าเรียนครับ');
      return;
    }
    enterAsStudent({ name, className, avatar: selectedAvatar, animal: selectedAvatarAnimal });
  };

  document.getElementById('btn-teacher-login').onclick = () => {
    const pin = document.getElementById('input-teacher-pin').value.trim();
    if (pin !== auth.getTeacherPin()) {
      showToast('รหัสผ่านไม่ถูกต้อง (รหัสเริ่มต้นคือ 1234)');
      return;
    }
    document.getElementById('input-teacher-pin').value = '';
    openTeacherReport();
  };

  // ไมโครโฟนและกล้อง AR
  el.btnMic.onclick = async () => {
    if (audio.isListening) {
      stopMicAndResetUI();
    } else {
      try {
        await audio.start();
        el.btnMic.classList.add('listening');
        el.btnMic.innerHTML = '&#9208; พักไมโครโฟน';
        el.voiceStatus.textContent = 'พร้อมรับเสียงแล้ว';
      } catch (err) {
        showToast('กรุณาอนุญาตการใช้ไมโครโฟนเพื่อควบคุมสัตว์ด้วยเสียง');
      }
    }
  };

  el.btnAr.onclick = async () => {
    if (ar.active) {
      ar.stop();
      state.arEnabled = false;
      el.btnAr.innerHTML = '&#128247; โหมด AR';
      showToast('สลับเป็นฉากทุ่งหญ้านิทานแล้ว');
    } else {
      try {
        await ar.start(state.rearCamera);
        state.arEnabled = true;
        el.btnAr.innerHTML = '&#127795; โหมดนิทาน';
        showToast('เปิดกล้อง AR แล้ว วางฉากบนพื้นหรือโต๊ะได้เลย');
      } catch (err) {
        state.arEnabled = false;
        showToast('ไม่สามารถเปิดกล้องได้ ใช้ฉากนิทานแทน');
      }
    }
  };

  // ปุ่มควบคุมบทเรียน
  document.getElementById('btn-reset').onclick = resetMission;
  document.getElementById('btn-speak').onclick = () => audio.speak(getCurrentItem().speak, getCurrentItem().lang);
  document.getElementById('letter-box').onclick = () => audio.speak(getCurrentItem().speak, getCurrentItem().lang);
  document.getElementById('btn-prev').onclick = () => { state.index--; updateLetterUI(); resetMission(); };
  document.getElementById('btn-next').onclick = () => { state.index++; updateLetterUI(); resetMission(); };
  document.getElementById('btn-replay-same').onclick = resetMission;
  document.getElementById('btn-next-mission').onclick = () => { state.index++; updateLetterUI(); resetMission(); };

  // สลับบัญชี & หน้าต่างตั้งค่า
  const goToLogin = () => {
    stopMicAndResetUI();
    renderSavedProfiles();
    el.gameUi.classList.add('hidden');
    el.loginOverlay.classList.remove('hidden');
  };

  document.getElementById('btn-switch-user').onclick = goToLogin;
  document.getElementById('btn-logout-from-settings').onclick = () => { el.settingsModal.classList.remove('open'); goToLogin(); };
  document.getElementById('btn-settings').onclick = () => el.settingsModal.classList.add('open');
  document.getElementById('btn-close-settings').onclick = () => el.settingsModal.classList.remove('open');
  document.getElementById('btn-open-report-from-settings').onclick = () => { el.settingsModal.classList.remove('open'); openTeacherReport(); };
  document.getElementById('btn-close-teacher').onclick = () => el.teacherModal.classList.remove('open');

  document.getElementById('btn-export-csv').onclick = () => {
    if (!auth.exportCSV()) showToast('ยังไม่มีข้อมูลสำหรับดาวน์โหลด');
  };

  document.getElementById('btn-change-pin').onclick = () => {
    const newPin = prompt('ตั้งรหัสผ่านใหม่สำหรับครู (ตัวเลข 4 หลัก):', auth.getTeacherPin());
    if (newPin && newPin.trim().length >= 4) {
      auth.setTeacherPin(newPin.trim());
      showToast('บันทึกรหัสผ่านใหม่เรียบร้อยแล้ว');
    }
  };

  document.querySelectorAll('#animal-choices .chip').forEach((btn) => {
    btn.onclick = () => {
      document.querySelectorAll('#animal-choices .chip').forEach((b) => b.classList.remove('selected'));
      btn.classList.add('selected');
      state.animal = btn.dataset.animal;
      el.stepFood.textContent = ${curriculum.animals[state.animal].foodIcon} กินอาหาร;
    };
  });

  document.querySelectorAll('#category-choices .chip').forEach((btn) => {
    btn.onclick = () => {
      document.querySelectorAll('#category-choices .chip').forEach((b) => b.classList.remove('selected'));
      btn.classList.add('selected');
      state.category = btn.dataset.cat;
      state.index = 0;
      updateLetterUI();
      resetMission();
    };
  });

  document.getElementById('range-threshold').oninput = (e) => { state.threshold = Number(e.target.value); updateThresholdUI(); };
  document.getElementById('range-duration').oninput = (e) => {
    state.targetDuration = Number(e.target.value);
    document.getElementById('duration-val-label').textContent = ${state.targetDuration} วินาที;
  };

  document.getElementById('chk-sfx').onchange = (e) => (state.sfxEnabled = e.target.checked);
  document.getElementById('chk-calm').onchange = (e) => (state.calmMode = e.target.checked);
  document.getElementById('chk-auto-speak').onchange = (e) => (state.autoSpeak = e.target.checked);
  document.getElementById('chk-rear-cam').onchange = async (e) => {
    state.rearCamera = e.target.checked;
    if (ar.active) {
      try { await ar.start(state.rearCamera); } catch (_) {}
    }
  };

  const cloudInput = document.getElementById('input-cloud-url');
  cloudInput.value = auth.getCloudUrl();
  cloudInput.onchange = (e) => {
    auth.setCloudUrl(e.target.value);
    showToast('บันทึกลิงก์เชื่อมต่อ Google Sheets แล้ว');
  };
}

function gameLoop(now) {
  const dt = Math.min(0.05, (now - lastFrameTime) / 1000);
  lastFrameTime = now;
  state.idleTime += dt;

  state.volumeLevel = audio.getVolumeLevel();
  state.isVocalizing = audio.isListening && state.volumeLevel >= state.threshold;
  el.meterFill.style.width = ${Math.min(100, state.volumeLevel * 1.6)}%;

  if (curriculum && currentUser && audio.isListening && !state.completed) {
    if (state.isVocalizing) {
      el.voiceStatus.textContent = 'กำลังเดินไปข้างหน้า!';
      el.voiceStatus.classList.add('active');
      state.continuousSec += dt;
      el.sustainTimer.textContent = ${state.continuousSec.toFixed(1)} วิ;

      const prevPt = renderer.getPathPoint(state.progress);
      state.progress = Math.min(1, state.progress + dt / state.targetDuration);
      const nextPt = renderer.getPathPoint(state.progress);

      if (Math.abs(nextPt.x - prevPt.x) > 0.05) {
        state.facing = nextPt.x >= prevPt.x ? 1 : -1;
      }
      state.walkCycle += dt;

      if (!state.calmMode && Math.random() < 0.25) {
        renderer.spawnParticles(nextPt.x, nextPt.y - 6, 1, 'confetti', state.calmMode);
      }

      if (!state.foodEaten && state.progress >= 0.52) {
        state.foodEaten = true;
        el.stepFood.classList.add('done');
        audio.playChime('food', state.sfxEnabled);
        const foodPt = renderer.getPathPoint(0.52);
        renderer.spawnParticles(foodPt.x, foodPt.y - 20, 14, 'heart', state.calmMode);
        const a = curriculum.animals[state.animal];
        showToast(เย้! ${a.name}กิน${a.foodName}แล้ว พากลับบ้านต่อเลย);
      }

      if (state.progress >= 1) {
        state.completed = true;
        el.stepHome.classList.add('done');
        audio.playChime('win', state.sfxEnabled);
        const homePt = renderer.getPathPoint(1);
        renderer.spawnParticles(homePt.x, homePt.y - 40, 26, 'confetti', state.calmMode);

        const item = getCurrentItem();
        const a = curriculum.animals[state.animal];
        auth.recordCompletion(currentUser, state.category, item.char, state.continuousSec).then((updated) => {
          document.getElementById('hud-stars').textContent = ⭐ ${updated.stars};
          renderLetterGrid();
        });

        el.celebTitle.textContent = เก่งมาก! เสียง "${item.char}";
        el.celebDesc.textContent = พา${a.name}กิน${a.foodName}และกลับบ้านได้สำเร็จแล้ว (+1 ⭐);
        el.celebBanner.classList.add('show');
      }
    } else {
      // หยุดเปล่งเสียง -> หยุดนิ่งในตำแหน่งเดิมทันที
      el.voiceStatus.textContent = 'หยุดอยู่กับที่ (เปล่งเสียงต่อ)';
      el.voiceStatus.classList.remove('active');
    }
  }

  renderer.render(state, dt);
  requestAnimationFrame(gameLoop);
}

async function init() {
  bindEvents();
  renderSavedProfiles();
  updateThresholdUI();

  try {
    const res = await fetch('./data/curriculum.json');
    if (!res.ok) throw new Error('โหลดไฟล์หลักสูตรไม่สำเร็จ');
    curriculum = await res.json();
    updateLetterUI();
    resetMission();
  } catch (err) {
    showToast('กรุณาเปิดผ่านลิงก์ GitHub Pages (HTTPS) เพื่อโหลดโมดูลและข้อมูลหลักสูตร');
  }

  requestAnimationFrame(gameLoop);
}

init();
