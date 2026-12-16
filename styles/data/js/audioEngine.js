export class AudioEngine {
  constructor() {
    this.audioCtx = null;
    this.analyser = null;
    this.micStream = null;
    this.timeDomainData = null;
    this.isListening = false;
  }

  async start() {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      throw new Error('เบราว์เซอร์ไม่รองรับการใช้งานไมโครโฟน');
    }

    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!this.audioCtx) this.audioCtx = new Ctx();
    if (this.audioCtx.state === 'suspended') await this.audioCtx.resume();

    this.micStream = await navigator.mediaDevices.getUserMedia({
      audio: {
        echoCancellation: true,
        noiseSuppression: true,
        autoGainControl: false
      },
      video: false
    });

    const source = this.audioCtx.createMediaStreamSource(this.micStream);
    // กรองสัญญาณรบกวนความถี่ต่ำ (เช่น เสียงพัดลม/เครื่องปรับอากาศ)
    const highpass = this.audioCtx.createBiquadFilter();
    highpass.type = 'highpass';
    highpass.frequency.value = 120;

    this.analyser = this.audioCtx.createAnalyser();
    this.analyser.fftSize = 1024;
    this.analyser.smoothingTimeConstant = 0.25;
    this.timeDomainData = new Uint8Array(this.analyser.fftSize);

    source.connect(highpass);
    highpass.connect(this.analyser);
    this.isListening = true;
  }

  stop() {
    if (this.micStream) {
      this.micStream.getTracks().forEach((track) => track.stop());
      this.micStream = null;
    }
    this.analyser = null;
    this.isListening = false;
  }

  getVolumeLevel() {
    if (!this.isListening || !this.analyser || !this.timeDomainData) return 0;
    this.analyser.getByteTimeDomainData(this.timeDomainData);
    let sumSquares = 0;
    for (let i = 0; i < this.timeDomainData.length; i++) {
      const norm = (this.timeDomainData[i] - 128) / 128;
      sumSquares += norm * norm;
    }
    const rms = Math.sqrt(sumSquares / this.timeDomainData.length);
    return Math.min(100, rms * 340);
  }

  playChime(type, enabled = true) {
    if (!enabled) return;
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!this.audioCtx) this.audioCtx = new Ctx();
      if (this.audioCtx.state === 'suspended') this.audioCtx.resume();

      const now = this.audioCtx.currentTime;
      const notes = type === 'win' ? [523.25, 659.25, 783.99, 1046.5] : [587.33, 783.99];

      notes.forEach((freq, i) => {
        const osc = this.audioCtx.createOscillator();
        const gain = this.audioCtx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now + i * 0.11);
        gain.gain.setValueAtTime(0.001, now + i * 0.11);
        gain.gain.exponentialRampToValueAtTime(0.14, now + i * 0.11 + 0.03);
        gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.11 + 0.42);
        osc.connect(gain);
        gain.connect(this.audioCtx.destination);
        osc.start(now + i * 0.11);
        osc.stop(now + i * 0.11 + 0.45);
      });
    } catch (_) {}
  }

  speak(text, lang = 'th-TH') {
    if (!('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = lang;
    utter.rate = 0.82;
    window.speechSynthesis.speak(utter);
  }
}
