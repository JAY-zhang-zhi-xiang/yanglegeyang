'use strict';

const fs = require('node:fs');
const path = require('node:path');
const sharp = require('sharp');

const ROOT = path.resolve(__dirname, '..');
const ICON_ROOT = path.join(ROOT, 'node_modules', '@fortawesome', 'fontawesome-free', 'svgs', 'solid');
const OUTPUTS = [path.join(ROOT, 'web', 'img'), path.join(ROOT, 'wx', 'images')];
const ARTIFACTS = path.join(ROOT, 'artifacts');
const cards = [
  {
    "file": "img01.jpg",
    "label": "灯笼",
    "icon": "lightbulb",
    "color": "#F04C38",
    "secondary": "#FFB33B"
  },
  {
    "file": "img02.jpg",
    "label": "祥云",
    "icon": "cloud",
    "color": "#4B9FEA",
    "secondary": "#A9D9FF"
  },
  {
    "file": "img03.jpg",
    "label": "宝珠",
    "icon": "gem",
    "color": "#8D5CD6",
    "secondary": "#E8C9FF"
  },
  {
    "file": "img04.jpg",
    "label": "书卷",
    "icon": "scroll",
    "color": "#C47A35",
    "secondary": "#F3C77C"
  },
  {
    "file": "img05.jpg",
    "label": "印章",
    "icon": "stamp",
    "color": "#D64B59",
    "secondary": "#FFA0A8"
  },
  {
    "file": "img06.jpg",
    "label": "宝塔",
    "icon": "torii-gate",
    "color": "#E59A25",
    "secondary": "#FFD36A"
  },
  {
    "file": "img07.jpg",
    "label": "团扇",
    "icon": "fan",
    "color": "#DB65A0",
    "secondary": "#FFC1DD"
  },
  {
    "file": "img08.jpg",
    "label": "茶盏",
    "icon": "mug-hot",
    "color": "#4D9B76",
    "secondary": "#A8DFC1"
  },
  {
    "file": "img09.jpg",
    "label": "锦鲤",
    "icon": "fish",
    "color": "#F07239",
    "secondary": "#FFC06A"
  },
  {
    "file": "img10.jpg",
    "label": "梅花",
    "icon": "spa",
    "color": "#D94C79",
    "secondary": "#FFB5CD"
  },
  {
    "file": "img11.jpg",
    "label": "唐鼓",
    "icon": "drum",
    "color": "#9B633E",
    "secondary": "#E4B176"
  },
  {
    "file": "img12.jpg",
    "label": "风筝",
    "icon": "paper-plane",
    "color": "#2C9DB8",
    "secondary": "#9FE7F1"
  },
  {
    "file": "img13.jpg",
    "label": "玉佩",
    "icon": "shield-halved",
    "color": "#49A26C",
    "secondary": "#A9E2B9"
  },
  {
    "file": "img14.jpg",
    "label": "铜钱",
    "icon": "coins",
    "color": "#D4A226",
    "secondary": "#FFE27C"
  },
  {
    "file": "img15.jpg",
    "label": "竹简",
    "icon": "book-open",
    "color": "#708B40",
    "secondary": "#C5DC87"
  },
  {
    "file": "img16.jpg",
    "label": "仙鹤",
    "icon": "dove",
    "color": "#5488BD",
    "secondary": "#B9D8F4"
  },
  {
    "file": "img17.jpg",
    "label": "明月",
    "icon": "moon",
    "color": "#566CC5",
    "secondary": "#C4CAFF"
  },
  {
    "file": "img18.jpg",
    "label": "山水",
    "icon": "mountain-sun",
    "color": "#4B9270",
    "secondary": "#A9D8B9"
  },
  {
    "file": "img19.jpg",
    "label": "福礼",
    "icon": "gift",
    "color": "#E04435",
    "secondary": "#FFB14D"
  },
  {
    "file": "img20.jpg",
    "label": "春日",
    "icon": "sun",
    "color": "#F28A28",
    "secondary": "#FFD85C"
  },
  {
    "file": "img21.jpg",
    "label": "龙纹",
    "icon": "dragon",
    "color": "#A36C39",
    "secondary": "#EBC283"
  },
  {
    "file": "img22.jpg",
    "label": "凉亭",
    "icon": "landmark",
    "color": "#7C6649",
    "secondary": "#D9C5A0"
  },
  {
    "file": "img23.jpg",
    "label": "石桥",
    "icon": "bridge",
    "color": "#718697",
    "secondary": "#C7D6DF"
  },
  {
    "file": "img24.jpg",
    "label": "莲叶",
    "icon": "leaf",
    "color": "#D65C96",
    "secondary": "#FDB7D8"
  },
  {
    "file": "img25.jpg",
    "label": "麒麟",
    "icon": "horse-head",
    "color": "#7659B8",
    "secondary": "#CDB8F4"
  },
  {
    "file": "img26.jpg",
    "label": "如意",
    "icon": "wand-magic-sparkles",
    "color": "#B27831",
    "secondary": "#F0CD7D"
  }
];

function readIcon(name) {
  const source = fs.readFileSync(path.join(ICON_ROOT, name + '.svg'), 'utf8');
  const viewBox = (source.match(/viewBox="([^"]+)"/) || [])[1];
  let body = (source.match(/<svg[^>]*>([\s\S]*?)<\/svg>/) || [])[1];
  if (!viewBox || !body) throw new Error('Invalid Font Awesome SVG: ' + name);
  body = body
    .replace(/\sstyle="[^"]*"/g, '')
    .replace(/\sfill="[^"]*"/g, '')
    .replace(/<path/g, '<path fill="currentColor"')
    .replace(/<polygon/g, '<polygon fill="currentColor"')
    .replace(/<circle/g, '<circle fill="currentColor"');
  return { viewBox, body };
}

function cardSvg(card, index) {
  const icon = readIcon(card.icon);
  const tilt = index % 2 === 0 ? -4 : 4;
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="320" height="320" viewBox="0 0 320 320">
  <defs>
    <linearGradient id="tile" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#FFFDF6"/>
      <stop offset="1" stop-color="#F5E9CF"/>
    </linearGradient>
    <radialGradient id="glow" cx="35%" cy="25%" r="75%">
      <stop offset="0" stop-color="${card.secondary}" stop-opacity=".42"/>
      <stop offset="1" stop-color="${card.secondary}" stop-opacity=".05"/>
    </radialGradient>
    <filter id="tileShadow" x="-30%" y="-30%" width="170%" height="180%">
      <feDropShadow dx="0" dy="12" stdDeviation="8" flood-color="#5C3A20" flood-opacity=".34"/>
    </filter>
    <filter id="iconShadow" x="-35%" y="-35%" width="180%" height="190%">
      <feDropShadow dx="0" dy="7" stdDeviation="3" flood-color="#492D20" flood-opacity=".28"/>
    </filter>
  </defs>
  <rect x="20" y="14" width="280" height="280" rx="44" fill="url(#tile)" stroke="#7C5630" stroke-width="10" filter="url(#tileShadow)"/>
  <rect x="31" y="25" width="258" height="258" rx="34" fill="url(#glow)" stroke="#E9C88E" stroke-width="5"/>
  <path d="M52 61Q52 45 68 45H99" fill="none" stroke="#FFFFFF" stroke-width="8" stroke-linecap="round" opacity=".9"/>
  <circle cx="262" cy="58" r="13" fill="${card.secondary}" opacity=".85"/>
  <circle cx="247" cy="76" r="6" fill="${card.color}" opacity=".75"/>
  <g transform="rotate(${tilt} 160 154)" color="${card.color}" filter="url(#iconShadow)">
    <svg x="70" y="59" width="180" height="190" viewBox="${icon.viewBox}" preserveAspectRatio="xMidYMid meet">${icon.body}</svg>
  </g>
  <path d="M76 258Q160 279 244 258" fill="none" stroke="${card.secondary}" stroke-width="8" stroke-linecap="round" opacity=".72"/>
</svg>`;
}

async function main() {
  for (const dir of OUTPUTS.concat(ARTIFACTS)) fs.mkdirSync(dir, { recursive: true });
  const rendered = [];
  for (let i = 0; i < cards.length; i++) {
    const buffer = await sharp(Buffer.from(cardSvg(cards[i], i)))
      .resize(256, 256, { fit: 'fill' })
      .jpeg({ quality: 95, chromaSubsampling: '4:4:4' })
      .toBuffer();
    for (const dir of OUTPUTS) fs.writeFileSync(path.join(dir, cards[i].file), buffer);
    rendered.push(buffer);
  }
  const cols = 5;
  const rows = Math.ceil(rendered.length / cols);
  const gap = 18;
  const margin = 28;
  const width = margin * 2 + cols * 256 + (cols - 1) * gap;
  const height = margin * 2 + rows * 256 + (rows - 1) * gap;
  await sharp({ create: { width, height, channels: 3, background: '#CDEFFF' } })
    .composite(rendered.map((input, i) => ({ input, left: margin + (i % cols) * (256 + gap), top: margin + Math.floor(i / cols) * (256 + gap) })))
    .jpeg({ quality: 92, chromaSubsampling: '4:4:4' })
    .toFile(path.join(ARTIFACTS, 'card-tiles-v3-contact-sheet.jpg'));
  console.log('Generated ' + cards.length + ' label-free colorful tile faces.');
}

main().catch(error => { console.error(error); process.exitCode = 1; });
