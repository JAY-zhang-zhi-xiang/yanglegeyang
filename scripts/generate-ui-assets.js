const path = require('path');
const sharp = require('sharp');

const ROOT = path.join(__dirname, '..');
const OUT = path.join(ROOT, 'web', 'ui');
const mascotSheet = path.join(ROOT, 'assets', 'ui-sheets', 'mascot-panels.png');
const iconSheet = path.join(ROOT, 'assets', 'ui-sheets', 'logo-icons.png');

const assets = [
  { sheet: mascotSheet, file: 'mascot-win.png', crop: [0, 0, 540, 500], edgeCleanup: true },
  { sheet: mascotSheet, file: 'mascot-fail.png', crop: [555, 0, 469, 500], edgeCleanup: true },
  { sheet: mascotSheet, file: 'mascot-pause.png', crop: [0, 505, 530, 519], edgeCleanup: true },
  { sheet: mascotSheet, file: 'slot-tray.png', crop: [525, 500, 499, 155] },
  { sheet: mascotSheet, file: 'panel.png', crop: [525, 630, 499, 394] },
  { sheet: iconSheet, file: 'logo.png', crop: [45, 0, 935, 318], minComponentArea: 700 },
  { sheet: iconSheet, file: 'undo.png', crop: [20, 320, 330, 235] },
  { sheet: iconSheet, file: 'move-out.png', crop: [350, 320, 335, 245] },
  { sheet: iconSheet, file: 'shuffle.png', crop: [680, 320, 344, 245] },
  { sheet: iconSheet, file: 'pause.png', crop: [20, 555, 220, 225] },
  { sheet: iconSheet, file: 'settings.png', crop: [220, 555, 285, 225] },
  { sheet: iconSheet, file: 'rank.png', crop: [500, 555, 285, 225] },
  { sheet: iconSheet, file: 'close.png', crop: [775, 555, 249, 225] },
  { sheet: iconSheet, file: 'play.png', crop: [10, 775, 265, 249] },
  { sheet: iconSheet, file: 'home.png', crop: [260, 775, 280, 249] },
  { sheet: iconSheet, file: 'restart.png', crop: [520, 775, 280, 249] },
  { sheet: iconSheet, file: 'next.png', crop: [775, 775, 249, 249] }
];

function pixelOffset(x, y, width) {
  return (y * width + x) * 4;
}

function buildInnerMask(data, width, height) {
  const mask = new Uint8Array(width * height);
  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      let inner = true;
      for (let dy = -1; dy <= 1 && inner; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          if (data[pixelOffset(x + dx, y + dy, width) + 3] < 235) {
            inner = false;
            break;
          }
        }
      }
      if (inner) mask[y * width + x] = 1;
    }
  }
  return mask;
}

function touchesTransparency(data, x, y, width, height, radius = 2) {
  for (let dy = -radius; dy <= radius; dy++) {
    const py = y + dy;
    if (py < 0 || py >= height) continue;
    for (let dx = -radius; dx <= radius; dx++) {
      const px = x + dx;
      if (px < 0 || px >= width) continue;
      if (data[pixelOffset(px, py, width) + 3] <= 12) return true;
    }
  }
  return false;
}

function nearestInnerPixel(data, innerMask, x, y, width, height, radius = 6) {
  for (let r = 1; r <= radius; r++) {
    let best = null;
    let bestDistance = Infinity;
    for (let dy = -r; dy <= r; dy++) {
      for (let dx = -r; dx <= r; dx++) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
        const px = x + dx;
        const py = y + dy;
        if (px < 0 || px >= width || py < 0 || py >= height) continue;
        if (!innerMask[py * width + px]) continue;
        const distance = dx * dx + dy * dy;
        if (distance < bestDistance) {
          bestDistance = distance;
          best = pixelOffset(px, py, width);
        }
      }
    }
    if (best !== null) return best;
  }
  return null;
}

function cleanChromaticFringe(input, width, height) {
  const output = Buffer.from(input);
  const innerMask = buildInnerMask(input, width, height);

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const offset = pixelOffset(x, y, width);
      const alpha = input[offset + 3];
      if (alpha <= 8) {
        output.fill(0, offset, offset + 4);
        continue;
      }
      if (!touchesTransparency(input, x, y, width, height)) continue;

      const inner = nearestInnerPixel(input, innerMask, x, y, width, height);
      if (inner === null) continue;

      const dr = input[offset] - input[inner];
      const dg = input[offset + 1] - input[inner + 1];
      const db = input[offset + 2] - input[inner + 2];
      const colorDistance = Math.sqrt(dr * dr + dg * dg + db * db);

      // Generated cutouts often carry a one-pixel cyan/magenta/yellow rim.
      // Pull antialias colors inward; strongly mismatched edge pixels are also faded.
      const antialiasWeight = 0.18 + (1 - alpha / 255) * 0.62;
      const mismatchWeight = Math.max(0, Math.min(0.88, (colorDistance - 72) / 145));
      const blend = Math.max(antialiasWeight, mismatchWeight);
      for (let channel = 0; channel < 3; channel++) {
        output[offset + channel] = Math.round(
          input[offset + channel] * (1 - blend) + input[inner + channel] * blend
        );
      }
      if (colorDistance > 118) {
        const fade = Math.max(0.18, 1 - (colorDistance - 118) / 205);
        output[offset + 3] = Math.round(alpha * fade);
      }
    }
  }

  return output;
}

function addSubtlePaperGrain(input, width, height) {
  const output = Buffer.from(input);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const offset = pixelOffset(x, y, width);
      const alpha = input[offset + 3];
      if (alpha < 24) continue;
      const hash = ((x * 17 + y * 31 + ((x >> 2) * (y >> 2)) * 7) % 9) - 4;
      const grain = hash * 0.42 * (alpha / 255);
      for (let channel = 0; channel < 3; channel++) {
        output[offset + channel] = Math.max(0, Math.min(255, Math.round(input[offset + channel] + grain)));
      }
    }
  }
  return output;
}

function removeSmallAlphaComponents(input, width, height, minArea) {
  const output = Buffer.from(input);
  const visited = new Uint8Array(width * height);
  const neighbors = [-1, 0, 1];

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const start = y * width + x;
      if (visited[start] || input[start * 4 + 3] <= 12) continue;
      const queue = [start];
      const component = [];
      visited[start] = 1;

      for (let cursor = 0; cursor < queue.length; cursor++) {
        const index = queue[cursor];
        component.push(index);
        const px = index % width;
        const py = Math.floor(index / width);
        for (const dy of neighbors) {
          for (const dx of neighbors) {
            if (dx === 0 && dy === 0) continue;
            const nx = px + dx;
            const ny = py + dy;
            if (nx < 0 || nx >= width || ny < 0 || ny >= height) continue;
            const next = ny * width + nx;
            if (visited[next] || input[next * 4 + 3] <= 12) continue;
            visited[next] = 1;
            queue.push(next);
          }
        }
      }

      if (component.length < minArea) {
        for (const index of component) output.fill(0, index * 4, index * 4 + 4);
      }
    }
  }
  return output;
}

async function refineAsset(buffer, asset) {
  let pipeline = sharp(buffer).ensureAlpha();
  if (!asset.edgeCleanup) {
    pipeline = pipeline.modulate({ saturation: 0.93 }).linear(0.97, 4);
  }
  const { data, info } = await pipeline.raw().toBuffer({ resolveWithObject: true });
  const edgeCleaned = asset.edgeCleanup
    ? cleanChromaticFringe(data, info.width, info.height)
    : data;
  const withoutDebris = asset.minComponentArea
    ? removeSmallAlphaComponents(edgeCleaned, info.width, info.height, asset.minComponentArea)
    : edgeCleaned;
  const textured = addSubtlePaperGrain(withoutDebris, info.width, info.height);
  return sharp(textured, {
    raw: { width: info.width, height: info.height, channels: 4 }
  }).png({ compressionLevel: 9 }).toBuffer();
}

async function main() {
  for (const asset of assets) {
    const [left, top, width, height] = asset.crop;
    const extracted = await sharp(asset.sheet)
      .extract({ left, top, width, height })
      .png()
      .toBuffer();
    const trimmed = await sharp(extracted)
      .trim({ background: { r: 0, g: 0, b: 0, alpha: 0 }, threshold: 8 })
      .png()
      .toBuffer();
    const refined = await refineAsset(trimmed, asset);
    await sharp(refined).toFile(path.join(OUT, asset.file));
    console.log(asset.file);
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
