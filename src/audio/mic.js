/* Greenroom · © 2026 Silverlight DevTech. All rights reserved. */
// @ts-check
// Reads raw microphone samples through Web Audio. Nothing is recorded or
// sent anywhere: the analyser only exposes the most recent samples.

export class MicInput {
  constructor() {
    /** @type {AudioContext | null} */
    this.ctx = null;
    /** @type {AnalyserNode | null} */
    this.analyser = null;
    /** @type {MediaStreamAudioSourceNode | null} */
    this.source = null;
    this.buffer = new Float32Array(2048);
  }

  /** @param {MediaStream} stream */
  async start(stream) {
    this.stop();
    this.ctx = new AudioContext();
    if (this.ctx.state === "suspended") await this.ctx.resume().catch(() => {});
    this.source = this.ctx.createMediaStreamSource(stream);
    this.analyser = this.ctx.createAnalyser();
    this.analyser.fftSize = this.buffer.length;
    // Not connected to the speakers: listening only, so there's no echo.
    this.source.connect(this.analyser);
  }

  /** The latest samples, or null when no mic is running. */
  read() {
    if (!this.analyser) return null;
    this.analyser.getFloatTimeDomainData(this.buffer);
    return this.buffer;
  }

  stop() {
    this.source?.disconnect();
    this.ctx?.close().catch(() => {});
    this.ctx = null;
    this.analyser = null;
    this.source = null;
  }
}
