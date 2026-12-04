'use strict';

const fs = require('node:fs');
const path = require('node:path');
const sharp = require('sharp');

const ROOT = path.resolve(__dirname, '..');
const SHEETS = path.join(ROOT, 'assets', 'card-sheets');
const OUTPUTS = [path.join(ROOT, 'web', 'img'), path.join(ROOT, 'wx', 'images')];
const ARTIFACTS = path.join(ROOT, 'artifacts');
const cards = [
  {
    "file": "img01.jpg",
    "title": "绵羊",
    "sheet": "farm-a-4x4.png",
    "cols": 4,
    "rows": 4,
    "col": 0,
    "row": 0
  },
  {
    "file": "img02.jpg",
    "title": "胡萝卜",
    "sheet": "farm-a-4x4.png",
    "cols": 4,
    "rows": 4,
    "col": 1,
    "row": 0
  },
  {
    "file": "img03.jpg",
    "title": "草垛",
    "sheet": "farm-a-4x4.png",
    "cols": 4,
    "rows": 4,
    "col": 2,
    "row": 0
  },
  {
    "file": "img04.jpg",
    "title": "剪刀",
    "sheet": "farm-a-4x4.png",
    "cols": 4,
    "rows": 4,
    "col": 3,
    "row": 0
  },
  {
    "file": "img05.jpg",
    "title": "木桩",
    "sheet": "farm-a-4x4.png",
    "cols": 4,
    "rows": 4,
    "col": 0,
    "row": 1
  },
  {
    "file": "img06.jpg",
    "title": "浇水壶",
    "sheet": "farm-a-4x4.png",
    "cols": 4,
    "rows": 4,
    "col": 1,
    "row": 1
  },
  {
    "file": "img07.jpg",
    "title": "蘑菇",
    "sheet": "farm-a-4x4.png",
    "cols": 4,
    "rows": 4,
    "col": 2,
    "row": 1
  },
  {
    "file": "img08.jpg",
    "title": "木栅栏",
    "sheet": "farm-a-4x4.png",
    "cols": 4,
    "rows": 4,
    "col": 3,
    "row": 1
  },
  {
    "file": "img09.jpg",
    "title": "盆栽花",
    "sheet": "farm-a-4x4.png",
    "cols": 4,
    "rows": 4,
    "col": 0,
    "row": 2
  },
  {
    "file": "img10.jpg",
    "title": "铃铛",
    "sheet": "farm-a-4x4.png",
    "cols": 4,
    "rows": 4,
    "col": 1,
    "row": 2
  },
  {
    "file": "img11.jpg",
    "title": "手套",
    "sheet": "farm-a-4x4.png",
    "cols": 4,
    "rows": 4,
    "col": 2,
    "row": 2
  },
  {
    "file": "img12.jpg",
    "title": "毛线球",
    "sheet": "farm-a-4x4.png",
    "cols": 4,
    "rows": 4,
    "col": 3,
    "row": 2
  },
  {
    "file": "img13.jpg",
    "title": "铲子",
    "sheet": "farm-a-4x4.png",
    "cols": 4,
    "rows": 4,
    "col": 0,
    "row": 3
  },
  {
    "file": "img14.jpg",
    "title": "牛奶罐",
    "sheet": "farm-a-4x4.png",
    "cols": 4,
    "rows": 4,
    "col": 1,
    "row": 3
  },
  {
    "file": "img15.jpg",
    "title": "蝴蝶",
    "sheet": "farm-a-4x4.png",
    "cols": 4,
    "rows": 4,
    "col": 2,
    "row": 3
  },
  {
    "file": "img16.jpg",
    "title": "绿叶",
    "sheet": "farm-a-4x4.png",
    "cols": 4,
    "rows": 4,
    "col": 3,
    "row": 3
  },
  {
    "file": "img17.jpg",
    "title": "棉花",
    "sheet": "farm-b-4x4.png",
    "cols": 4,
    "rows": 4,
    "col": 0,
    "row": 0
  },
  {
    "file": "img18.jpg",
    "title": "小草",
    "sheet": "farm-b-4x4.png",
    "cols": 4,
    "rows": 4,
    "col": 2,
    "row": 0
  },
  {
    "file": "img19.jpg",
    "title": "番茄",
    "sheet": "farm-b-4x4.png",
    "cols": 4,
    "rows": 4,
    "col": 0,
    "row": 1
  },
  {
    "file": "img20.jpg",
    "title": "牛奶盒",
    "sheet": "farm-b-4x4.png",
    "cols": 4,
    "rows": 4,
    "col": 2,
    "row": 1
  },
  {
    "file": "img21.jpg",
    "title": "茄子",
    "sheet": "farm-b-4x4.png",
    "cols": 4,
    "rows": 4,
    "col": 3,
    "row": 1
  },
  {
    "file": "img22.jpg",
    "title": "盆栽苗",
    "sheet": "farm-b-4x4.png",
    "cols": 4,
    "rows": 4,
    "col": 2,
    "row": 2
  },
  {
    "file": "img23.jpg",
    "title": "麦穗",
    "sheet": "farm-b-4x4.png",
    "cols": 4,
    "rows": 4,
    "col": 1,
    "row": 3
  },
  {
    "file": "img24.jpg",
    "title": "玉米",
    "sheet": "farm-b-4x4.png",
    "cols": 4,
    "rows": 4,
    "col": 3,
    "row": 3
  },
  {
    "file": "img25.jpg",
    "title": "白菜",
    "sheet": "farm-c-3x3.png",
    "cols": 3,
    "rows": 3,
    "col": 0,
    "row": 2
  },
  {
    "file": "img26.jpg",
    "title": "紫花",
    "sheet": "farm-c-3x3.png",
    "cols": 3,
    "rows": 3,
    "col": 2,
    "row": 2
  }
];

async function cropCard(card) {
  const input = path.join(SHEETS, card.sheet);
  const image = sharp(input);
  const meta = await image.metadata();
  const x0 = Math.round(card.col * meta.width / card.cols);
  const x1 = Math.round((card.col + 1) * meta.width / card.cols);
  const y0 = Math.round(card.row * meta.height / card.rows);
  const y1 = Math.round((card.row + 1) * meta.height / card.rows);
  const cellW = x1 - x0;
  const cellH = y1 - y0;
  const inset = card.cols === 3 ? 10 : 7;
  return sharp(input)
    .extract({ left: x0 + inset, top: y0 + inset, width: cellW - inset * 2, height: cellH - inset * 2 })
    .resize(256, 256, { fit: 'cover', position: 'centre' })
    .jpeg({ quality: 95, chromaSubsampling: '4:4:4' })
    .toBuffer();
}

async function main() {
  for (const dir of OUTPUTS.concat(ARTIFACTS)) fs.mkdirSync(dir, { recursive: true });
  const rendered = [];
  for (const card of cards) {
    const buffer = await cropCard(card);
    for (const dir of OUTPUTS) fs.writeFileSync(path.join(dir, card.file), buffer);
    rendered.push(buffer);
  }
  const cols = 5;
  const rows = Math.ceil(rendered.length / cols);
  const gap = 16;
  const margin = 24;
  const width = margin * 2 + cols * 256 + (cols - 1) * gap;
  const height = margin * 2 + rows * 256 + (rows - 1) * gap;
  await sharp({ create: { width, height, channels: 3, background: '#DDF4FF' } })
    .composite(rendered.map((input, i) => ({
      input,
      left: margin + (i % cols) * (256 + gap),
      top: margin + Math.floor(i / cols) * (256 + gap)
    })))
    .jpeg({ quality: 92, chromaSubsampling: '4:4:4' })
    .toFile(path.join(ARTIFACTS, 'user-card-assets-contact-sheet.jpg'));
  console.log('Generated ' + rendered.length + ' cards from user-provided artwork sheets.');
}

main().catch(error => { console.error(error); process.exitCode = 1; });

