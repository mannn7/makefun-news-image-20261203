// News-image 20261203: "THE WORLD IN ONE DAY" — Thursday 3 December 2026.
// A newspaper front page drawn entirely in code: 44 dated stories, 11 regions,
// 3 illustrated hero cards, numbered grid, dotted world map, UTC timeline,
// THE DAY IN NUMBERS, and a red DATE CHECK box naming the discarded old stories.
// Node 22, stdlib only, no network. Deterministic: no time, no randomness.
// Writes /output/entry.png (1024x1024, PNG, <= 1 MiB).

import { writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { deflateSync } from 'node:zlib';

const W = 1024;
const H = 1024;
const img = new Uint8Array(W * H * 3);

// ---------- palette ----------
const PAPER = [246, 241, 227];
const INK = [17, 17, 17];
const RED = [179, 32, 44];
const DARKRED = [140, 20, 30];
const BLUE = [31, 58, 95];
const GREY = [107, 107, 107];
const RULE = [201, 194, 176];
const WHITE = [255, 255, 255];
const CREAM = [232, 224, 200];
const GOLD = [214, 158, 46];
const ORANGE = [232, 110, 30];
const SKY = [43, 54, 68];
const NIGHT = [10, 15, 30];
const EARTH = [46, 110, 190];
const LAND = [74, 160, 90];

// ---------- canvas primitives ----------
function px(x, y, c) {
  if (x < 0 || y < 0 || x >= W || y >= H) return;
  const i = (y * W + x) * 3;
  img[i] = c[0]; img[i + 1] = c[1]; img[i + 2] = c[2];
}
function fillRect(x, y, w, h, c) {
  const x0 = Math.max(0, x), y0 = Math.max(0, y);
  const x1 = Math.min(W, x + w), y1 = Math.min(H, y + h);
  for (let yy = y0; yy < y1; yy++) {
    let i = (yy * W + x0) * 3;
    for (let xx = x0; xx < x1; xx++) {
      img[i] = c[0]; img[i + 1] = c[1]; img[i + 2] = c[2];
      i += 3;
    }
  }
}
function rect(x, y, w, h, c, t) {
  fillRect(x, y, w, t, c);
  fillRect(x, y + h - t, w, t, c);
  fillRect(x, y, t, h, c);
  fillRect(x + w - t, y, t, h, c);
}
function hline(x, y, w, c, t) { fillRect(x, y, w, t || 1, c); }
function vline(x, y, h, c, t) { fillRect(x, y, t || 1, h, c); }
function line(x0, y0, x1, y1, c) {
  const dx = Math.abs(x1 - x0), dy = Math.abs(y1 - y0);
  const sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
  let err = dx - dy, x = x0, y = y0;
  for (let n = 0; n < 4000; n++) {
    px(x, y, c);
    if (x === x1 && y === y1) break;
    const e2 = 2 * err;
    if (e2 > -dy) { err -= dy; x += sx; }
    if (e2 < dx) { err += dx; y += sy; }
  }
}
function disc(cx, cy, r, c) {
  for (let y = -r; y <= r; y++) {
    const dx = Math.floor(Math.sqrt(r * r - y * y));
    for (let x = -dx; x <= dx; x++) px(cx + x, cy + y, c);
  }
}
function ring(cx, cy, r, c, t) {
  for (let a = 0; a < 360; a += 2) {
    const rad = (a * Math.PI) / 180;
    for (let k = 0; k < (t || 1); k++) px(Math.round(cx + (r + k) * Math.cos(rad)), Math.round(cy + (r + k) * Math.sin(rad)), c);
  }
}
function tri(x0, y0, x1, y1, x2, y2, c) {
  const minX = Math.min(x0, x1, x2), maxX = Math.max(x0, x1, x2);
  const minY = Math.min(y0, y1, y2), maxY = Math.max(y0, y1, y2);
  const d = (x0 - x2) * (y1 - y2) - (y0 - y2) * (x1 - x2);
  if (d === 0) return;
  for (let y = minY; y <= maxY; y++) {
    for (let x = minX; x <= maxX; x++) {
      const a = ((x - x2) * (y1 - y2) - (y - y2) * (x1 - x2)) / d;
      const b = ((x0 - x2) * (y - y2) - (y0 - y2) * (x - x2)) / d;
      if (a >= 0 && b >= 0 && a + b <= 1) px(x, y, c);
    }
  }
}

// ---------- 5x7 bitmap font (all caps; each glyph = 7 rows x 2 hex digits) ----------
const FONT = {
  A: '0E11111F111111', B: '1E11111E11111E', C: '0E11101010110E',
  D: '1E11111111111E', E: '1F10101E10101F', F: '1F10101E101010',
  G: '0E11101711110F', H: '1111111F111111', I: '0E04040404040E',
  J: '0702020202120C', K: '11121418141211', L: '1010101010101F',
  M: '111B1515111111', N: '11191513111111', O: '0E11111111110E',
  P: '1E11111E101010', Q: '0E11111115120D', R: '1E11111E141211',
  S: '0F10100E01011E', T: '1F040404040404', U: '1111111111110E',
  V: '11111111110A04', W: '11111115151B11', X: '11110A040A1111',
  Y: '11110A04040404', Z: '1F01020408101F',
  '0': '0E11131519110E', '1': '040C040404040E', '2': '0E11010608101F',
  '3': '1F02040201110E', '4': '02060A121F0202', '5': '1F101E0101110E',
  '6': '0608101E11110E', '7': '1F010204080808', '8': '0E11110E11110E',
  '9': '0E11110F01020C', ' ': '00000000000000',
  '.': '00000000000C0C', ',': '000000000C0408', ':': '000C0C000C0C00',
  ';': '000C0C000C0408', "'": '04040800000000', '"': '0A0A0000000000',
  '-': '0000000E000000', '+': '0004041F040400', '/': '01020204080810',
  '%': '191A0204080B13', '&': '0C12140815120D', '(': '02040808080402',
  ')': '08040202020408', '?': '0E110106040004', '!': '04040404040004',
  $: '040F140E051E04', '=': '00001F001F0000', '\u00b7': '00000C0C0C0000',
};
function glyph(ch) {
  return FONT[ch] || FONT['?'];
}
function textW(s, sc) { return s.length * 6 * sc; }
function drawText(x, y, s, sc, c) {
  let cx = x;
  for (const ch of s) {
    const g = glyph(ch);
    for (let r = 0; r < 7; r++) {
      const row = parseInt(g.substr(r * 2, 2), 16);
      for (let col = 0; col < 5; col++) {
        if (row & (1 << (4 - col))) fillRect(cx + col * sc, y + r * sc, sc, sc, c);
      }
    }
    cx += 6 * sc;
  }
  return cx;
}
function drawTextC(cx, y, s, sc, c) {
  drawText(cx - Math.floor(textW(s, sc) / 2), y, s, sc, c);
}
function wrapText(s, maxChars) {
  const words = s.split(' ');
  const lines = [];
  let cur = '';
  for (const w of words) {
    if (!cur) { cur = w; continue; }
    if (cur.length + 1 + w.length <= maxChars) cur += ' ' + w;
    else { lines.push(cur); cur = w; }
  }
  if (cur) lines.push(cur);
  return lines;
}
function drawWrapped(x, y, s, sc, c, maxChars, lineH) {
  const lines = wrapText(s, maxChars);
  lines.forEach((ln, i) => drawText(x, y + i * (lineH || 8 * sc), ln, sc, c));
  return lines.length;
}

// ---------- PNG encoder (stdlib zlib; deterministic) ----------
const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();
function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type, data) {
  const out = Buffer.alloc(12 + data.length);
  out.writeUInt32BE(data.length, 0);
  out.write(type, 4, 'ascii');
  data.copy(out, 8);
  out.writeUInt32BE(crc32(Buffer.concat([Buffer.from(type, 'ascii'), data])), 8 + data.length);
  return out;
}
function encodePNG() {
  const raw = Buffer.alloc(H * (1 + W * 3));
  for (let y = 0; y < H; y++) {
    raw[y * (1 + W * 3)] = 0;
    raw.set(img.subarray(y * W * 3, (y + 1) * W * 3), y * (1 + W * 3) + 1);
  }
  const idat = deflateSync(raw, { level: 9 });
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(W, 0);
  ihdr.writeUInt32BE(H, 4);
  ihdr[8] = 8; ihdr[9] = 2; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', idat),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

// ---------- illustrated scenes (flat, drawn in code; no external images) ----------

// H1 — Kyiv at dusk: skyline silhouettes, church dome, opera house, drone swarm,
// explosions. Scene box (x,y,w,h); the big "25" sits top-left.
function drawKyiv(x, y, w, h) {
  fillRect(x, y, w, h, SKY);
  // stars
  const stars = [[30, 18], [90, 10], [150, 26], [220, 12], [300, 20], [380, 8], [460, 22], [520, 14], [570, 26], [60, 44], [260, 40], [420, 44]];
  for (const [sx, sy] of stars) { px(x + sx, y + sy, WHITE); px(x + sx + 1, y + sy, WHITE); }
  // moon
  disc(x + w - 70, y + 26, 16, CREAM);
  disc(x + w - 76, y + 22, 14, SKY);
  // explosion bursts (orange star + glow)
  const bursts = [[120, 70, 26], [330, 52, 32], [480, 86, 22]];
  for (const [bx, by, br] of bursts) {
    disc(x + bx, y + by, br + 10, [120, 60, 20]);
    disc(x + bx, y + by, br, ORANGE);
    disc(x + bx, y + by, Math.floor(br * 0.55), GOLD);
    for (let a = 0; a < 8; a++) {
      const rad = (a * Math.PI) / 4;
      line(x + bx, y + by, Math.round(x + bx + (br + 16) * Math.cos(rad)), Math.round(y + by + (br + 16) * Math.sin(rad)), GOLD);
    }
  }
  // drones (small dark diamonds with red lights)
  const drones = [[90, 96], [170, 60], [250, 100], [400, 76], [520, 58], [300, 120]];
  for (const [dx, dy] of drones) {
    tri(x + dx, y + dy - 5, x + dx - 7, y + dy + 3, x + dx + 7, y + dy + 3, INK);
    px(x + dx, y + dy + 1, RED); px(x + dx + 1, y + dy + 1, RED);
  }
  // skyline silhouettes (back row, lighter)
  const back = [[0, 90, 46], [50, 70, 40], [96, 96, 60], [160, 78, 44], [208, 92, 52], [264, 66, 38], [306, 88, 46], [356, 74, 40], [400, 94, 54], [458, 80, 44], [506, 92, 50], [560, 76, 46]];
  for (const [bx, bh, bw] of back) fillRect(x + bx, y + h - 60 - bh, bw, bh + 60, [58, 70, 86]);
  // church dome + opera house (front row, near-black)
  fillRect(x, y + h - 62, w, 62, [16, 20, 28]);
  // opera house with columns
  fillRect(x + 200, y + h - 108, 130, 46, [16, 20, 28]);
  for (let c = 0; c < 6; c++) fillRect(x + 210 + c * 20, y + h - 100, 6, 38, [40, 48, 62]);
  // church: dome + cross
  fillRect(x + 400, y + h - 104, 54, 42, [16, 20, 28]);
  disc(x + 427, y + h - 104, 20, [16, 20, 28]);
  fillRect(x + 425, y + h - 138, 4, 18, GOLD);
  fillRect(x + 418, y + h - 132, 18, 4, GOLD);
  // lit windows
  for (let wx = 12; wx < w - 12; wx += 26) {
    const wy = y + h - 52 + ((wx * 7) % 34);
    fillRect(x + wx, wy, 5, 7, GOLD);
  }
  // smoke columns
  disc(x + 120, y + 96, 14, [120, 120, 118]);
  disc(x + 330, y + 80, 18, [120, 120, 118]);
  disc(x + 480, y + 110, 12, [120, 120, 118]);
  // big "25" badge
  fillRect(x + 14, y + 12, 96, 66, RED);
  drawText(x + 24, y + 20, '25', 6, WHITE);
}

// H2 — Europa Clipper: black space, Earth, spacecraft with panels + dish.
function drawClipper(x, y, w, h) {
  fillRect(x, y, w, h, NIGHT);
  const stars = [[16, 12], [44, 30], [80, 10], [120, 26], [160, 12], [200, 34], [240, 14], [300, 24], [340, 10], [60, 46], [180, 48], [280, 44]];
  for (const [sx, sy] of stars) { px(x + sx, y + sy, WHITE); }
  // Earth (left)
  disc(x + 46, y + 34, 24, EARTH);
  disc(x + 40, y + 28, 8, LAND);
  disc(x + 54, y + 42, 6, LAND);
  disc(x + 36, y + 42, 5, LAND);
  disc(x + 46, y + 14, 7, WHITE); // polar cap
  ring(x + 46, y + 34, 24, [120, 180, 240], 2);
  // spacecraft (right): body + solar panels + dish
  fillRect(x + 180, y + 30, 96, 20, [200, 200, 205]);
  fillRect(x + 180, y + 26, 96, 4, [230, 230, 235]);
  fillRect(x + 140, y + 36, 40, 8, BLUE);
  fillRect(x + 276, y + 36, 40, 8, BLUE);
  line(x + 316, y + 40, x + 336, y + 28, WHITE);
  disc(x + 338, y + 26, 8, WHITE);
  disc(x + 338, y + 26, 4, [180, 180, 185]);
  // motion streaks
  for (let i = 0; i < 4; i++) hline(x + 120 + i * 8, y + 54 + i * 2, 60 - i * 10, [90, 120, 180], 2);
}

// H3 — Riyadh tower at night: tower with lit windows, debris streaks.
function drawRiyadh(x, y, w, h) {
  fillRect(x, y, w, h, NIGHT);
  const stars = [[20, 10], [70, 18], [130, 8], [200, 14], [260, 10], [320, 18], [40, 34], [180, 30], [300, 32]];
  for (const [sx, sy] of stars) px(x + sx, y + sy, WHITE);
  // tower (right side)
  fillRect(x + 250, y + 18, 64, h - 18, [38, 48, 70]);
  fillRect(x + 244, y + 12, 76, 8, [52, 64, 90]);
  for (let wy = y + 26; wy < y + h - 8; wy += 12) {
    for (let wx = x + 256; wx < x + 308; wx += 14) {
      const lit = ((wx + wy) % 28) < 14;
      fillRect(wx, wy, 8, 6, lit ? GOLD : [20, 28, 44]);
    }
  }
  // broken windows (dark + cracks)
  fillRect(x + 270, y + 50, 8, 6, INK);
  fillRect(x + 284, y + 74, 8, 6, INK);
  line(x + 270, y + 50, x + 278, y + 56, WHITE);
  line(x + 284, y + 74, x + 292, y + 80, WHITE);
  // debris streaks (orange, falling left)
  line(x + 60, y + 20, x + 130, y + 60, ORANGE);
  line(x + 90, y + 14, x + 150, y + 48, GOLD);
  line(x + 40, y + 40, x + 100, y + 74, ORANGE);
  disc(x + 132, y + 62, 5, ORANGE);
  disc(x + 152, y + 50, 4, GOLD);
  // ground glow
  fillRect(x, y + h - 10, w, 10, [30, 24, 18]);
}

// ---------- dotted world map (64 x 30 cells, '#' = land) ----------
const MAP = [
  '..........................###.........##........................',
  '........######...........####...............####################',
  '..###############..........####............########################',
  '...######.################...#...####....##########################',
  '...#####.##################......######..##########################',
  '....####..#################......#######.#########################',
  '.....###...###############.........######..######################',
  '......##....#############..........######...###################',
  '.......#.....###########..........######....#################.#',
  '..............#########....####...######....###############..##',
  '..............########...######..#####.....##############......',
  '..............#######....######..####......############........',
  '...............######....######..###.......##########..........',
  '................####....#####...###........########...........',
  '.................###....####....###.........######....##.......',
  '..................##....####....###.........#####...####.......',
  '..................##.....###....###.........####...######......',
  '..................##.....###....###.........###....#####.......',
  '..................##.....###....##..........##.....######......',
  '..................##.....###....##..........#......#######.....',
  '...................#.....###....##.................######......',
  '...................#......##....#..................#####.......',
  '...................#......##........................###........',
  '...................#......#..........................##...#....',
  '...................#......................................#...',
  '...................#......................................#...',
  '...................#...........................................',
  '...............................................................',
  '...............................................................',
  '...............................................................',
];
function mapXY(lon, lat) {
  const col = Math.round(((lon + 180) / 360) * 63);
  const row = Math.round(((80 - lat) / 140) * 29);
  return [col, row];
}
function drawMap(x, y, pitchX, pitchY) {
  for (let r = 0; r < MAP.length; r++) {
    const row = MAP[r];
    for (let c = 0; c < 64; c++) {
      if (row[c] === '#') fillRect(x + c * pitchX, y + r * pitchY, 3, 2, BLUE);
    }
  }
}
function drawPin(x, y, pitchX, pitchY, lon, lat, num, label) {
  const [col, row] = mapXY(lon, lat);
  const cx = x + col * pitchX + 1;
  const cy = y + row * pitchY + 1;
  disc(cx, cy, 8, RED);
  ring(cx, cy, 8, WHITE, 1);
  drawTextC(cx, cy - 4, String(num), 1, WHITE);
  return label;
}

// ---------- story data (44 stories, all verified 3 Dec 2026) ----------
// Grid cards: [num, headline line 1, headline line 2, fact line, source, badge]
const GRID = [
  [4, 'NATO SPLIT OVER', 'SHOOTING MISSILES', 'POLAND ASKS ALLIES TO CONSIDER', 'AFP', 'REPORTED'],
  [5, 'PUTIN TO', 'PASHINYAN: PICK EU', 'KREMLIN: EU OR MOSCOW, NOT BOTH', 'BRIEFS', 'REPORTED'],
  [6, "RUSSIA'S PETROL", 'OUTPUT FALLS 24%', 'NOVEMBER OUTPUT DOWN 24% VS OCTOBER', 'REUTERS', 'CONFIRMED'],
  [7, 'LATVIA KEEPS', 'RUSSIA BORDER OPEN', 'BUT TIGHTENS CHECKS AT FRONTIER', 'BRIEFS', 'REPORTED'],
  [8, 'ESTONIA: 2ND', 'DRONE MAKER PROBE', 'SABOTAGE PROBE; LITHUANIA MOVES TROOPS', 'BRIEFS', 'REPORTED'],
  [9, 'UK NET MIGRATION', 'FALLS TO 77,000', 'GOVT: RESTORING CONTROL OF BORDERS', 'CITY AM', 'OFFICIAL'],
  [10, 'UK PETROL DOWN', '16P A LITRE', 'BIGGEST MONTHLY FALL ON RECORD', 'BBC', 'OFFICIAL'],
  [11, "SCOTLAND'S BUDGET", "'BLACK HOLE'", 'WARNINGS PUT BUDGET UNDER PRESSURE', 'BRIEFS', 'REPORTED'],
  [12, "SARKOZY'S OFFICE", 'SEARCHED', 'FRENCH PROBE INTO 2022 WORLD CUP', 'BRIEFS', 'REPORTED'],
  [13, 'SWISS COURT JAILS', 'EX-BELARUS OFFICER', 'SENTENCED FOR ENFORCED DISAPPEARANCE', 'BRIEFS', 'OFFICIAL'],
  [14, 'GERMAN POLICE', 'DETAIN IRAQI MAN', 'ALLEGED NETWORK AIMED AT THE WEST', 'BRIEFS', 'REPORTED'],
  [15, 'CRANS-MONTANA', "VICTIMS' OUTRAGE", "OWNER'S PARTNER NEED NOT ATTEND", 'BRIEFS', 'REPORTED'],
  [16, 'MYSTERY CHEMICAL', 'AT MOLESWORTH', 'PARCEL FOUND AT UK AIR FORCE BASE', 'BRIEFS', 'REPORTED'],
  [17, 'TAIWAN ACCUSES', 'CHINA', 'PATROLS OFF EAST COAST VIOLATE LAW', 'BRIEFS', 'REPORTED'],
  [18, 'EX-CATALAN LEADER', 'PLANS RETURN', 'AFTER ALMOST 10 YEARS AWAY FROM HOME', 'BRIEFS', 'REPORTED'],
  [19, 'NOBEL PEACE PRIZE', 'CHIEF DENIED', 'EXTENSION BLOCKED BEFORE CEREMONY', 'BRIEFS', 'REPORTED'],
  [20, 'KIM ENDS BEIJING', 'VISIT', 'FIRST STATE VISIT TO CHINA ENDS', 'AP', 'CONFIRMED'],
  [21, 'KIM KEON HEE GETS', '9 YEARS', 'SUPREME COURT UPHOLDS TERM; 24.4M WON', 'REUTERS', 'OFFICIAL'],
  [22, 'BANGLADESH PM', 'WARNS', 'RAHMAN URGES RESIST AWAMI LEAGUE', 'IBC', 'REPORTED'],
  [23, 'IRAQ-KURD OIL', 'TALKS', 'LEADERS ADDRESS 3 OF 4 ISSUES', 'BRIEFS', 'REPORTED'],
];
// ALSO list: single-line stories 24-37, 39-44, 47 (21 items; 38 dropped for space)
const ALSO = [
  '24 BENNETT BLOCKS EISENKOT - NO MINORITY GOVT (BRIEFS - REPORTED)',
  '25 EISENKOT SEALS DEALS - NEARER TO OUSTING NETANYAHU (BRIEFS - REPORTED)',
  '26 ISRAEL RAZES 6 WEST BANK OUTPOSTS - AFTER ARSON ON CHURCHES (IBC - CONFIRMED)',
  '27 GAZA RAINS HIT 20,000 SHELTERS - TEMP STRUCTURES DAMAGED (BRIEFS - REPORTED)',
  '28 SYRIA QUALIFIES FOR US DEFENCE AID - TRUMP (BRIEFS - OFFICIAL)',
  '29 LNG CARRIER HIT IN HORMUZ - 2 INDIANS ABOARD (IBC - REPORTED)',
  '30 IRGC: 3 TANKERS HIT MINES - CLAIMS MINES LEAVING HORMUZ (IBC - CLAIM)',
  "31 US: ISOLATING IRAN 'WORKING' - TREASURY (BRIEFS - OFFICIAL)",
  '32 NIGERIA BANDITS KILL 40+ - HUNDREDS MISSING (BRIEFS - REPORTED)',
  '33 PAKISTAN: 16 NARCOTICS AGENTS KILLED - ARMED ASSAULT (BRIEFS - REPORTED)',
  '34 US SEEKS SUDAN CEASEFIRE - RUBIO PUSHES TRUCE (BRIEFS - REPORTED)',
  '35 AN-26 CRASHES IN EAST LIBYA - PLANE DOWN, HAFTAR-BACKED (BRIEFS - REPORTED)',
  '36 S AFRICA PROBES FUNERAL FRAUD - PROBE OPENED (BUSINESSDAY - REPORTED)',
  '37 PARAGUAY CHARGES EX-FIRST LADY - CHARGES FILED (BUSINESSDAY - REPORTED)',
  '39 JERUSALEM BAGEL WINS UNESCO NOD - HERITAGE, NO OBJECTION (BRIEFS - OFFICIAL)',
  '40 HUANG FACES SENATE TODAY - NVIDIA CEO TESTIFIES 10:00 ET (SENATE - OFFICIAL)',
  '41 NVIDIA LAWYER CONTRADICTED HUANG - 9-HOUR INTERVIEW (AL JAZEERA - REPORTED)',
  '42 OPENAI REVERSES CURSOR CUTOFF - SPACEX DEAL (TECHCRUNCH - CONFIRMED)',
  "43 ARM CHIEF'S MEGA PAY DEAL - HAAS PACKAGE WORTH MILLIONS (FT - REPORTED)",
  '44 SUPREME COURT TO HEAR GUN-BAN CASES - BANS LISTED (BRIEFS - REPORTED)',
  '47 PACIFIC DROUGHT DEEPENS - EL NINO PUSHES ISLANDS TO LIMIT (BRIEFS - REPORTED)',
];
// THE DAY IN NUMBERS: [number, label]
const NUMBERS = [
  ['25', 'KYIV DEAD'], ['9', 'KIM KEON HEE'], ['4', 'HURT RIYADH'],
  ['3,200', 'CLIPPER KM'], ['77,000', 'UK MIGRATION'], ['16P', 'PETROL FALL'],
  ['24%', 'RUS PETROL'], ['94%', 'FED ODDS'], ['45', 'DONCIC PTS'], ['6', 'W BANK'],
];
// UTC timeline: [time, label, x]
const TIMELINE = [
  ['02:00', 'RIYADH INTERCEPT', 150],
  ['03:15', 'SEOUL RULING', 400],
  ['10:00 ET', 'HUANG HEARING', 640],
  ['20:14 UTC', 'CLIPPER FLYBY', 880],
];
// DATE CHECK — discarded as other days' news (red box, named + dated)
const DATECHECK = [
  'BUFFETT DIES AT 96 - TUE 1 DEC',
  'MAURITANIA BOAT, 224 DEAD - TUE 1 DEC',
  'UN LEBANON WAR-CRIMES REPORT - TUE 1 DEC',
  'NOVEMBER PASSES 2C - WED 2 DEC',
  'EPSTEIN FILES ACT II - WED 2 DEC',
  'CHINA SPACE-WEAPON TEST - 1-2 DEC',
  'ESTONIA SHUTS RUSSIA BORDER - 2 DEC',
];
// Map pins: [story num, lon, lat]
const PINS = [
  [1, 30.5, 50.4], [3, 46.7, 24.7], [9, -0.1, 51.5], [20, 116.4, 39.9],
  [21, 127.0, 37.5], [26, 35.2, 31.9], [32, 7.5, 9.1], [40, -77.0, 38.9],
];

function drawTextMax(x, y, s, sc, c, maxW) {
  const maxChars = Math.floor(maxW / (6 * sc));
  const t = s.length > maxChars ? s.slice(0, maxChars - 1) + '-' : s;
  drawText(x, y, t, sc, c);
}
function badgeColor(b) {
  if (b === 'CLAIM') return RED;
  if (b === 'OFFICIAL') return BLUE;
  return INK;
}

// ---------- layout ----------
function drawMasthead() {
  drawText(14, 14, 'VOL. 1 - NO. 337', 1, GREY);
  drawText(W - 14 - textW('PRICE: FREE', 1), 14, 'PRICE: FREE', 1, GREY);
  drawTextC(512, 8, 'THE WORLD IN ONE DAY', 6, INK);
  hline(14, 58, 996, INK, 2);
  hline(14, 62, 996, INK, 1);
  drawTextC(512, 68, 'THURSDAY 3 DECEMBER 2026', 5, RED);
  drawTextC(512, 106, '44 DATED STORIES - 11 REGIONS - EVERY STORY SOURCED AND STATUS-CHECKED', 1, INK);
  hline(14, 120, 996, INK, 3);
}

function drawHeroes() {
  // H1 double-wide: Kyiv
  drawKyiv(14, 128, 606, 168);
  rect(14, 128, 606, 240, INK, 2);
  drawText(620 - textW('BBC - AFP - REUTERS - CONFIRMED', 1), 134, 'BBC - AFP - REUTERS - CONFIRMED', 1, WHITE);
  drawText(24, 302, 'KYIV COUNTS 25 DEAD', 4, INK);
  drawText(24, 334, 'TOLL RISES ACROSS UKRAINE: 10 IN KYIV,', 2, INK);
  drawText(24, 350, '6 AT KHARKIV BUS STATION - EMBASSY HIT', 2, GREY);
  // H2: Clipper
  drawClipper(632, 128, 378, 64);
  rect(632, 128, 378, 112, INK, 2);
  drawText(640, 196, 'CLIPPER FLIES BY EARTH', 2, INK);
  drawText(640, 212, 'TONIGHT - 20:14 UTC', 2, INK);
  drawText(640, 230, '3,200 KM WEST OF AFRICA - NASA - OFFICIAL', 1, GREY);
  // H3: Riyadh
  drawRiyadh(632, 248, 378, 64);
  rect(632, 248, 378, 120, INK, 2);
  drawText(640, 316, 'HOUTHI DEBRIS HITS', 2, INK);
  drawText(640, 334, 'RIYADH TOWER - 4 HURT', 2, INK);
  drawText(640, 352, '2 SAUDIS, 2 EGYPTIANS HURT - AL ARABIYA - CONFIRMED', 1, GREY);
}

function drawNumbers() {
  const cellW = 90;
  // title cell (red)
  fillRect(14, 376, cellW, 44, RED);
  drawTextC(14 + cellW / 2, 384, 'THE DAY', 1, WHITE);
  drawTextC(14 + cellW / 2, 394, 'IN', 1, WHITE);
  drawTextC(14 + cellW / 2, 404, 'NUMBERS', 1, WHITE);
  NUMBERS.forEach(([num, label], i) => {
    const x = 14 + (i + 1) * cellW;
    if (i % 2 === 0) fillRect(x, 376, cellW, 44, CREAM);
    drawTextC(x + cellW / 2, 382, num, 2, RED);
    drawTextC(x + cellW / 2, 402, label, 1, INK);
  });
  rect(14, 376, 996, 44, INK, 1);
}

function drawGrid() {
  drawText(14, 428, 'THE DAY IN STORIES', 2, RED);
  drawText(250, 431, 'UKRAINE - EUROPE - ASIA - MIDDLE EAST - AFRICA - US - TECH - MARKETS - CLIMATE - CULTURE - SPORT', 1, GREY);
  const cols = 4, cw = 243, ch = 54, gx = 14, gy = 446;
  GRID.forEach(([n, l1, l2, fact, src, badge], i) => {
    const col = i % cols, row = Math.floor(i / cols);
    const x = gx + col * (cw + 8), y = gy + row * (ch + 2);
    rect(x, y, cw, ch, RULE, 1);
    fillRect(x + 4, y + 4, 26, 16, RED);
    drawTextC(x + 17, y + 6, String(n), 2, WHITE);
    drawText(x + 34, y + 4, l1, 2, INK);
    drawText(x + 4, y + 22, l2, 2, INK);
    drawTextMax(x + 4, y + 40, fact, 1, GREY, cw - 8);
    const meta = src + ' - ';
    const mx = drawText(x + 4, y + 48, meta, 1, GREY);
    drawText(mx, y + 48, badge, 1, badgeColor(badge));
  });
}

function drawAlso() {
  drawText(14, 730, 'ALSO ON THURSDAY', 2, RED);
  drawText(250, 733, 'MIDDLE EAST - AFRICA - US - TECH - MARKETS - CLIMATE', 1, GREY);
  ALSO.forEach((line, i) => {
    const col = i < 11 ? 0 : 1;
    const row = i % 11;
    const x = col === 0 ? 14 : 508;
    drawTextMax(x, 744 + row * 9, line, 1, INK, 488);
  });
}

function drawTimeline() {
  drawText(14, 846, 'TIMELINE (UTC)', 1, RED);
  hline(30, 858, 964, INK, 2);
  for (const [time, label, tx] of TIMELINE) {
    disc(tx, 858, 5, RED);
    drawTextC(tx, 846, time, 1, INK);
    drawTextC(tx, 866, label, 1, GREY);
  }
}

function drawMapAndCheck() {
  // Map (left)
  drawText(14, 876, 'THE WORLD - WHERE IT HAPPENED', 2, INK);
  drawMap(14, 890, 7, 3);
  for (const [num, lon, lat] of PINS) drawPin(14, 890, 7, 3, lon, lat, num);
  drawText(14, 984, 'PINS: 1 KYIV - 3 RIYADH - 9 LONDON - 20 BEIJING - 21 SEOUL', 1, GREY);
  drawText(14, 992, '26 W BANK - 32 NIGERIA - 40 WASHINGTON', 1, GREY);
  // DATE CHECK (right, red box)
  rect(522, 876, 488, 118, RED, 2);
  fillRect(524, 878, 484, 18, RED);
  drawTextC(766, 882, "DATE CHECK - NOT TODAY'S NEWS", 2, WHITE);
  DATECHECK.forEach((line, i) => {
    drawText(534, 900 + i * 12, 'X', 1, RED);
    drawText(546, 900 + i * 12, line, 1, INK);
  });
}

function drawFooter() {
  drawText(14, 1000, 'SOURCES: BBC - REUTERS - AP - AFP - AL JAZEERA - NASA - FT - CITY AM - KOREA JOONGANG DAILY - SENATE', 1, GREY);
  drawText(14, 1008, 'HOW SURE: OFFICIAL = PRIMARY SOURCE - CONFIRMED = 2+ OUTLETS - REPORTED = 1 OUTLET - CLAIM = SINGLE-SOURCE ALLEGATION', 1, GREY);
}

function main() {
  fillRect(0, 0, W, H, PAPER);
  drawMasthead();
  drawHeroes();
  drawNumbers();
  drawGrid();
  drawAlso();
  drawTimeline();
  drawMapAndCheck();
  drawFooter();
  const outDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';
  mkdirSync(outDir, { recursive: true });
  writeFileSync(join(outDir, 'entry.png'), encodePNG());
}
main();
