export class BeatDetector {
  private history: number[] = [];
  private historySize = 45; // ~0.75 seconds at 60fps
  private beatDecay = 0.93;
  private currentIntensity = 0;
  private lastBeatTime = 0;
  private minInterval = 180; // Minimum ms between beats (approx 330 BPM max)
  private kickHistory: number[] = [];
  private kickDecay = 0.90;
  private currentKickIntensity = 0;
  private lastKickTime = 0;

  constructor() {
    this.reset();
  }

  public reset() {
    this.history = [];
    this.kickHistory = [];
    this.currentIntensity = 0;
    this.currentKickIntensity = 0;
    this.lastBeatTime = 0;
    this.lastKickTime = 0;
  }

  /**
   * Processes current frame's sub/bass energies and calculates beat transient
   */
  public update(
    subBass: number,
    bass: number,
    beatSensitivity = 1.4,
    decayRate = 0.93,
    thresholdMultiplier = 1.25
  ): { isBeat: boolean; kickDetected: boolean; beatIntensity: number; kickIntensity: number; energy: number } {
    const now = performance.now();
    this.beatDecay = Math.max(0.80, Math.min(0.99, decayRate));

    // Combined low-end instant energy
    const instantEnergy = subBass * 0.65 + bass * 0.35;
    const kickEnergy = subBass * 0.85 + bass * 0.15;

    // Maintain rolling history for adaptive threshold
    this.history.push(instantEnergy);
    if (this.history.length > this.historySize) {
      this.history.shift();
    }

    this.kickHistory.push(kickEnergy);
    if (this.kickHistory.length > 25) {
      this.kickHistory.shift();
    }

    // Compute rolling average and variance
    let avgEnergy = 0;
    for (let i = 0; i < this.history.length; i++) {
      avgEnergy += this.history[i];
    }
    avgEnergy = avgEnergy / (this.history.length || 1);

    let kickAvg = 0;
    for (let i = 0; i < this.kickHistory.length; i++) {
      kickAvg += this.kickHistory[i];
    }
    kickAvg = kickAvg / (this.kickHistory.length || 1);

    // Compute variance
    let variance = 0;
    for (let i = 0; i < this.history.length; i++) {
      variance += Math.pow(this.history[i] - avgEnergy, 2);
    }
    variance = variance / (this.history.length || 1);

    // Dynamic adaptive threshold calculation
    // Lower threshold when variance is high, require greater spike when volume is loud
    const threshold = avgEnergy * (thresholdMultiplier / Math.max(0.5, beatSensitivity)) + Math.sqrt(variance) * 0.3;
    const kickThreshold = kickAvg * (thresholdMultiplier * 1.05 / Math.max(0.5, beatSensitivity));

    let isBeat = false;
    let kickDetected = false;

    // Check if current energy exceeds adaptive threshold and satisfies debounce
    if (instantEnergy > 0.08 && instantEnergy > threshold && (now - this.lastBeatTime) > this.minInterval) {
      isBeat = true;
      this.lastBeatTime = now;
      const punch = Math.min(1.0, (instantEnergy - avgEnergy) * beatSensitivity * 2.5 + 0.3);
      this.currentIntensity = Math.max(this.currentIntensity, punch);
    } else {
      this.currentIntensity *= this.beatDecay;
    }

    // Kick detection
    if (kickEnergy > 0.12 && kickEnergy > kickThreshold && (now - this.lastKickTime) > 200) {
      kickDetected = true;
      this.lastKickTime = now;
      this.currentKickIntensity = 1.0;
    } else {
      this.currentKickIntensity *= this.kickDecay;
    }

    if (this.currentIntensity < 0.001) this.currentIntensity = 0;
    if (this.currentKickIntensity < 0.001) this.currentKickIntensity = 0;

    return {
      isBeat,
      kickDetected,
      beatIntensity: this.currentIntensity,
      kickIntensity: this.currentKickIntensity,
      energy: avgEnergy,
    };
  }

  /**
   * Manual beat trigger (e.g. Spacebar tap during live performance)
   */
  public triggerManualBeat() {
    this.currentIntensity = 1.0;
    this.currentKickIntensity = 1.0;
    this.lastBeatTime = performance.now();
  }
}
