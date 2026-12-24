import {execFileSync} from 'node:child_process';
import {mkdtempSync, readdirSync, rmSync, renameSync} from 'node:fs';
import {join, resolve} from 'node:path';
import sample from '../data/sample.json' with {type: 'json'};

const start = performance.now();
const dir = mkdtempSync(resolve('../output/frames-'));
const chrome = process.env.CHROME_PATH ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const fps = 30;
try {
  execFileSync(process.execPath, [
    'node_modules/@remotion/cli/remotion-cli.js', 'render', 'src/index.tsx',
    'LyricComparison', dir, '--public-dir=../assets', '--sequence', '--image-format=png',
    `--browser-executable=${chrome}`, '--concurrency=3', '--log=error',
  ], {stdio:'inherit'});
  const frames = readdirSync(dir).filter(f => f.endsWith('.png')).sort();
  if (frames.length !== Math.round((sample.x.seconds + sample.y.seconds) * fps)) {
    throw new Error(`Unexpected frame count: ${frames.length}`);
  }
  const pattern = frames[0].replace(/\d+(?=\.png$)/, n => `%0${n.length}d`);
  const encoded = join(dir, 'test-prototype.mp4');
  execFileSync('ffmpeg', [
    '-v', 'error', '-xerror', '-framerate', String(fps), '-i', join(dir, pattern),
    '-c:v', 'h264_amf', '-quality', 'quality', '-b:v', '10M', '-pix_fmt', 'yuv420p',
    '-movflags', '+faststart', encoded,
  ], {stdio:'inherit'});
  renameSync(encoded, resolve('../output/test-prototype.mp4'));
  console.log(`${frames.length} frames, render + encode: ${((performance.now()-start)/1000).toFixed(2)} s`);
} finally {
  rmSync(dir, {recursive:true, maxRetries:3});
}
