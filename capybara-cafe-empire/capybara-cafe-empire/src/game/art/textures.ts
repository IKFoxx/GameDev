import Phaser from 'phaser';
import { FUR_COLORS } from '../data/content';

/**
 * All art in this build is original and generated procedurally at boot (no external image files).
 * Proportions: small characters are 56×48 px, tiles are 48×40 px (three-quarter top-down).
 */
export const TW = 48;
export const TH = 40;

export const PALETTE = {
  cream: 0xfbf3e2,
  creamDark: 0xefdfc0,
  bark: 0x4a2e1c,
  brown: 0x8a5a33,
  wood: 0xb98352,
  woodDark: 0x9a6a3f,
  woodLight: 0xd2a26f,
  sage: 0xa8bf8f,
  sageDark: 0x5e7b52,
  sageLight: 0xcfdcbf,
  yuzu: 0xf2a65a,
  yuzuDark: 0xd9823a,
  sky: 0xcfe6ee,
  blossom: 0xf4c6c2,
  lilac: 0xd9cdea,
  butter: 0xf7e3a1,
  water: 0x9fcfd6,
};

export function shade(color: number, f: number): number {
  const r = Math.min(255, Math.max(0, Math.round(((color >> 16) & 255) * f)));
  const g = Math.min(255, Math.max(0, Math.round(((color >> 8) & 255) * f)));
  const b = Math.min(255, Math.max(0, Math.round((color & 255) * f)));
  return (r << 16) | (g << 8) | b;
}

type G = Phaser.GameObjects.Graphics;

function make(scene: Phaser.Scene, key: string, w: number, h: number, draw: (g: G) => void): void {
  if (scene.textures.exists(key)) return;
  const g = scene.make.graphics({ x: 0, y: 0 }, false);
  draw(g);
  g.generateTexture(key, w, h);
  g.destroy();
}

/** Small capybara, facing right, feet at the bottom. Used for customers and staff. */
function drawSmallCapybara(g: G, fur: number): void {
  const dark = shade(fur, 0.72);
  const light = shade(fur, 1.18);
  // shadow
  g.fillStyle(0x000000, 0.12).fillEllipse(28, 45, 40, 6);
  // legs
  g.fillStyle(dark);
  for (const x of [12, 20, 32, 40]) g.fillRoundedRect(x, 36, 6, 10, 3);
  // body
  g.fillStyle(fur).fillEllipse(26, 30, 42, 26);
  g.fillStyle(light, 0.6).fillEllipse(24, 36, 26, 10);
  // head
  g.fillStyle(fur).fillRoundedRect(34, 9, 20, 22, 9);
  g.fillStyle(dark).fillRoundedRect(44, 15, 11, 14, 5);
  // ear
  g.fillStyle(dark).fillCircle(37, 9, 4);
  // eye + highlight
  g.fillStyle(PALETTE.bark).fillCircle(44, 15, 2.2);
  g.fillStyle(0xffffff).fillCircle(44.7, 14.3, 0.8);
  // nose
  g.fillStyle(PALETTE.bark).fillEllipse(53, 17, 3, 4);
  // cheek
  g.fillStyle(PALETTE.blossom, 0.7).fillCircle(41, 22, 2.5);
}

export function generateTextures(scene: Phaser.Scene): void {
  FUR_COLORS.forEach((fur, i) => make(scene, `capy-${i}`, 56, 48, (g) => drawSmallCapybara(g, fur)));
  // staff use the classic brown with role outfits layered on top
  make(scene, 'capy-staff', 56, 48, (g) => drawSmallCapybara(g, 0x9b6a40));
  make(scene, 'capy-owner', 56, 48, (g) => drawSmallCapybara(g, 0xa8703f));

  /* ---------------- accessories (positioned over the head; textures are 56×48 to share the origin) */
  make(scene, 'acc-beret', 56, 48, (g) => {
    g.fillStyle(PALETTE.lilac).fillEllipse(43, 8, 20, 8);
    g.fillStyle(shade(PALETTE.lilac, 0.8)).fillCircle(43, 4, 2);
  });
  make(scene, 'acc-scarf', 56, 48, (g) => {
    g.fillStyle(PALETTE.blossom).fillRoundedRect(33, 27, 18, 6, 3);
    g.fillStyle(shade(PALETTE.blossom, 0.85)).fillRoundedRect(35, 30, 5, 10, 2);
  });
  make(scene, 'acc-glasses', 56, 48, (g) => {
    g.lineStyle(1.6, PALETTE.bark).strokeCircle(44, 15, 4).lineBetween(48, 15, 51, 15);
  });
  make(scene, 'acc-chefhat', 56, 48, (g) => {
    g.fillStyle(0xffffff).fillRoundedRect(36, 4, 16, 7, 2);
    g.fillCircle(39, 3, 5).fillCircle(45, 1, 6).fillCircle(50, 3, 5);
    g.lineStyle(1, PALETTE.creamDark).strokeRoundedRect(36, 4, 16, 7, 2);
  });
  make(scene, 'acc-bowtie', 56, 48, (g) => {
    g.fillStyle(PALETTE.bark).fillTriangle(38, 26, 38, 34, 43, 30).fillTriangle(48, 26, 48, 34, 43, 30);
    g.fillStyle(0xffffff, 0.9).fillRoundedRect(14, 22, 22, 4, 2);
  });
  make(scene, 'acc-apron', 56, 48, (g) => {
    g.fillStyle(PALETTE.sageDark).fillRoundedRect(28, 24, 18, 16, 4);
    g.fillStyle(PALETTE.sageLight).fillRect(33, 30, 8, 3);
  });
  make(scene, 'acc-manager', 56, 48, (g) => {
    g.fillStyle(PALETTE.brown).fillRoundedRect(36, 4, 17, 4, 2).fillRoundedRect(39, -2, 11, 8, 2);
    g.fillStyle(PALETTE.yuzu).fillRect(39, 3, 11, 2);
    g.fillStyle(PALETTE.sky).fillTriangle(41, 27, 46, 27, 43.5, 38);
  });
  make(scene, 'acc-yuzu', 56, 48, (g) => {
    g.fillStyle(PALETTE.yuzu).fillCircle(42, 4, 5);
    g.fillStyle(PALETTE.sageDark).fillEllipse(45, -1, 6, 3);
  });

  /* ---------------- tiles and furniture */
  make(scene, 'floor-wood', TW, TH, (g) => {
    g.fillStyle(PALETTE.woodLight).fillRect(0, 0, TW, TH);
    g.fillStyle(shade(PALETTE.woodLight, 0.94)).fillRect(0, 0, TW, TH / 2);
    g.lineStyle(1, shade(PALETTE.woodLight, 0.82)).lineBetween(0, TH / 2, TW, TH / 2).lineBetween(TW * 0.62, 0, TW * 0.62, TH / 2).lineBetween(TW * 0.25, TH / 2, TW * 0.25, TH);
  });
  make(scene, 'floor-kitchen', TW, TH, (g) => {
    g.fillStyle(PALETTE.cream).fillRect(0, 0, TW, TH);
    g.fillStyle(PALETTE.sageLight).fillRect(0, 0, TW / 2, TH / 2).fillRect(TW / 2, TH / 2, TW / 2, TH / 2);
  });
  make(scene, 'counter', TW, TH + 20, (g) => {
    g.fillStyle(PALETTE.woodDark).fillRect(0, 14, TW, TH + 6);
    g.fillStyle(PALETTE.cream).fillRect(0, 6, TW, 12);
    g.fillStyle(shade(PALETTE.cream, 0.9)).fillRect(0, 16, TW, 3);
    g.lineStyle(1, shade(PALETTE.woodDark, 0.8)).lineBetween(TW / 2, 22, TW / 2, TH + 18);
  });
  make(scene, 'pass', TW, TH + 20, (g) => {
    g.fillStyle(PALETTE.woodDark).fillRect(0, 14, TW, TH + 6);
    g.fillStyle(PALETTE.butter).fillRect(0, 6, TW, 12);
    g.fillStyle(PALETTE.yuzuDark).fillEllipse(38, 7, 10, 7);
    g.fillStyle(PALETTE.bark).fillCircle(38, 3, 1.5);
  });
  make(scene, 'oven', TW, TH + 30, (g) => {
    g.fillStyle(0xc4775a).fillRoundedRect(2, 12, TW - 4, TH + 16, { tl: 20, tr: 20, bl: 2, br: 2 });
    g.lineStyle(1, shade(0xc4775a, 0.8));
    for (let y = 22; y < TH + 26; y += 8) g.lineBetween(4, y, TW - 4, y);
    g.fillStyle(PALETTE.bark).fillRoundedRect(12, 32, 24, 18, { tl: 10, tr: 10, bl: 0, br: 0 });
    g.fillStyle(PALETTE.yuzu, 0.85).fillEllipse(24, 46, 16, 7);
  });
  make(scene, 'drinks', TW, TH + 30, (g) => {
    g.fillStyle(PALETTE.sageDark).fillRoundedRect(2, 26, TW - 4, TH + 2, 3);
    g.fillStyle(PALETTE.cream).fillRect(0, 20, TW, 8);
    // coffee machine
    g.fillStyle(0x8c8c8c).fillRoundedRect(6, 2, 18, 20, 3);
    g.fillStyle(PALETTE.bark).fillRect(10, 14, 10, 3);
    // lemon basket
    g.fillStyle(PALETTE.woodDark).fillEllipse(36, 18, 16, 7);
    g.fillStyle(0xf4dc5a).fillCircle(32, 14, 4).fillCircle(39, 13, 4).fillCircle(36, 10, 4);
  });
  make(scene, 'table', TW, TH + 10, (g) => {
    g.fillStyle(0x000000, 0.12).fillEllipse(TW / 2, TH + 4, 40, 10);
    g.fillStyle(PALETTE.woodDark).fillRect(TW / 2 - 3, 18, 6, TH - 8);
    g.fillStyle(PALETTE.wood).fillEllipse(TW / 2, 16, 44, 22);
    g.fillStyle(shade(PALETTE.wood, 1.1)).fillEllipse(TW / 2, 14, 36, 14);
    g.fillStyle(PALETTE.sage).fillCircle(TW / 2, 12, 3);
  });
  make(scene, 'chair', TW, TH, (g) => {
    g.fillStyle(PALETTE.woodDark).fillRect(12, 20, 4, 16).fillRect(32, 20, 4, 16);
    g.fillStyle(PALETTE.wood).fillRoundedRect(8, 16, 32, 10, 4);
  });
  make(scene, 'cushion', TW, TH, (g) => {
    g.fillStyle(PALETTE.blossom).fillRoundedRect(10, 12, 28, 9, 5);
  });
  make(scene, 'plant', TW, TH + 30, (g) => {
    g.fillStyle(PALETTE.sageDark).fillEllipse(24, 22, 26, 30).fillEllipse(14, 30, 16, 20).fillEllipse(34, 28, 16, 22);
    g.fillStyle(PALETTE.sage).fillEllipse(26, 18, 14, 18).fillEllipse(16, 30, 8, 12);
    g.fillStyle(PALETTE.yuzu).fillRoundedRect(12, 42, 24, 22, { tl: 2, tr: 2, bl: 8, br: 8 });
    g.fillStyle(PALETTE.yuzuDark).fillRect(10, 40, 28, 5);
  });
  make(scene, 'doormat', TW, TH, (g) => {
    g.fillStyle(PALETTE.sageDark).fillRoundedRect(4, 10, TW - 8, TH - 14, 6);
    g.lineStyle(2, PALETTE.sageLight).strokeRoundedRect(8, 14, TW - 16, TH - 22, 4);
  });

  /* ---------------- phase 4 furniture */
  const tableTop = (key: string, top: number, rim: number, leg: number, extra?: (g: G) => void) =>
    make(scene, key, TW, TH + 10, (g) => {
      g.fillStyle(0x000000, 0.12).fillEllipse(TW / 2, TH + 4, 40, 10);
      g.fillStyle(leg).fillRect(TW / 2 - 3, 18, 6, TH - 8);
      g.fillStyle(rim).fillEllipse(TW / 2, 17, 44, 22);
      g.fillStyle(top).fillEllipse(TW / 2, 15, 40, 18);
      extra?.(g);
    });
  tableTop('table-bistro', 0xf1ede6, 0xc9c1b4, 0x3e3e3e, (g) => g.fillStyle(PALETTE.blossom).fillCircle(TW / 2, 12, 3));
  tableTop('table-nook', PALETTE.woodLight, PALETTE.wood, PALETTE.woodDark, (g) => {
    g.fillStyle(PALETTE.lilac).fillEllipse(8, TH, 14, 8).fillEllipse(TW - 8, TH, 14, 8);
  });
  tableTop('table-log', 0xc99a62, 0x7a5434, 0x6b4a2b, (g) => {
    g.lineStyle(1, 0x8a6440).strokeEllipse(TW / 2, 15, 26, 11).strokeEllipse(TW / 2, 15, 12, 5);
  });
  make(scene, 'table-mushroom', TW, TH + 10, (g) => {
    g.fillStyle(0x000000, 0.12).fillEllipse(TW / 2, TH + 4, 40, 10);
    g.fillStyle(0xf3e6cf).fillRoundedRect(TW / 2 - 6, 14, 12, TH - 6, 5);
    g.fillStyle(0xd9573e).fillEllipse(TW / 2, 14, 46, 22);
    g.fillStyle(0xffffff).fillCircle(14, 12, 3).fillCircle(28, 8, 3.5).fillCircle(36, 15, 2.5).fillCircle(20, 18, 2);
  });
  make(scene, 'espresso', TW, TH + 30, (g) => {
    g.fillStyle(0x3e4a56).fillRoundedRect(2, 26, TW - 4, TH + 2, 3);
    g.fillStyle(PALETTE.cream).fillRect(0, 20, TW, 8);
    g.fillStyle(0xc9ced4).fillRoundedRect(8, 0, 32, 22, 4);
    g.fillStyle(0x8a929b).fillRect(8, 6, 32, 3);
    g.fillStyle(PALETTE.bark).fillRect(14, 15, 6, 4).fillRect(28, 15, 6, 4);
    g.fillStyle(PALETTE.yuzu).fillCircle(24, 4, 2.5);
  });
  make(scene, 'stone-oven', TW, TH + 30, (g) => {
    g.fillStyle(0x8f8a80).fillRoundedRect(0, 8, TW, TH + 20, { tl: 22, tr: 22, bl: 2, br: 2 });
    g.fillStyle(0xa8a296);
    for (let y = 14; y < TH + 24; y += 9) for (let x = (y / 9) % 2 ? 2 : 8; x < TW - 6; x += 13) g.fillRoundedRect(x, y, 11, 7, 2);
    g.fillStyle(0x2b1d14).fillRoundedRect(10, 30, 28, 22, { tl: 12, tr: 12, bl: 0, br: 0 });
    g.fillStyle(0xf2a65a, 0.9).fillEllipse(24, 48, 20, 8);
    g.fillStyle(0xffd27a, 0.9).fillEllipse(24, 46, 10, 4);
  });
  const deco = (key: string, draw: (g: G) => void) => make(scene, key, TW, TH + 30, draw);
  deco('lemon-tree', (g) => {
    g.fillStyle(PALETTE.woodDark).fillRect(22, 26, 4, 22);
    g.fillStyle(PALETTE.sageDark).fillCircle(24, 18, 16);
    g.fillStyle(PALETTE.sage).fillCircle(19, 14, 8);
    g.fillStyle(0xf4dc5a).fillCircle(16, 22, 3.5).fillCircle(30, 12, 3.5).fillCircle(31, 24, 3.5);
    g.fillStyle(0xffffff).fillRoundedRect(12, 44, 24, 22, { tl: 2, tr: 2, bl: 8, br: 8 });
    g.fillStyle(PALETTE.sky).fillRect(12, 50, 24, 4);
  });
  deco('bookshelf', (g) => {
    g.fillStyle(PALETTE.woodDark).fillRect(6, 4, 36, 64);
    g.fillStyle(PALETTE.wood).fillRect(9, 7, 30, 58);
    const colors = [0xc0392b, PALETTE.sageDark, PALETTE.yuzu, 0x5d7fa3, PALETTE.lilac, PALETTE.blossom];
    for (const y of [9, 29, 49]) {
      g.fillStyle(PALETTE.woodDark).fillRect(9, y + 17, 30, 3);
      for (let i = 0; i < 6; i++) g.fillStyle(colors[(i + y) % colors.length]).fillRect(10 + i * 5, y + 2 + (i % 2) * 2, 4, 15 - (i % 2) * 2);
    }
  });
  deco('fountain', (g) => {
    g.fillStyle(0xb9ad98).fillEllipse(24, 56, 44, 18);
    g.fillStyle(PALETTE.water).fillEllipse(24, 54, 36, 12);
    g.fillStyle(0xa89c86).fillRect(20, 26, 8, 28);
    g.fillStyle(0xb9ad98).fillEllipse(24, 28, 22, 8);
    g.fillStyle(0xc9eaee).fillEllipse(24, 18, 6, 14).fillCircle(16, 30, 2).fillCircle(32, 30, 2);
  });
  deco('lantern', (g) => {
    g.fillStyle(0x3e3e3e).fillRect(22, 30, 4, 34).fillRect(16, 62, 16, 4);
    g.fillStyle(0xfff1a8, 0.35).fillCircle(24, 22, 16);
    g.fillStyle(0x3e3e3e).fillRoundedRect(15, 10, 18, 24, 3);
    g.fillStyle(0xffd27a).fillRoundedRect(18, 13, 12, 18, 2);
    g.fillStyle(0x3e3e3e).fillTriangle(13, 11, 35, 11, 24, 3);
  });
  deco('fern-stump', (g) => {
    g.fillStyle(0x7a5434).fillRoundedRect(10, 40, 28, 24, 6);
    g.fillStyle(0xc99a62).fillEllipse(24, 41, 28, 10);
    g.fillStyle(PALETTE.sageDark);
    for (let i = -2; i <= 2; i++) g.fillEllipse(24 + i * 7, 28 - Math.abs(i) * 2, 8, 26);
    g.fillStyle(PALETTE.sage).fillEllipse(24, 24, 6, 20);
  });
  deco('firewood', (g) => {
    for (const [x, y] of [[10, 56], [24, 56], [38, 56], [17, 44], [31, 44], [24, 32]]) {
      g.fillStyle(0x7a5434).fillCircle(x, y, 7);
      g.fillStyle(0xc99a62).fillCircle(x, y, 5);
      g.lineStyle(1, 0x8a6440).strokeCircle(x, y, 2.5);
    }
  });
  const rug = (key: string, base: number, edge: number) =>
    make(scene, key, TW * 2, TH, (g) => {
      g.fillStyle(base).fillRoundedRect(4, 6, TW * 2 - 8, TH - 10, 10);
      g.lineStyle(3, edge).strokeRoundedRect(9, 10, TW * 2 - 18, TH - 18, 7);
    });
  rug('rug-sage', PALETTE.sage, PALETTE.sageLight);
  rug('rug-blossom', PALETTE.blossom, 0xffffff);
  rug('rug-moss', 0x6f8f4e, 0x9fbf7a);
  const wall = (key: string, draw: (g: G) => void) => make(scene, key, TW, 44, draw);
  wall('painting-river', (g) => {
    g.fillStyle(PALETTE.woodDark).fillRect(4, 4, 40, 32);
    g.fillStyle(0xf7c27e).fillRect(7, 7, 34, 14);
    g.fillStyle(PALETTE.water).fillRect(7, 21, 34, 12);
    g.fillStyle(PALETTE.brown).fillEllipse(24, 22, 16, 7).fillCircle(31, 19, 3.5);
  });
  wall('wall-clock', (g) => {
    g.fillStyle(PALETTE.woodDark).fillTriangle(6, 14, 42, 14, 24, 2);
    g.fillStyle(PALETTE.wood).fillRect(10, 14, 28, 26);
    g.fillStyle(PALETTE.cream).fillCircle(24, 25, 9);
    g.lineStyle(2, PALETTE.bark).lineBetween(24, 25, 24, 19).lineBetween(24, 25, 28, 27);
  });
  wall('menu-board', (g) => {
    g.fillStyle(PALETTE.woodDark).fillRect(3, 3, 42, 36);
    g.fillStyle(0x2f3b33).fillRect(6, 6, 36, 30);
    g.lineStyle(1.5, 0xf4f1ea, 0.85);
    for (const y of [12, 18, 24, 30]) g.lineBetween(10, y, 10 + 14 + (y % 7) * 2, y);
    g.fillStyle(0xf4f1ea).fillCircle(36, 12, 1.5).fillCircle(36, 18, 1.5);
  });
  wall('wall-plates', (g) => {
    const colors = [PALETTE.sky, PALETTE.blossom, PALETTE.butter];
    colors.forEach((c, i) => {
      g.fillStyle(0xffffff).fillCircle(10 + i * 14, 20, 7);
      g.fillStyle(c).fillCircle(10 + i * 14, 20, 4.5);
    });
  });
  wall('pinecone-shelf', (g) => {
    g.fillStyle(PALETTE.woodDark).fillRect(2, 30, 44, 5);
    g.fillStyle(0x7a5434).fillEllipse(10, 24, 9, 12).fillEllipse(19, 25, 8, 10);
    g.fillStyle(0xf2c230, 0.9).fillRoundedRect(26, 16, 9, 14, 2);
    g.fillStyle(0x8a7a6a).fillEllipse(41, 22, 9, 14);
    g.fillStyle(0xfff4cf).fillCircle(39, 19, 1.5).fillCircle(43, 19, 1.5);
  });
  // forest theme tiles and guest accessories
  make(scene, 'floor-forest', TW, TH, (g) => {
    g.fillStyle(0x9a7048).fillRect(0, 0, TW, TH);
    g.fillStyle(0x8e6640).fillRect(0, TH / 2, TW, TH / 2);
    g.lineStyle(1, 0x6f4d2e).lineBetween(0, TH / 2, TW, TH / 2).lineBetween(TW * 0.4, 0, TW * 0.4, TH / 2).lineBetween(TW * 0.8, TH / 2, TW * 0.8, TH);
    g.fillStyle(0x6f4d2e).fillCircle(TW * 0.2, TH * 0.25, 1.2);
  });
  make(scene, 'floor-stone', TW, TH, (g) => {
    g.fillStyle(0xcdc6b6).fillRect(0, 0, TW, TH);
    g.fillStyle(0xbdb5a3).fillRoundedRect(2, 2, TW / 2 - 3, TH / 2 - 3, 4).fillRoundedRect(TW / 2 + 1, TH / 2 + 1, TW / 2 - 3, TH / 2 - 3, 4);
  });
  make(scene, 'acc-mushroom', 56, 48, (g) => {
    g.fillStyle(0xd9573e).fillEllipse(44, 6, 22, 10);
    g.fillStyle(0xffffff).fillCircle(39, 5, 1.8).fillCircle(47, 3, 2).fillCircle(50, 7, 1.5);
  });
  make(scene, 'acc-leaf', 56, 48, (g) => {
    g.fillStyle(0x6fae5a).fillEllipse(40, 4, 8, 16);
    g.lineStyle(1, PALETTE.sageDark).lineBetween(40, -3, 40, 11);
  });

  /* ---------------- recipe icons (28×28) */
  const icon = (key: string, draw: (g: G) => void) => make(scene, key, 28, 28, draw);
  icon('icon-lemonade', (g) => {
    g.fillStyle(0xffffff, 0.7).fillRoundedRect(7, 6, 14, 20, 3);
    g.fillStyle(0xf7e06a).fillRoundedRect(8, 11, 12, 14, 2);
    g.fillStyle(0xf4dc5a).fillCircle(20, 7, 5);
    g.fillStyle(0xfff6b0).fillCircle(20, 7, 3);
  });
  icon('icon-coffee', (g) => {
    g.fillStyle(PALETTE.creamDark).fillEllipse(13, 24, 24, 5);
    g.lineStyle(3, PALETTE.yuzuDark).strokeCircle(21, 15, 4);
    g.fillStyle(PALETTE.yuzuDark).fillRoundedRect(4, 8, 16, 15, { tl: 1, tr: 1, bl: 6, br: 6 });
    g.fillStyle(0x5a3520).fillEllipse(12, 9, 14, 4);
    g.fillStyle(0xffffff, 0.8).fillEllipse(12, 9, 6, 1.6);
  });
  icon('icon-muffin', (g) => {
    g.fillStyle(PALETTE.yuzu).fillRoundedRect(7, 14, 14, 11, { tl: 0, tr: 0, bl: 3, br: 3 });
    g.fillStyle(0xc68a52).fillEllipse(14, 12, 20, 12);
    g.fillStyle(0x6a4c9c).fillCircle(10, 10, 1.6).fillCircle(16, 9, 1.6).fillCircle(13, 13, 1.6).fillCircle(19, 12, 1.4);
  });
  icon('icon-pancakes', (g) => {
    g.fillStyle(0xd9a05b);
    for (const y of [20, 16, 12]) g.fillEllipse(14, y, 22, 7);
    g.fillStyle(0x9b5a1d, 0.85).fillEllipse(14, 10, 14, 4);
    g.fillStyle(PALETTE.butter).fillRect(11, 6, 6, 4);
  });
  icon('icon-soup', (g) => {
    g.fillStyle(0xffffff).fillEllipse(14, 16, 24, 16);
    g.fillStyle(0xd9573e).fillEllipse(14, 13, 20, 8);
    g.fillStyle(PALETTE.sageDark).fillCircle(11, 12, 1.5).fillCircle(17, 13, 1.5);
  });
  icon('icon-matcha', (g) => {
    g.fillStyle(0xffffff, 0.8).fillRoundedRect(7, 6, 14, 20, 3);
    g.fillStyle(0x9cc26e).fillRoundedRect(8, 10, 12, 15, 2);
    g.fillStyle(0xffffff).fillEllipse(14, 11, 10, 3);
  });
  icon('icon-waffle', (g) => {
    g.fillStyle(0xe0a94e).fillRoundedRect(4, 6, 20, 17, 4);
    g.lineStyle(1.2, 0xb07a2b);
    for (let i = 9; i < 24; i += 5) g.lineBetween(i, 6, i, 23).lineBetween(4, i - 1, 24, i - 1);
    g.fillStyle(PALETTE.blossom).fillCircle(18, 9, 3);
  });
  icon('icon-cake', (g) => {
    g.fillStyle(0xe3a15c).fillRect(5, 12, 18, 12);
    g.fillStyle(0xfdf3e0).fillRect(5, 10, 18, 4).fillRect(5, 17, 18, 2);
    g.fillStyle(PALETTE.yuzu).fillTriangle(14, 4, 12, 10, 16, 10);
    g.fillStyle(PALETTE.sageDark).fillEllipse(14, 4, 5, 2);
  });

  icon('icon-yuzu-soda', (g) => {
    g.fillStyle(0xffffff, 0.75).fillRoundedRect(8, 5, 12, 21, 3);
    g.fillStyle(0xf7c27e).fillRoundedRect(9, 10, 10, 15, 2);
    g.fillStyle(0xffffff).fillCircle(12, 15, 1.2).fillCircle(15, 19, 1).fillCircle(13, 22, 1.2);
    g.fillStyle(PALETTE.yuzu).fillCircle(20, 7, 4.5);
    g.fillStyle(PALETTE.sageDark).fillEllipse(22, 3, 5, 2);
  });
  icon('icon-tea', (g) => {
    g.fillStyle(PALETTE.sageLight).fillRoundedRect(5, 10, 16, 13, { tl: 0, tr: 0, bl: 6, br: 6 });
    g.lineStyle(2.5, PALETTE.sageLight).strokeCircle(22, 15, 3.5);
    g.fillStyle(0xc98d3a).fillEllipse(13, 11, 14, 4);
    g.fillStyle(PALETTE.sageDark).fillEllipse(9, 6, 3, 8).fillEllipse(14, 5, 3, 8);
  });
  icon('icon-roll', (g) => {
    g.fillStyle(0xd9a05b).fillCircle(14, 15, 10);
    g.lineStyle(2, 0x9b5a1d).beginPath().arc(14, 15, 6, 0, Math.PI * 1.6).strokePath().beginPath().arc(14, 15, 3, 0, Math.PI * 1.5).strokePath();
    g.fillStyle(0xffffff, 0.85).fillEllipse(10, 9, 8, 3);
  });
  icon('icon-hazelnut', (g) => {
    g.fillStyle(0xffffff, 0.8).fillRoundedRect(7, 6, 14, 20, 3);
    g.fillStyle(0xb07a4a).fillRoundedRect(8, 11, 12, 14, 2);
    g.fillStyle(0xf3e6cf).fillEllipse(14, 11, 12, 4);
    g.fillStyle(0x8a5a33).fillCircle(21, 6, 4);
    g.fillStyle(0x6e4a2e).fillEllipse(21, 3, 6, 3);
  });
  icon('icon-bread', (g) => {
    g.fillStyle(0xb9773e).fillEllipse(14, 16, 24, 14);
    g.fillStyle(0xd9a05b).fillEllipse(14, 14, 20, 10);
    g.lineStyle(1.5, 0x8a5a33).lineBetween(8, 12, 11, 16).lineBetween(13, 11, 16, 15).lineBetween(18, 11, 21, 15);
  });
  icon('icon-pie', (g) => {
    g.fillStyle(0xc68a52).fillEllipse(14, 17, 24, 12);
    g.fillStyle(0xe0a94e).fillEllipse(14, 14, 22, 10);
    g.lineStyle(1.5, 0xb07a2b).lineBetween(6, 14, 22, 14).lineBetween(14, 9, 14, 19);
    g.fillStyle(0x8a6a4a).fillCircle(10, 12, 1.5).fillCircle(18, 16, 1.5);
  });
  icon('icon-tart', (g) => {
    g.fillStyle(0xd9a05b).fillEllipse(14, 17, 24, 11);
    g.fillStyle(0x4a2550).fillEllipse(14, 14, 18, 8);
    g.fillStyle(0x6a3d7a).fillCircle(10, 13, 2).fillCircle(15, 12, 2).fillCircle(18, 15, 2).fillCircle(13, 16, 2);
    g.fillStyle(PALETTE.sageDark).fillEllipse(19, 9, 5, 2);
  });
  icon('icon-chestnut-cake', (g) => {
    g.fillStyle(0x6e4a2e).fillRect(5, 12, 18, 12);
    g.fillStyle(0xd9b98a).fillRect(5, 15, 18, 2).fillRect(5, 20, 18, 2);
    g.fillStyle(0xf3e6cf).fillRect(5, 9, 18, 4);
    g.fillStyle(0x8a5a33).fillCircle(14, 6, 3.5);
  });
  /* ---------------- currency + status icons */
  make(scene, 'coin', 20, 20, (g) => {
    g.fillStyle(0xd9a52b).fillCircle(10, 10, 9);
    g.fillStyle(0xf7cf4a).fillCircle(10, 9, 7.5);
    g.fillStyle(0xfff1a8).fillCircle(7.5, 6.5, 2);
    g.lineStyle(1.5, 0xd9a52b).strokeCircle(10, 9, 4.5);
  });
  make(scene, 'acorn', 20, 22, (g) => {
    g.fillStyle(0xd9a52b).fillEllipse(10, 14, 12, 14);
    g.fillStyle(0x8a5a33).fillEllipse(10, 7, 15, 7);
    g.fillStyle(0x6e4a2e).fillRect(9, 1, 2, 4);
  });
  make(scene, 'sparkle', 12, 12, (g) => {
    g.fillStyle(0xffffff).fillTriangle(6, 0, 4, 6, 8, 6).fillTriangle(6, 12, 4, 6, 8, 6).fillTriangle(0, 6, 6, 4, 6, 8).fillTriangle(12, 6, 6, 4, 6, 8);
  });
  make(scene, 'steam', 16, 16, (g) => {
    g.fillStyle(0xffffff, 0.8).fillCircle(8, 8, 7);
  });
  make(scene, 'bubble', 40, 38, (g) => {
    g.fillStyle(0xffffff).fillRoundedRect(1, 1, 38, 30, 10).fillTriangle(14, 30, 22, 30, 16, 37);
    g.lineStyle(1.5, PALETTE.bark, 0.6).strokeRoundedRect(1, 1, 38, 30, 10);
  });
  // moods: different SHAPES, not just colours (colour-independent cue)
  make(scene, 'mood-happy', 18, 18, (g) => {
    g.fillStyle(0xe66b7a).fillCircle(5.5, 6, 4.5).fillCircle(12.5, 6, 4.5).fillTriangle(1.2, 8, 16.8, 8, 9, 16);
  });
  make(scene, 'mood-neutral', 18, 18, (g) => {
    g.fillStyle(0x8c7a6a).fillCircle(3, 9, 2.2).fillCircle(9, 9, 2.2).fillCircle(15, 9, 2.2);
  });
  make(scene, 'mood-unhappy', 18, 18, (g) => {
    g.fillStyle(0xc0392b).fillRoundedRect(7, 1, 4, 11, 2).fillCircle(9, 15.5, 2.2);
  });
  make(scene, 'tray', 30, 10, (g) => {
    g.fillStyle(0xc9c3b6).fillEllipse(15, 5, 28, 8);
    g.fillStyle(0xe8e3d8).fillEllipse(15, 4, 24, 5);
  });
  make(scene, 'golden-capy', 80, 64, (g) => {
    g.fillStyle(0xfff1a8, 0.35).fillCircle(40, 34, 30);
    const fur = 0xf2c230;
    const dark = 0xc8901a;
    g.fillStyle(dark);
    for (const x of [20, 30, 46, 56]) g.fillRoundedRect(x, 44, 7, 12, 3);
    g.fillStyle(fur).fillEllipse(38, 38, 52, 32);
    g.fillStyle(fur).fillRoundedRect(52, 14, 24, 26, 10);
    g.fillStyle(dark).fillRoundedRect(64, 21, 13, 16, 6);
    g.fillStyle(dark).fillCircle(55, 14, 5);
    g.fillStyle(PALETTE.bark).fillCircle(63, 21, 2.6).fillEllipse(75, 24, 3, 5);
    g.fillStyle(0xffffff).fillCircle(64, 20, 1);
    g.fillStyle(0xffffff, 0.8).fillCircle(30, 30, 3);
  });
}

/** Texture key of the outfit layered on a staff member. */
export function staffAccessory(look: string): string | null {
  switch (look) {
    case 'chef':
      return 'acc-chefhat';
    case 'waiter':
      return 'acc-bowtie';
    case 'barista':
      return 'acc-apron';
    case 'manager':
      return 'acc-manager';
    case 'owner':
      return 'acc-yuzu';
    default:
      return null;
  }
}
