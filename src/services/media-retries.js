export class MediaRetries {
  constructor({ store, source, downloader, configuration = {}, now = Date.now, intervalMilliseconds = 30000, onError = () => {} }) {
    Object.assign(this, { store, source, downloader, configuration, now, intervalMilliseconds, onError });
    this.timer = null;
    this.stopping = false;
  }

  start() {
    if (this.timer || this.stopping) return;
    this.timer = setInterval(() => this.check(), this.intervalMilliseconds);
    this.timer.unref();
    this.check();
  }

  check() {
    if (this.stopping || !this.source.isReady() || this.downloader.running) return;
    const maximumCycles = this.configuration.maximumAutomaticRetryCycles ?? 8;
    if (!maximumCycles) return;
    try {
      // A finite batch prevents failed media from flooding the live queue.
      if (this.store.queueDueMediaRetries(this.now(), 25, maximumCycles)) void this.downloader.kick();
    } catch { this.onError("Scheduled media retries could not be queued. Existing records were retained."); }
  }

  stop() { this.stopping = true; clearInterval(this.timer); }
}
