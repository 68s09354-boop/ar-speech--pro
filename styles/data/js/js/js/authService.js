const STORAGE_KEY = 'ar_speech_students_v2';
const PIN_KEY = 'ar_speech_teacher_pin_v2';
const CLOUD_URL_KEY = 'ar_speech_cloud_url_v2';

export class AuthService {
  loadAllStudents() {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEY)) || {};
    } catch (_) {
      return {};
    }
  }

  saveAllStudents(db) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
    } catch (_) {}
  }

  getTeacherPin() {
    return localStorage.getItem(PIN_KEY) || '1234';
  }

  setTeacherPin(pin) {
    localStorage.setItem(PIN_KEY, pin);
  }

  getCloudUrl() {
    return localStorage.getItem(CLOUD_URL_KEY) || '';
  }

  setCloudUrl(url) {
    localStorage.setItem(CLOUD_URL_KEY, url.trim());
  }

  loginStudent(profile) {
    const db = this.loadAllStudents();
    const id = profile.id || ${profile.name.trim()}_${(profile.className || '').trim()};
    const existing = db[id];

    const user = {
      id,
      name: profile.name.trim(),
      className: (profile.className || '').trim(),
      avatar: profile.avatar || '🐰',
      animal: profile.animal || 'rabbit',
      stars: existing ? (existing.stars || 0) : 0,
      mastered: existing ? (existing.mastered || {}) : {},
      totalVocalSec: existing ? (existing.totalVocalSec || 0) : 0,
      lastActive: new Date().toLocaleDateString('th-TH'),
      lastTs: Date.now()
    };

    db[id] = user;
    this.saveAllStudents(db);
    return user;
  }

  async recordCompletion(user, category, char, durationSec) {
    const db = this.loadAllStudents();
    const key = ${category}:${char};

    if (!user.mastered[key]) {
      user.mastered[key] = true;
      user.stars = Object.keys(user.mastered).length;
    }

    user.totalVocalSec = Number(((user.totalVocalSec || 0) + durationSec).toFixed(1));
    user.lastActive = new Date().toLocaleDateString('th-TH');
    user.lastTs = Date.now();

    db[user.id] = user;
    this.saveAllStudents(db);

    // ส่งข้อมูลขึ้น Google Sheets หากครูตั้งค่า Cloud URL ไว้
    const cloudUrl = this.getCloudUrl();
    if (cloudUrl) {
      try {
        await fetch(cloudUrl, {
          method: 'POST',
          mode: 'no-cors',
          headers: { 'Content-Type': 'text/plain;charset=utf-8' },
          body: JSON.stringify({
            studentName: user.name,
            className: user.className || '-',
            category,
            letter: char,
            durationSec: Number(durationSec.toFixed(1)),
            totalStars: user.stars
          })
        });
      } catch (_) {}
    }

    return user;
  }

  exportCSV() {
    const users = Object.values(this.loadAllStudents());
    if (users.length === 0) return false;

    const header = ['ชื่อนักเรียน', 'ชั้นเรียน', 'จำนวนดาวสะสม', 'เวลาเปล่งเสียงรวม(วินาที)', 'วันที่ฝึกครั้งล่าสุด', 'รายการเสียงที่ผ่าน'];
    const lines = users.map((u) => {
      const letters = Object.keys(u.mastered || {}).map((k) => k.split(':')[1]).join(' ');
      return [u.name, u.className || '-', u.stars || 0, (u.totalVocalSec || 0).toFixed(1), u.lastActive || '-', letters]
        .map((v) => "${String(v).replace(/"/g, '""')}")
        .join(',');
    });

    const csvContent = '\uFEFF' + [header.join(','), ...lines].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = รายงานฝึกเปล่งเสียง_${new Date().toISOString().slice(0, 10)}.csv;
    a.click();
    URL.revokeObjectURL(url);
    return true;
  }
}
