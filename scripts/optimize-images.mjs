/**
 * 图片压缩脚本（一次性运行，直接覆盖 public/assets 里的原图）
 *
 * 为什么需要：案例页 8 张原图合计约 17 MB，手机 4G 打开基本等于白屏。
 * 压缩后通常能降到 1/15 左右，肉眼几乎看不出差别。
 *
 * 用法（不需要写进 dependencies）：
 *   npx --yes sharp-cli@5 --version   # 确认可用
 *   node scripts/optimize-images.mjs
 *
 * 需要先装一次 sharp：
 *   npm i -D sharp
 */
import { readdir, stat, rename } from 'node:fs/promises';
import { join, extname } from 'node:path';

const ROOTS = ['public/assets', 'public/assets/cases'];
const MAX_WIDTH = 1600;
const QUALITY = 78;

const sharp = await import('sharp')
  .then((m) => m.default)
  .catch(() => {
    console.error('缺少 sharp，请先运行:  npm i -D sharp');
    process.exit(1);
  });

const fmt = (n) => `${(n / 1024 / 1024).toFixed(2)} MB`;
let before = 0;
let after = 0;

for (const dir of ROOTS) {
  let entries = [];
  try {
    entries = await readdir(dir, { withFileTypes: true });
  } catch {
    continue;
  }

  for (const entry of entries) {
    if (!entry.isFile()) continue;
    const ext = extname(entry.name).toLowerCase();
    if (!['.jpg', '.jpeg', '.png'].includes(ext)) continue;

    const file = join(dir, entry.name);
    const tmp = `${file}.tmp`;
    const originalSize = (await stat(file)).size;

    await sharp(file)
      .rotate() // 依据 EXIF 摆正，同时丢掉 EXIF（含手机 GPS 定位等隐私信息）
      .resize({ width: MAX_WIDTH, withoutEnlargement: true })
      .jpeg({ quality: QUALITY, progressive: true, mozjpeg: true })
      .toFile(tmp);

    const newSize = (await stat(tmp)).size;
    if (newSize < originalSize) {
      await rename(tmp, file);
      before += originalSize;
      after += newSize;
      console.log(`${file}  ${fmt(originalSize)} → ${fmt(newSize)}`);
    } else {
      console.log(`${file}  跳过（压缩后反而更大）`);
    }
  }
}

if (before > 0) {
  console.log(`\n合计 ${fmt(before)} → ${fmt(after)}（节省 ${(100 - (after / before) * 100).toFixed(1)}%）`);
}
