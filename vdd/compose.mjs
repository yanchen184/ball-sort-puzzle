/**
 * 剪輯：把錄影片段與標題卡接成一支 mp4，字幕燒在畫面下方的字幕帶（不蓋遊戲畫面）。
 * compose({ workDir, out, segments, band }) 回傳 { duration, timeline }。
 *   segment 為 { file, from, to, captions: [{ t, text, sub }] }（t 以該檔開頭為 0）
 *   或 { card: { title, sub }, duration }（標題卡）。
 * ffmpeg 以 workDir 為 cwd 執行，字幕文字寫成 workDir 內的暫存 txt，避開 drawtext 跳脫。
 */
import { execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';

const W = 1280;
const H = 800;
const FONT_BOLD = 'C\\:/Windows/Fonts/msjhbd.ttc';
const FONT = 'C\\:/Windows/Fonts/msjh.ttc';
const BG = '0x111418';

const text = (file, { size, color, y, font = FONT_BOLD, enable }) =>
  `drawtext=fontfile='${font}':textfile='${file}':fontsize=${size}:fontcolor=${color}:x=(w-text_w)/2:y=${y}${enable ? `:enable='${enable}'` : ''}`;

export function compose({ workDir, out, segments, band = 84 }) {
  mkdirSync(`${workDir}/_txt`, { recursive: true });
  let n = 0;
  const txt = (value) => {
    const name = `_txt/${n += 1}.txt`;
    writeFileSync(`${workDir}/${name}`, value);
    return name;
  };
  const inputs = [];
  const chains = [];
  const overlays = [];
  const timeline = [];
  let clock = 0;

  segments.forEach((segment, index) => {
    if (segment.card) {
      const { title, sub } = segment.card;
      inputs.push('-f', 'lavfi', '-t', String(segment.duration), '-i', `color=c=${BG}:s=${W}x${H + band}:r=30`);
      const parts = [text(txt(title), { size: 64, color: 'white', y: sub ? '(h-text_h)/2-40' : '(h-text_h)/2' })];
      if (sub) parts.push(text(txt(sub), { size: 30, color: '0xb8c0cc', y: '(h-text_h)/2+44', font: FONT }));
      chains.push(`[${index}:v]${parts.join(',')},fade=t=in:st=0:d=0.35,fade=t=out:st=${segment.duration - 0.35}:d=0.35,format=yuv420p,setsar=1[s${index}]`);
      timeline.push({ start: clock, end: clock + segment.duration, card: title });
      clock += segment.duration;
      return;
    }
    const { file, from, to, captions = [] } = segment;
    inputs.push('-i', file);
    chains.push(`[${index}:v]trim=${from}:${to},setpts=PTS-STARTPTS,fps=30,pad=${W}:${H + band}:0:0:color=${BG},format=yuv420p,setsar=1[s${index}]`);
    const inRange = captions.filter((c) => c.t < to).sort((a, b) => a.t - b.t);
    inRange.forEach((caption, i) => {
      if (!caption.text) return;
      const start = clock + Math.max(caption.t, from) - from;
      const end = clock + Math.min(inRange[i + 1]?.t ?? to, to) - from;
      if (end - start < 0.05) return;
      const enable = `between(t,${start.toFixed(3)},${end.toFixed(3)})`;
      const y = caption.sub ? H + 10 : H + (band - 34) / 2;
      overlays.push(text(txt(caption.text), { size: 30, color: 'white', y, enable }));
      if (caption.sub) overlays.push(text(txt(caption.sub), { size: 20, color: '0xb8c0cc', y: H + 50, font: FONT, enable }));
      timeline.push({ start, end, caption: caption.text });
    });
    clock += to - from;
  });

  const concat = `${segments.map((_, i) => `[s${i}]`).join('')}concat=n=${segments.length}:v=1:a=0[cat]`;
  const graph = [...chains, concat, `[cat]${overlays.length ? overlays.join(',') : 'null'}[v]`].join(';');
  writeFileSync(`${workDir}/_graph.txt`, graph);
  execFileSync('ffmpeg', ['-y', '-v', 'error', ...inputs, '-filter_complex_script', '_graph.txt', '-map', '[v]',
    '-c:v', 'libx264', '-preset', 'slow', '-crf', '20', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', out], { cwd: workDir, stdio: 'inherit' });
  const duration = Number(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', out], { cwd: workDir }).toString().trim());
  return { duration, timeline };
}
