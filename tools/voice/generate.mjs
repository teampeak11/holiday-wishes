// Renders the greeting with Kokoro (Apache-2.0), one line at a time, joined with pauses.
// Usage: node generate.mjs <out-dir> <voice[,voice…]> [speed=0.9]
// Writes <voice>.wav plus <voice>.json with each line's start (ms) and word starts (ms).
import { KokoroTTS } from "kokoro-js";
import fs from "node:fs";

const OUT = process.argv[2];
const VOICES = process.argv[3].split(",");
const SPEED = +(process.argv[4] || 0.9);

// text spoken, pause after it (ms), words shown on screen for this line
const LINES = [
  { say: "Hope forward.", pause: 380 },
  { say: "Live forward.", pause: 650 },
  { say: "Merry Christmas, and a happy New Year!", pause: 750 },
  { say: "The Peak Eleven team.", pause: 900 },
  { say: "Would you like to learn more about Peak Eleven? Visit our website.", pause: 0 },
];
const LEAD_IN = 250;   // ms of silence before the first word

const tts = await KokoroTTS.from_pretrained("onnx-community/Kokoro-82M-v1.0-ONNX", { dtype: "fp32", device: "cpu" });

function trim(x, sr) {
  const th = 0.008, pad = Math.round(sr * 0.03);
  let a = 0, b = x.length - 1;
  while (a < x.length && Math.abs(x[a]) < th) a++;
  while (b > a && Math.abs(x[b]) < th) b--;
  return x.subarray(Math.max(0, a - pad), Math.min(x.length, b + pad));
}
function wav(samples, sr) {
  const buf = Buffer.alloc(44 + samples.length * 2);
  buf.write("RIFF", 0); buf.writeUInt32LE(36 + samples.length * 2, 4); buf.write("WAVE", 8);
  buf.write("fmt ", 12); buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(1, 22);
  buf.writeUInt32LE(sr, 24); buf.writeUInt32LE(sr * 2, 28); buf.writeUInt16LE(2, 32); buf.writeUInt16LE(16, 34);
  buf.write("data", 36); buf.writeUInt32LE(samples.length * 2, 40);
  for (let i = 0; i < samples.length; i++) buf.writeInt16LE(Math.max(-32768, Math.min(32767, Math.round(samples[i] * 32767))), 44 + i * 2);
  return buf;
}

for (const voice of VOICES) {
  let sr = 24000, parts = [], t = LEAD_IN, timing = [];
  parts.push(new Float32Array(Math.round(sr * LEAD_IN / 1000)));
  for (const L of LINES) {
    const a = await tts.generate(L.say, { voice, speed: SPEED });
    sr = a.sampling_rate;
    const seg = trim(a.audio, sr), dur = seg.length / sr * 1000;
    // word starts: proportional to letters before each word, inside the voiced span
    const words = L.say.split(" "), letters = w => w.replace(/[^\p{L}\p{N}]/gu, "").length || 1;
    const total = words.reduce((s, w) => s + letters(w), 0) + words.length * 1.5;
    let acc = 0; const ws = words.map(w => { const s = Math.round(t + 30 + (dur - 60) * acc / total); acc += letters(w) + 1.5; return s; });
    timing.push({ say: L.say, at: Math.round(t), dur: Math.round(dur), words: ws });
    parts.push(seg, new Float32Array(Math.round(sr * L.pause / 1000)));
    t += dur + L.pause;
  }
  parts.push(new Float32Array(Math.round(sr * 0.4)));
  const len = parts.reduce((s, p) => s + p.length, 0), all = new Float32Array(len);
  let o = 0; for (const p of parts) { all.set(p, o); o += p.length; }
  let peak = 0; for (const v of all) peak = Math.max(peak, Math.abs(v));
  const g = 0.89 / (peak || 1); for (let i = 0; i < all.length; i++) all[i] *= g;   // peak at -1 dBFS
  fs.writeFileSync(`${OUT}/${voice}.wav`, wav(all, sr));
  fs.writeFileSync(`${OUT}/${voice}.json`, JSON.stringify(timing, null, 1));
  console.log(voice, (len / sr).toFixed(2) + "s", timing.map(l => l.at).join(","));
}
