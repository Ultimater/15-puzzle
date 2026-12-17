type Cue = "slide" | "line" | "shuffle" | "win";
// Web Audio lives outside React and is created only after an interaction.
export function createPuzzleAudio(isEnabled: () => boolean) {
  return {
    context: null as AudioContext | null,
    output: null as GainNode | null,
    pending: null as Cue | null,
    last: -Infinity,
    notes: {
      slide: [[285, 0, 0.075, 0.08, 155]],
      line: [
        [440, 0, 0.14, 0.07],
        [659.25, 0.07, 0.19, 0.058],
      ],
      shuffle: [
        [261.63, 0, 0.065, 0.06, 220],
        [392, 0.047, 0.1, 0.05],
      ],
      win: [
        [523.25, 0, 0.19, 0.083],
        [659.25, 0.09, 0.21, 0.077],
        [783.99, 0.18, 0.24, 0.072],
        [1046.5, 0.28, 0.37, 0.065],
      ],
    },
    open() {
      if (!isEnabled()) return;
      if (!this.context) {
        const Audio = window.AudioContext;
        if (!Audio) return;
        try {
          const context = new Audio();
          const output = context.createGain();
          output.gain.value = 0.5;
          output.connect(context.destination);
          this.context = context;
          this.output = output;
        } catch {
          return;
        }
      }
      if (this.context.state !== "running") {
        try {
          this.context
            .resume()
            .then(() => {
              const cue = this.pending;
              this.pending = null;
              if (cue) this.play(cue);
            })
            .catch(() => {
              this.pending = null;
            });
        } catch {
          this.pending = null;
        }
      }
    },
    mute() {
      if (!isEnabled()) this.pending = null;
      if (this.output) this.output.gain.value = isEnabled() ? 0.5 : 0;
    },
    play(cue: Cue, gesture = false) {
      if (!isEnabled()) return;
      if (gesture) this.open();
      const context = this.context;
      if (!context || !this.output) return;
      if (context.state !== "running") {
        if (gesture) this.pending = cue;
        return;
      }
      const now = context.currentTime;
      if (cue === "slide" && now - this.last < 0.065) return;
      this.last = now;
      for (const [pitch, delay, length, volume, endPitch] of this.notes[cue]) {
        const start = now + delay;
        const osc = context.createOscillator(),
          gain = context.createGain();
        osc.type = endPitch ? "sine" : "triangle";
        osc.frequency.setValueAtTime(pitch, start);
        if (endPitch) osc.frequency.exponentialRampToValueAtTime(endPitch, start + length);
        gain.gain.setValueAtTime(0.0001, start);
        gain.gain.exponentialRampToValueAtTime(volume, start + 0.012);
        gain.gain.exponentialRampToValueAtTime(0.0001, start + length);
        osc.connect(gain);
        gain.connect(this.output);
        osc.onended = () => {
          osc.disconnect();
          gain.disconnect();
        };
        osc.start(start);
        osc.stop(start + length);
      }
    },
    moved(solved: boolean, completedLine: number, fast = false, gesture = false) {
      if (solved) this.play("win", gesture);
      else if (!fast) this.play(completedLine ? "line" : "slide", gesture);
    },
  };
}
