// Renders the greeting with ElevenLabs, one line at a time (with the neighbouring lines as context
// so the delivery flows), joined with pauses. Word timings come from ElevenLabs' own alignment.
//
// Usage: node elevenlabs.mjs <out-dir> <voiceId[:name],…> [speed=0.95]
// Key:   ELEVENLABS_API_KEY in the environment or in the repo's .env file (never committed).
// Output per voice: <name>.wav, <name>.m4a (macOS afconvert) and <name>.json with line/word timings.
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const OUT = process.argv[2];
const VOICES = (process.argv[3] || "").split(",").filter(Boolean).map(v => { const [id, name] = v.split(":"); return { id, name: name || id }; });
const SPEED = +(process.argv[4] || 0.95);
if (!OUT || !VOICES.length) { console.error("Usage: node elevenlabs.mjs <out-dir> <voiceId[:name],…> [speed]"); process.exit(1); }

function apiKey() {
  if (process.env.ELEVENLABS_API_KEY) return process.env.ELEVENLABS_API_KEY.trim();
  const env = path.join(here, "../../.env");
  if (fs.existsSync(env)) {
    const m = fs.readFileSync(env, "utf8").match(/^\s*ELEVENLABS_API_KEY\s*=\s*["']?([^"'\s]+)/m);
    if (m) return m[1];
  }
  console.error("No ELEVENLABS_API_KEY in the environment or in .env"); process.exit(1);
}
const KEY = apiKey();

// Same text and pauses as generate.mjs (Kokoro)
const LINES = [
  { say: "Hope forward.", pause: 380 },
  { say: "Live forward.", pause: 650 },
  { say: "Merry Christmas, and a happy New Year!", pause: 750 },
  { say: "The Peak Eleven team.", pause: 900 },
  { say: "Would you like to learn more about Peak Eleven? Visit our website.", pause: 0 },
];
const LEAD_IN = 250, SR = 24000, MODEL = "eleven_multilingual_v2";

async function speak(voiceId, k) {
  const res = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${voiceId}/with-timestamps?output_format=pcm_24000`, {
    method: "POST",
    headers: { "xi-api-key": KEY, "Content-Type": "application/json" },
    body: JSON.stringify({
      text: LINES[k].say,
      model_id: MODEL,
      previous_text: LINES.slice(0, k).map(l => l.say).join(" ") || undefined,
      next_text: LINES.slice(k + 1).map(l => l.say).join(" ") || undefined,
      voice_settings: { stability: 0.5, similarity_boost: 0.75, style: 0.25, use_speaker_boost: true, speed: SPEED }
    })
  });
  if (!res.ok) throw new Error(`ElevenLabs ${res.status}: ${(await res.text()).slice(0, 300)}`);
  const j = await res.json();
  const pcm = Buffer.from(j.audio_base64, "base64");
  const x = new Float32Array(pcm.length >> 1);
  for (let i = 0; i < x.length; i++) x[i] = pcm.readInt16LE(i * 2) / 32768;
  return { x, al: j.alignment };
}

function trimStart(x) {
  const th = 0.008, pad = Math.round(SR * 0.03);
  let a = 0, b = x.length - 1;
  while (a < x.length && Math.abs(x[a]) < th) a++;
  while (b > a && Math.abs(x[b]) < th) b--;
  const s = Math.max(0, a - pad);
  return { seg: x.subarray(s, Math.min(x.length, b + pad)), cut: s / SR * 1000 };
}
function wav(samples) {
  const buf = Buffer.alloc(44 + samples.length * 2);
  buf.write("RIFF", 0); buf.writeUInt32LE(36 + samples.length * 2, 4); buf.write("WAVE", 8);
  buf.write("fmt ", 12); buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(1, 22);
  buf.writeUInt32LE(SR, 24); buf.writeUInt32LE(SR * 2, 28); buf.writeUInt16LE(2, 32); buf.writeUInt16LE(16, 34);
  buf.write("data", 36); buf.writeUInt32LE(samples.length * 2, 40);
  for (let i = 0; i < samples.length; i++) buf.writeInt16LE(Math.max(-32768, Math.min(32767, Math.round(samples[i] * 32767))), 44 + i * 2);
  return buf;
}

fs.mkdirSync(OUT, { recursive: true });
for (const v of VOICES) {
  const parts = [new Float32Array(Math.round(SR * LEAD_IN / 1000))], timing = [];
  let t = LEAD_IN;
  for (let k = 0; k < LINES.length; k++) {
    const { x, al } = await speak(v.id, k);
    const { seg, cut } = trimStart(x), dur = seg.length / SR * 1000;
    // word starts from ElevenLabs' character alignment
    const words = [];
    al.characters.forEach((c, i) => {
      if (/\S/.test(c) && (i === 0 || /\s/.test(al.characters[i - 1]))) words.push(Math.round(t + Math.max(0, al.character_start_times_seconds[i] * 1000 - cut)));
    });
    timing.push({ say: LINES[k].say, at: Math.round(t), dur: Math.round(dur), words });
    parts.push(seg, new Float32Array(Math.round(SR * LINES[k].pause / 1000)));
    t += dur + LINES[k].pause;
  }
  parts.push(new Float32Array(Math.round(SR * 0.4)));
  const all = new Float32Array(parts.reduce((s, p) => s + p.length, 0));
  let o = 0; for (const p of parts) { all.set(p, o); o += p.length; }
  let peak = 0; for (const s of all) peak = Math.max(peak, Math.abs(s));
  const g = 0.89 / (peak || 1); for (let i = 0; i < all.length; i++) all[i] *= g;   // peak at -1 dBFS
  const base = path.join(OUT, v.name);
  fs.writeFileSync(base + ".wav", wav(all));
  fs.writeFileSync(base + ".json", JSON.stringify(timing, null, 1));
  try { execFileSync("afconvert", ["-f", "m4af", "-d", "aac@44100", "-b", "96000", base + ".wav", base + ".m4a"]); } catch {}
  console.log(v.name, (all.length / SR).toFixed(2) + "s", timing.map(l => l.at).join(","));
}
