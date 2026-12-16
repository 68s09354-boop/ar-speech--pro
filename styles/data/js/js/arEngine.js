export class AREngine {
  constructor(videoElement) {
    this.videoEl = videoElement;
    this.stream = null;
    this.active = false;
  }

  async start(useRearCamera = true) {
    this.stop();
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      throw new Error('อุปกรณ์นี้ไม่รองรับการเปิดกล้อง');
    }

    this.stream = await navigator.mediaDevices.getUserMedia({
      video: {
        facingMode: useRearCamera ? { ideal: 'environment' } : 'user',
        width: { ideal: 1280 },
        height: { ideal: 720 }
      },
      audio: false
    });

    this.videoEl.srcObject = this.stream;
    await this.videoEl.play();
    this.videoEl.classList.add('active');
    this.active = true;
  }

  stop() {
    if (this.stream) {
      this.stream.getTracks().forEach((track) => track.stop());
      this.stream = null;
    }
    this.videoEl.srcObject = null;
    this.videoEl.classList.remove('active');
    this.active = false;
  }
}
