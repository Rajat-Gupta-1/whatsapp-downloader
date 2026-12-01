// Reuse the operator's saved session when the office network becomes available.
// Explicit account unlink suspends retries until the operator connects again.
export class AutomaticConnection {
  constructor({ source, intervalMilliseconds = 30000, onError = () => {} }) {
    Object.assign(this, { source, intervalMilliseconds, onError });
    this.enabled = false;
    this.stopping = false;
    this.timer = null;
    this.running = null;
  }

  start(enabled = false) {
    this.enabled = enabled;
    if (!this.timer && !this.stopping) {
      this.timer = setInterval(() => void this.check(), this.intervalMilliseconds);
      this.timer.unref();
    }
    return this.check();
  }

  resume() { this.enabled = true; return this.check(true); }
  suspend() { this.enabled = false; }

  check(explicitConnect = false) {
    if (this.running) return this.running;
    if (this.stopping || !this.enabled ||
        !["disconnected", "error", ...(explicitConnect ? ["linkRequired"] : [])].includes(this.source.status.state)) return Promise.resolve();
    this.running = Promise.resolve().then(() => this.source.connect())
      .catch(() => this.onError("Automatic connection could not finish. It will retry while enabled."))
      .finally(() => { this.running = null; });
    return this.running;
  }

  async stop() {
    this.stopping = true;
    clearInterval(this.timer);
    await this.running;
  }
}
