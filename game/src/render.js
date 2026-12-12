// Canvas drawing primitives, creatures, cards, and screen composition.
import { W, H, DISTRICTS, RELICS, COLORS } from './config.js';
import { info } from './cards.js';
import { intentText } from './enemies.js';
import { cost } from './combat.js';
import { reachable, bossName } from './map.js';
const C = COLORS;
let ctx, state;
const text = (
  t,
  x,
  y,
  size = 18,
  color = C.text,
  align = 'left',
  bold = false
) => {
  ctx.font
    = `${bold ? 'bold ' : ''}${size}px ${size >= 30 ? 'Georgia' : 'system-ui, sans-serif'}`;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(t, x, y);
};

function box(
  x,
  y,
  w,
  h,
  fill,
  stroke = C.gold,
  r = 8
) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 1;
    ctx.stroke();
  }
}

function line(
  points,
  color,
  width = 2
) {
  ctx.beginPath();
  points.forEach((p, i) => i ? ctx.lineTo(...p) : ctx.moveTo(...p));
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.stroke();
}

function ellipse(
  x,
  y,
  rx,
  ry,
  color,
  stroke
) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fillStyle = color;
  ctx.fill();
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 2;
    ctx.stroke();
  }
}

function path(
  d,
  fill,
  stroke,
  width = 2
) {
  const p = new Path2D(d);
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill(p);
  }
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = width;
    ctx.stroke(p);
  }
}

function glow(
  x,
  y,
  r,
  color = '#48eadf'
) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color + '66');
  g.addColorStop(1, color + '00');
  ctx.fillStyle = g;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
}

function wrap(
  t,
  x,
  y,
  max,
  size = 16,
  color = C.text,
  lineHeight = 20,
  maxLines = 10,
  bold = false
) {
  ctx.font = `${bold ? 'bold ' : ''}${size}px system-ui,sans-serif`;
  const words = t.split(' ');
  let row = '', n = 0;
  for (const word of words) {
    const next = row ? row + ' ' + word : word;
    if (ctx.measureText(next).width > max && row) {
      text(row, x, y + n * lineHeight, size, color, 'left', bold);
      row = word;
      n++;
      if (n >= maxLines)
        return;
    }
    else
      row = next;
  }
  if (row)
    text(row, x, y + n * lineHeight, size, color, 'left', bold);
}

function button(
  label,
  x,
  y,
  w,
  h,
  action,
  style = 'gold'
) {
  const hover = state.hover && state.hover.x >= x && state.hover.x <= x + w && state.hover.y >= y
    && state.hover.y <= y + h;
  box(
    x,
    y,
    w,
    h,
    style === 'gold' ? (hover ? '#edcf8a' : '#c9a45e') : (hover ? '#184c56' : '#0b2b36'),
    style === 'gold' ? '#ffe4a5' : '#548b8b'
  );
  text(label, x + w / 2, y + h / 2, 18, style === 'gold' ? '#092430' : C.text, 'center', true);
  state.ui.push({
    x, y, w, h, action
  });
}

function ornament(
  x,
  y,
  w,
  h
) {
  box(x, y, w, h, '#09252eea', '#ac9058', 12);
  box(x + 5, y + 5, w - 10, h - 10, '#00000000', '#34565a', 9);
  for (const xx of [x + 12, x + w - 12])
    for (const yy of [y + 12, y + h - 12]) {
      ctx.save();
      ctx.translate(xx, yy);
      ctx.rotate(Math.PI / 4);
      box(-3, -3, 6, 6, C.gold, null, 0);
      ctx.restore();
    }
}

// Underwater architecture and ambient lighting.
function backdrop() {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#0d3e4b');
  g.addColorStop(.48, '#06242e');
  g.addColorStop(1, '#04151f');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  for (let i = 0;i < 7;i++) {
    const x = 65 + i * 192;
    const ray = ctx.createLinearGradient(x, 0, x + 100, 310);
    ray.addColorStop(0, '#a4f6d815');
    ray.addColorStop(1, '#5ce5d000');
    path(`M${x} 0 L${x + 45} 0 L${x + 220} 340 L${x - 70} 340 Z`, ray);
  }
  ctx.fillStyle = '#051c27';
  for (let i = 0;i < 15;i++) {
    const x = i * 94 - 30, y = 100 + (i * 67 % 130);
    ctx.fillRect(x, y, 65, 240);
    path(`M${x - 8} ${y} L${x + 32} ${y - 24} L${x + 73} ${y} Z`, '#061d28');
    for (let j = 0;j < 3;j++) {
      box(x + 12 + j * 17, y + 28, 8, 22, '#17404b', null, 4);
      box(x + 12 + j * 17, y + 70, 8, 22, '#10333e', null, 4);
    }
  }
  for (let i = 0;i < 5;i++) {
    const x = i * 290 + 40;
    ctx.fillStyle = '#0c3039';
    ctx.fillRect(x, 125, 19, 207);
    box(x - 9, 121, 37, 10, '#17454c', null, 2);
    box(x - 8, 315, 36, 12, '#17454c', null, 2);
    line([[x + 7, 138], [x + 7, 305]], '#1c4448', 2);
  }
  path('M0 337 Q190 318 360 345 T730 340 T1040 335 T1280 332 L1280 480 L0 480 Z', '#102b30');
  for (let i = 0;i < 80;i++) {
    let x = (i * 139 + 36) % 1280, y = 335 + (i * 73 % 140);
    ellipse(x, y, 1 + (i % 3), .7, '#8ba28a33');
  }
  for (let i = 0;i < 16;i++) {
    const x = (i * 103) % 1280;
    path(`M${x} 350 Q${x - 22} 310 ${x + 3} 276 Q${x + 24} 318 ${x + 12} 350`, '#114749');
    line([[x + 6, 348], [x + 7, 310]], '#24565a', 1);
  }
  for (let i = 0;i < 48;i++) {
    let x = (i * 173 + 21) % 1280, y = 65 + (i * 83 % 270);
    ellipse(x, y, 1.5 + (i % 3), 2.1 + (i % 3), '#86d4d40b', '#64c1bf35');
  }
  for (let i = 0;i < 24;i++) {
    let x = (i * 241 + 104) % 1280, y = 87 + (i * 97 % 250);
    ellipse(x, y, 1.2, 1.2, '#9cfce0');
    if (i % 4 === 0)
      glow(x, y, 15);
  }
  jelly(395, 115, .6);
  jelly(1166, 142, .75);
  jelly(526, 215, .35);
  const vig = ctx.createRadialGradient(640, 235, 180, 640, 235, 740);
  vig.addColorStop(0, '#00000000');
  vig.addColorStop(1, '#000a15bb');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, W, H);
}

function jelly(
  x,
  y,
  s
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  glow(0, 0, 55);
  path('M-25 0 Q-27 -38 0 -38 Q29 -35 25 0 Q0 15 -25 0', '#49b9b829', '#8fefcf77');
  for (let i = -2;i <= 2;i++) {
    ctx.beginPath();
    ctx.moveTo(i * 9, 3);
    ctx.bezierCurveTo(i * 12 - 15, 25, i * 12 + 18, 28, i * 10, 57);
    ctx.strokeStyle = '#87e8cf66';
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  ctx.restore();
}

function lantern(
  x,
  y,
  s = 1
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  glow(0, 0, 33);
  line([[-6, -14], [-6, -20], [6, -20], [6, -14]], C.gold, 2);
  box(-10, -14, 20, 30, '#b6f5be', C.gold, 3);
  line([[-11, -15], [11, -15]], '#f3d085', 4);
  line([[-11, 16], [11, 16]], '#eacb89', 4);
  line([[0, -13], [0, 14]], '#a18043', 2);
  ctx.restore();
}

// Courier and creature silhouettes drawn from canvas primitives.
function courier() {
  ctx.save();
  ctx.translate(153, 215);
  ellipse(0, 41, 66, 10, '#020f19aa');
  path('M-25 20 L-30 48 L-13 49 L-5 17 M6 18 L10 48 L28 48 L20 17', '#101c27', '#47727a');
  path('M-22 -55 Q-37 -19 -43 28 Q-10 42 29 26 L20 -55 Z', '#245362', '#5e8b8d', 2);
  path('M-5 -53 L-9 29 L8 29 L10 -53', '#163441', '#bdab72');
  path('M-24 -47 Q-47 -20 -42 5 L-29 8 L-9 -30', '#306574', '#668c8b');
  path('M20 -43 Q35 -23 37 -4 L48 -3 L44 -34 L27 -54', '#32626b', '#6d9291');
  ellipse(-1, -77, 20, 24, '#173945', '#8bacaa');
  path('M-28 -79 Q-8 -119 25 -83 L31 -76 L-31 -73 Z', '#123442', '#b5a66d');
  line([[-13, -76], [15, -76]], '#e8c775', 3);
  path('M-16 -75 Q0 -84 16 -75 L15 -59 L-13 -59 Z', '#739a99');
  ellipse(-7, -70, 3, 3, '#d9ffe0');
  ellipse(9, -70, 3, 3, '#d9ffe0');
  ellipse(-7, -70, 1, 2, '#082430');
  ellipse(9, -70, 1, 2, '#082430');
  path('M-18 -56 L19 -56 L18 -45 L-16 -46 Z', '#cf9562', '#e8c58a');
  path('M-12 -48 L-36 -31 L-38 -47 Z', '#b87853', '#dfb17a');
  glow(-49, 8, 57, '#baf6aa');
  path('M-19 -50 Q6 -35 27 -43', '#151e2a', '#e2bb71', 5);
  line([[-22, -44], [25, 16]], '#d2b47a', 6);
  box(5, -4, 39, 33, '#886a3d', '#e9ca87', 5);
  box(10, 0, 29, 14, '#ad8952', '#ebcb86', 2);
  ellipse(23, 12, 4, 4, '#c4efce');
  lantern(-49, 8, .78);
  for (let i = 0;i < 3;i++)
    line([[-13, 1 + i * 9], [-8, 1 + i * 9]], '#9cb5a7', 2);
  ctx.restore();
}

function creature(
  e,
  x,
  y,
  scale = 1
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(e.id === 'postmaster' ? scale * 1.35 : scale, scale);
  ellipse(0, 64, 76, 10, '#010e18aa');
  const sel = state.selected !== null && state.screen === 'combat';
  if (sel)
    glow(0, 0, 102, '#62e9c6');
  if (e.id === 'squid') {
    for (let i = 0;i < 8;i++) {
      const a = -58 + i * 16;
      ctx.beginPath();
      ctx.moveTo(a * .55, 17);
      ctx.bezierCurveTo(a * 1.1, 37, a * .6 - 34, 70, a + (i % 2 ? 16 : -18), 61);
      ctx.strokeStyle = i % 2 ? '#74929d' : '#3a637e';
      ctx.lineWidth = 10 - i % 2 * 2;
      ctx.lineCap = 'round';
      ctx.stroke();
      for (let j = 0;j < 3;j++)
        ellipse(a * .8 - 7, 35 + j * 7, 2, 2, '#b4a8b9');
    }
    path('M-38 18 Q-54 -28 -8 -75 Q1 -91 9 -74 Q52 -35 39 18 Q4 39 -38 18', '#436a85', '#80a7b6');
    for (const [sx, sy] of [[-20, -24], [13, -40], [25, -13], [-9, -8], [5, -57]]) {
      ellipse(sx, sy, 4, 6, '#819cad');
      ellipse(sx + 1, sy, 2, 3, '#2c506c');
    }
    path('M-29 -18 Q-9 -48 -5 -61', '#0000', '#8da3b2', 3);
    path('M-29 5 L-9 10 L-18 17 Z M11 10 L29 5 L22 17 Z', '#d8f8c5');
    ellipse(0, 24, 5, 8, '#132e44');
    for (let i = 0;i < 5;i++)
      ellipse(55 + i * 5, 18 - i * 9, 7 - i, 10 - i, '#101a37aa');
  }
  else if (e.id === 'crab') {
      for (const side of [-1, 1]) {
        for (let i = 0;i < 4;i++) {
          line(
            [[side * 34, 15 + i * 6], [side * (65 + i * 6), 25 + i * 7], [side * (79 + i * 5), 53 + i * 4]],
            '#274853',
            10
          );
          line(
            [[side * 34, 15 + i * 6], [side * (65 + i * 6), 25 + i * 7], [side * (79 + i * 5), 53 + i * 4]],
            '#7d9f91',
            5
          );
        }
        line([[side * 42, 8], [side * 77, -6], [side * 88, -29]], '#b08d6e', 14);
        ctx.save();
        ctx.scale(side, 1);
        path(
          'M76 -15 Q54 -32 64 -56 L81 -40 L88 -70 Q118 -59 111 -33 L96 -14 Z',
          '#bc8867',
          '#e5c294',
          3
        );
        line([[85, -36], [98, -29]], '#654e44', 3);
        ctx.restore();
      }
      path(
        'M-59 21 Q-65 -26 -19 -34 Q7 -46 39 -27 Q62 -16 60 22 Q0 54 -59 21',
        '#477876',
        '#9cb7a1',
        3
      );
      path('M-48 17 Q0 -12 50 17 M-37 31 Q0 12 37 31', null, '#244a52', 4);
      for (const [bx, by, br] of [[-34, -8, 9], [-7, -20, 8], [22, -10, 10], [-15, 17, 7], [22, 27, 6]]) {
        const shell = 'M' + (bx - br) + ' ' + (by + br / 2) + ' L' + (bx - br * .7) + ' ' + (by - br * .7)
          +
          ' L'
          + bx
          + ' '
          + (by - br)
          + ' L'
          + (bx + br)
          + ' '
          + (by - br * .4)
          + ' L'
          + (bx + br * .8)
          + ' '
          + (by + br)
          + ' Z';
        path(shell, '#a9b6a0', '#d1d2ad', 2);
        path('M' + (bx - 3) + ' ' + (by + 2) + ' l3 -6 l4 7 Z', '#35525a');
      }
      for (const side of [-1, 1]) {
        line([[side * 24, -22], [side * 28, -48], [side * 35, -62]], '#214652', 10);
        line([[side * 24, -22], [side * 28, -48], [side * 35, -62]], '#b4c6a0', 5);
        ellipse(side * 35, -63, 9, 10, '#e2d69b', '#2b4f54');
        ellipse(side * 35 + 2, -65, 4, 6, '#102f3b');
        ellipse(side * 35 + 3, -67, 1.5, 2, '#efffda');
      }
      path('M-10 32 Q0 39 11 31', null, '#193a45', 3);
    }
    else if (e.id === 'eel' || e.id === 'leviathan') {
        ctx.save();
        if (e.id === 'leviathan')
          ctx.scale(1.22, 1.15);
        path(
          'M-82 42 Q-23 77 24 29 Q63 -7 24 -30 Q-12 -52 -40 -15 Q-55 12 -11 12 Q21 8 32 -23',
          null,
          '#467f85',
          31
        );
        path('M-82 42 Q-23 77 24 29 Q63 -7 24 -30 Q-12 -52 -40 -15', null, '#8abbab', 10);
        path('M-64 49 L-73 22 L-46 40 L-38 14 L-20 29 L-7 1 L8 14 L24 -13', null, '#77b8b6', 5);
        path('M-55 -26 Q-34 -65 3 -46 L27 -26 L11 -5 L-28 -8 Z', '#518e92', '#a8d9bc');
        path('M-43 -17 L-3 -14 L11 -24 L-7 1 Z', '#0b283b');
        for (let i = 0;i < 5;i++)
          path(`M${-30 + i * 8} -16 l4 12 l4 -12 Z`, '#d8e8bd');
        ellipse(-18, -35, 7, 5, '#d6e8a1');
        ellipse(-16, -35, 2, 4, '#15313a');
        ctx.restore();
      }
      else if (e.id === 'wraith' || e.id === 'warden') {
          glow(0, 0, 90, '#55c1be');
          path(
            'M-12 -64 Q-49 -56 -52 -9 L-71 59 L-40 43 L-29 66 L-9 44 L10 63 L27 42 L54 57 Q42 7 29 -45 Z',
            '#396475bb',
            '#83cfc6',
            2
          );
          path('M-15 -55 Q7 -74 22 -44 L24 -18 L-25 -18 Z', '#082b3d', '#83b8b7');
          path('M-17 -28 L-7 -24 M5 -24 L14 -29', null, '#b6ffcf', 4);
          for (let i = 0;i < 5;i++)
            path(`M${-22 + i * 11} -9 Q${-30 + i * 11} 20 ${-36 + i * 16} 47`, null, '#8dd7c33f', 2);
          line([[24, -17], [52, 8], [62, 0]], '#72b4b0', 7);
          lantern(65, 18, .78);
          if (e.id === 'warden') {
            path('M-34 -57 L-26 -78 L-13 -62 L0 -84 L13 -63 L28 -77 L33 -56 Z', '#b19b64', '#e6d89c');
            box(-65, -9, 30, 41, '#a78754', '#e6cb8c', 3);
          }
        }
        else if (e.id === 'angler') {
            path('M-64 23 L-102 -13 L-99 55 Z', '#447a7f', '#8caa96');
            ellipse(0, 3, 66, 53, '#3d6973', '#8ab2a3');
            path('M-26 -40 L-4 -68 L8 -46 L29 -68 L42 -31', '#4f8890', '#a0c9b0');
            ellipse(29, 18, 33, 35, '#0b2030', '#a7c1ab');
            for (let i = 0;i < 7;i++) {
              const xx = 6 + i * 7;
              path(`M${xx} -5 l4 16 l4 -15 Z`, '#e8e0be');
              path(`M${xx} 43 l4 -17 l4 17 Z`, '#e8e0be');
            }
            ellipse(-1, -13, 9, 9, '#edce7b');
            ellipse(2, -13, 3, 6, '#1b3138');
            path('M-10 -43 Q-18 -101 39 -87 Q65 -81 57 -61', null, '#83b8a5', 4);
            glow(57, -60, 38);
            ellipse(57, -60, 10, 12, '#c4ffd0');
            for (let i = 0;i < 9;i++)
              ellipse(-41 + i * 7, 19 + (i % 3) * 7, 2, 2, '#a2b09c');
          }
          else if (e.id === 'postmaster') {
              path('M-25 35 L-31 66 L-9 66 L-2 32 M6 32 L10 66 L34 66 L24 32', '#102432', '#789591');
              path('M-28 -58 L-70 40 Q-3 65 60 37 L27 -58 Z', '#123c4d', '#8ba69b', 3);
              path('M-10 -54 L-20 42 L7 46 L10 -55', '#285d68', '#d6b97a');
              for (let i = 0;i < 5;i++)
                ellipse(-3, -33 + i * 15, 3, 3, '#e6c87d');
              path('M-31 -53 L-62 -6 L-49 3 L-15 -30 M28 -49 L50 -13 L72 -17', null, '#527c80', 13);
              ellipse(0, -77, 22, 27, '#94b3ac', '#d9dbc1');
              path('M-29 -82 L-23 -119 L24 -119 L31 -82 Z', '#123644', '#c4ad70', 2);
              box(-36, -85, 74, 9, '#2f5560', '#e8c780', 2);
              box(-22, -101, 47, 9, '#ba9553', null, 1);
              ellipse(0, -97, 5, 3, '#c8ecce');
              path('M-16 -72 L-5 -69 M6 -69 L17 -73', null, '#b6ffde', 3);
              path('M-8 -56 Q1 -49 11 -57', null, '#567d7f');
              line([[-25, -48], [32, 20]], '#d4b26b', 7);
              box(10, -2, 43, 38, '#a17d41', '#f4d48c', 5);
              box(15, 0, 33, 15, '#c09d5a', '#f0cd85', 2);
              text('P', 31, 20, 21, '#203a40', 'center', true);
              line([[77, -63], [77, 69]], '#bf9855', 6);
              box(61, -81, 32, 21, '#96713c', '#f0d68d', 3);
              box(56, -62, 43, 9, '#ddc583', '#fce3a1', 1);
              glow(77, -61, 25, '#eed79c');
            }
  ctx.restore();
}

// Health bars, statuses, and the persistent HUD.
function health(
  x,
  y,
  w,
  hp,
  max,
  block = 0
) {
  box(x, y, w, 13, '#03141e', '#46646a', 5);
  if (hp > 0)
    box(x + 2, y + 2, Math.max(2, (w - 4) * hp / max), 9, '#c87567', null, 3);
  text(
    `${hp} / ${max}${block ? '   ▰ ' + block : ''}`,
    x + w / 2,
    y + 24,
    16,
    '#edf4e5',
    'center',
    true
  );
}

function chips(
  entity,
  x,
  y,
  center = true
) {
  const items = [];
  if (entity.soaked)
    items.push(['Soaked ' + entity.soaked, '#6fdacc']);
  if (entity.waterlogged)
    items.push(['Waterlogged ' + entity.waterlogged, '#91c5e8']);
  if (entity.weak)
    items.push(['Weak ' + entity.weak, '#ddb38d']);
  if (entity === state.player && entity.tide)
    items.push(['Tide ' + entity.tide, '#c7cf8a']);
  ctx.font = 'bold 15px system-ui';
  const widths = items.map(v => ctx.measureText(v[0]).width + 16);
  let xx = center ? x - (widths.reduce((a, b) => a + b, 0) + (items.length - 1) * 5) / 2 : x;
  items.forEach(
    (
      [t, c],
      i
    ) => {
      box(xx, y, widths[i], 22, '#092e3d', c, 5);
      text(t, xx + widths[i] / 2, y + 11, 15, c, 'center', true);
      xx += widths[i] + 5;
    }
  );
}

function hud() {
  box(0, 0, 1280, 52, '#061b25ee', '#4c6862', 0);
  text('THE DROWNED POST', 22, 17, 20, C.gold, 'left', true);
  text(
    `DISTRICT ${state.district + 1}  /  ROOM ${Math.max(1, state.mapStep + 1)}`,
    22,
    38,
    13,
    '#a7c5bf',
    'left',
    true
  );
  text(DISTRICTS[state.district], 249, 25, 20, C.text, 'left', true);
  box(493, 14, 166, 23, '#172c34', '#829d87', 5);
  box(496, 17, 160 * state.player.hp / state.player.maxHp, 17, '#ad6259', null, 3);
  text(`HP ${state.player.hp} / ${state.player.maxHp}`, 576, 26, 17, '#fff1d6', 'center', true);
  text(`BLOCK ${state.player.block}`, 681, 26, 18, '#9ce4de', 'left', true);
  text(`◈ ${state.shells} Shells`, 802, 26, 18, C.gold, 'left', true);
  if (state.relics.length) {
    text('✦ ' + RELICS[state.relics[0]].name, 955, 25, 16, '#cce1bd', 'left', true);
  }
  button('DECK [D]', 1100, 10, 85, 32, () => state.actions.toggleDeck(), 'dark');
  button('MAP', 1195, 10, 68, 32, () => state.actions.toggleMap(), 'dark');
}

// Card motifs and reusable card frames.
function art(
  id,
  x,
  y,
  s = .5
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  if (id === 'ink') {
    ellipse(0, 10, 27, 8, '#304c54');
    path('M-18 5 L-15 -15 L-8 -21 L-8 -30 L8 -30 L8 -21 L15 -15 L18 5 Z', '#194552', '#8ca6a0');
    ellipse(0, -4, 7, 8, '#77b5b0');
    for (let i = 0;i < 4;i++)
      ellipse(32 + i * 7, -22 + i * 8, 4 - i * .5, 5, '#28566a');
  }
  else if (id === 'lantern')
      lantern(0, -4, 1.25);
    else if (id === 'parcel') {
        box(-36, -24, 72, 51, '#b78e54', '#514f41', 3);
        line([[-36, -8], [36, -8]], '#e9d8aa', 7);
        line([[0, -24], [0, 26]], '#e9d8aa', 7);
        box(9, 1, 21, 16, '#eee0ba', '#6d7d72', 1);
      }
      else if (id === 'stamp' || id === 'seal') {
          ellipse(0, 16, 30, 9, '#ad6a48', '#694430');
          box(-21, -1, 42, 18, '#aa8050', '#5d503b', 2);
          path('M-12 -1 L-8 -25 Q0 -35 8 -25 L12 -1 Z', '#b28c55', '#61563d');
          ellipse(0, -25, 14, 7, '#deb573', '#6b593b');
          if (id === 'seal')
            ellipse(28, 13, 12, 12, '#994e48', '#dd9e74');
        }
        else if (id === 'coat') {
            path(
              'M-13 -32 L-38 -14 L-29 4 L-20 -2 L-26 33 L25 33 L20 -2 L30 4 L39 -14 L12 -32 L0 -19 Z',
              '#35616b',
              '#d4bd84'
            );
            line([[0, -15], [0, 30]], '#b8b7a1', 3);
          }
          else if (id === 'chart') {
              box(-41, -28, 82, 56, '#d8c797', '#8c805a', 2);
              path('M-34 11 Q-19 -25 -4 3 T32 -7', null, '#3d7b7e', 4);
              for (let i = 0;i < 4;i++)
                line([[-33, -18 + i * 13], [33, -18 + i * 13]], '#567d7255', 1);
            }
            else {
              ctx.rotate(-.12);
              box(-40, -24, 80, 52, id === 'dead' ? '#758f87' : '#e9d8ae', '#897b58', 3);
              path('M-39 -22 L0 7 L39 -22 M-40 27 L-13 0 M40 27 L13 0', null, '#7e795c', 2);
              ellipse(0, 7, 10, 10, id === 'dead' ? '#365761' : '#a25545', '#c99a63');
              text('P', 0, 7, 11, '#f3dda5', 'center', true);
              box(23, -19, 11, 13, '#5b8582', null, 1);
            }
  ctx.restore();
}

function cardTypeColor(
  d
) {
  return d.type === 'Attack' ? '#985e49' : d.type === 'Power' ? '#68608d' : '#3e796a';
}

export function drawCard(
  c,
  x,
  y,
  w = 166,
  h = 178,
  options = {}
) {
  const d = info(c), selected = options.selected, hover = options.hover;
  ctx.save();
  if (selected) {
    ctx.shadowColor = C.cyan;
    ctx.shadowBlur = 19;
  }
  else if (hover) {
      ctx.shadowColor = C.gold;
      ctx.shadowBlur = 12;
    }
  const border = d.rare
    ? '#e5bc69'
    : d.type === 'Attack' ? '#92725b' : d.type === 'Power' ? '#9a9fc4' : '#62988d';
  box(x, y, w, h, '#ecdfbc', selected ? C.cyan : border, 9);
  ctx.shadowBlur = 0;
  box(x + 4, y + 4, w - 8, h - 8, '#f0e4c8', '#c8b88e', 6);
  wrap(d.name, x + 12, y + 18, w - 24, 21, '#152f37', 23, 2, true);
  const ay = y + 57;
  box(
    x + 10,
    ay,
    w - 20,
    43,
    d.type === 'Attack' ? '#c5b5a0' : d.type === 'Power' ? '#c1bdd0' : '#b5cbb9',
    null,
    3
  );
  box(x + 10, ay, w - 20, 4, cardTypeColor(d), null, 1);
  ctx.save();
  ctx.beginPath();
  ctx.rect(x + 10, ay, w - 20, 43);
  ctx.clip();
  for (let i = 0;i < 6;i++)
    line([[x + 10 + i * 32, ay + 43], [x + 40 + i * 32, ay]], '#e4e6ba66', 1);
  art(d.art, x + w / 2, ay + 23, .93);
  ctx.restore();
  box(x + 7, ay + 5, 31, 33, '#153d49', '#b9aa73', 8);
  text(options.cost ?? d.cost, x + 22, ay + 22, 25, '#f7e3a9', 'center', true);
  text(
    d.type.toUpperCase() + (c.plus ? ' · UPGRADED' : ''),
    x + 12,
    y + 114,
    13,
    border,
    'left',
    true
  );
  wrap(d.text, x + 12, y + 134, w - 24, 16, '#213b3e', 18, 3);
  if (options.tide && d.damage)
    text('+' + options.tide + ' TIDE', x + w - 13, y + 114, 12, '#4e6753', 'right', true);
  text(options.number ?? '', x + w - 12, y + h - 9, 12, '#746d53', 'right', true);
  ctx.restore();
}

// Combat layout: labels, sprites, health, statuses, then hand.
function combat() {
  text('COURIER  /  ' + String(state.turn).padStart(2, '0'), 35, 76, 14, C.gold, 'left', true);
  text('Letters for the lost.', 35, 101, 18, '#bdd6ce');
  courier();
  health(85, 258, 136, state.player.hp, state.player.maxHp, state.player.block);
  chips(state.player, 153, 294);
  state.enemyRects = [];
  const boss = state.enemies.some(e => ['postmaster', 'leviathan', 'warden'].includes(e.id));
  state.enemies.forEach(
    (
      e,
      i
    ) => {
      const n = state.enemies.length;
      let x = n === 1 ? 864 : n === 2 ? 725 + i * 340 : 580 + i * 275;
      let sc = e.id === 'crab' ? .76 : .63;
      if (boss) {
        x = i === 0 ? 850 : 1130;
        sc = i === 0 ? .57 : .63;
      }
      const bw = e.id === 'postmaster' ? 270 : 235;
      box(x - bw / 2, 68, bw, 32, '#102e38', '#b8a16a', 7);
      text(
        intentText(e),
        x,
        84,
        20,
        e.intent.kind === 'attack' ? '#f5c79d' : '#a5e6d4',
        'center',
        true
      );
      text(e.name.toUpperCase(), x, 117, 17, '#f2dfb1', 'center', true);
      creature(e, x, e.id === 'postmaster' ? 200 : e.id === 'crab' ? 192 : 195, sc);
      health(x - 83, 240, 166, e.hp, e.maxHp, e.block);
      chips(e, x, 274);
      state.enemyRects.push({
        x: x - 110, y: 103, w: 220, h: 188, e
      });
      if (state.selected !== null)
        state.ui.push(
          {
            x: x - 110, y: 103, w: 220, h: 188, action: () => state.actions.target(e.uid)
          }
        );
    }
  );
  const g = ctx.createLinearGradient(0, 322, 0, 480);
  g.addColorStop(0, '#03131b00');
  g.addColorStop(.4, '#041721ee');
  g.addColorStop(1, '#020f19');
  ctx.fillStyle = g;
  ctx.fillRect(0, 322, W, 158);
  for (let i = 2;i >= 0;i--)
    box(23 + i * 4, 372 - i * 4, 54, 73, '#16414c', '#879671', 5);
  art('letter', 52, 402, .4);
  text(`DRAW ${state.draw.length}`, 60, 459, 16, '#e3d3a5', 'center', true);
  for (let i = 0;i < 3;i++) {
    glow(109 + i * 32, 337, 16, state.wax > i ? '#a3e9ba' : '#405b62');
    ellipse(109 + i * 32, 337, 10, 12, state.wax > i ? '#cbeeb6' : '#25444b', '#d5be7d');
  }
  text(`WAX ${state.wax}/3`, 143, 365, 21, C.gold, 'center', true);
  text('TURN ' + state.turn, 142, 392, 13, '#9cc2ba', 'center', true);
  text('1–7: cards', 142, 421, 12, '#a2c0b5', 'center');
  text(state.message, 640, 322, 14, '#c1ddd2', 'center');
  const n = state.hand.length;
  const w = n > 5 ? 150 : 166;
  const spacing = n > 5 ? 124 : 174;
  const start = 214 + (870 - (n - 1) * spacing - w) / 2;
  state.handRects = [];
  state.hand.forEach(
    (
      c,
      i
    ) => {
      const x = start + i * spacing;
      const y = 298;
      const hover = state.hover && state.hover.x >= x && state.hover.x < x + w && state.hover.y >= y;
      const selected = state.selected === i;
      drawCard(
        c,
        x,
        y,
        w,
        178,
        {
          selected, hover, cost: cost(state, c), number: i + 1, tide: state.player.tide
        }
      );
      state.handRects.push({
        x, y, w, h: 178, index: i
      });
      state.ui.push({
        x, y, w, h: 178, action: () => state.actions.card(i)
      });
    }
  );
  button('END TURN', 1112, 347, 148, 55, () => state.actions.endTurn());
  text('[ SPACE ]', 1186, 419, 13, '#a9c7be', 'center', true);
  box(1144, 439, 89, 24, '#14333c', '#63847d', 4);
  text(`DISCARD ${state.discard.length}`, 1188, 451, 14, C.gold, 'center', true);
  const now = performance.now();
  state.floaters.forEach(
    f => {
      const age = state.shot ? 0 : (now - f.born);
      if (age > 1200)
        return;
      let pos = f.target === 'player'
        ? {
          x: 153
        }
        : state.enemyRects.find(r => r.e.uid === f.target);
      const xx = pos ? (pos.e ? pos.x + 110 : pos.x) : 800;
      ctx.save();
      ctx.globalAlpha = state.shot ? 1 : Math.max(0, 1 - age / 1200);
      text(f.text, xx, 160 - age * .025, 33, '#ffe2a2', 'center', true);
      ctx.restore();
    }
  );
}

// District routes and reachable node controls.
function mapScreen() {
  text('THE ROAD BENEATH THE WAVES', 45, 87, 15, C.gold, 'left', true);
  text(DISTRICTS[state.district], 45, 119, 34, '#e8e8cf', 'left', true);
  text('Follow the glowing routes. Every letter has a destination.', 45, 150, 17, '#b3d7cb');
  text(`DISTRICT 0${state.district + 1} / 03`, 1228, 88, 16, C.gold, 'right', true);
  const nodes = state.nodes;
  for (const a of nodes)
    for (const b of nodes) {
      if (b.col !== a.col + 1)
        continue;
      const active = b.col === state.mapStep + 1 && a.id === state.currentNode;
      line(
        [[a.x, a.y], [b.x, b.y]],
        active ? '#a2e9bc' : b.visited && a.visited ? '#9f9866' : '#41636a',
        active ? 4 : 2
      );
    }
  const symbols = {
    combat: '×',
    elite: '♜',
    rest: '+',
    shop: '◈',
    event: '?',
    treasure: '✦',
    boss: '♜'
  };
  for (const n of nodes) {
    const reach = reachable(state, n);
    if (reach)
      glow(n.x, n.y, 58);
    const size = n.type === 'boss' ? 39 : 29;
    ctx.save();
    ctx.translate(n.x, n.y);
    ctx.rotate(Math.PI / 4);
    box(
      -size,
      -size,
      size * 2,
      size * 2,
      n.visited ? '#8e8252' : reach ? '#174d53' : '#102c38',
      reach ? '#b6ffe2' : n.visited ? '#dfce8a' : '#577777',
      7
    );
    box(
      -size + 5,
      -size + 5,
      size * 2 - 10,
      size * 2 - 10,
      '#00000000',
      n.visited ? '#a3b490' : '#2b6267',
      5
    );
    ctx.restore();
    text(
      n.visited ? '✓' : symbols[n.type],
      n.x,
      n.y,
      30,
      n.visited ? '#f7ebba' : C.cyan,
      'center',
      true
    );
    text(
      n.type.toUpperCase(),
      n.x,
      n.y + size + 24,
      15,
      n.visited ? '#d5c792' : '#d1e8dc',
      'center',
      true
    );
    if (n.id === state.currentNode) {
      text('YOU ARE HERE', n.x, n.y - size - 21, 13, C.gold, 'center', true);
    }
    if (reach)
      state.ui.push(
        {
          x: n.x - size - 7,
          y: n.y - size - 7,
          w: size * 2 + 14,
          h: size * 2 + 14,
          action: () => state.actions.node(n.id)
        }
      );
    if (n.type === 'boss') {
      text(bossName(state.district), n.x, n.y + size + 53, 21, '#f2dcaa', 'center', true);
    }
  }
  box(40, 416, 1200, 44, '#071d28e6', '#536c62', 8);
  text('ROUTE KEY', 57, 438, 13, C.gold, 'left', true);
  text(
    '×  Combat     ♜  Elite     +  Rest     ◈  Shop     ?  Event     ✦  Relic',
    179,
    438,
    17,
    '#d1e8dc'
  );
  text(
    state.mapView ? 'READ ONLY · [M] return' : 'Choose a glowing destination',
    1223,
    438,
    15,
    C.cyan,
    'right',
    true
  );
  if (state.mapView)
    button('RETURN', 1090, 106, 145, 37, () => state.actions.toggleMap(), 'dark');
}

function shade() {
  ctx.fillStyle = '#010c16d9';
  ctx.fillRect(0, 52, 1280, 428);
}

// Deck overview with separate title and body regions.
function deckOverlay() {
  shade();
  state.ui = [];
  ornament(32, 61, 1216, 409);
  text(`YOUR DECK (${state.deck.length})`, 57, 88, 28, C.gold, 'left', true);
  button('CLOSE [ESC]', 1095, 73, 127, 33, () => state.actions.toggleDeck(), 'dark');
  let entries = state.deck.map(c => ({
    c, count: 1
  }));
  if (entries.length > 14) {
    const groups = new Map();
    for (const c of state.deck) {
      const key = c.id + String(c.plus);
      if (groups.has(key))
        groups.get(key).count++;
      else
        groups.set(key, {
          c, count: 1
        });
    }
    entries = [...groups.values()];
  }
  const cols = entries.length > 14 ? 8 : 7;
  const rows = Math.ceil(entries.length / cols);
  const rh = Math.min(166, 338 / rows);
  const cw = 1168 / cols;
  entries.forEach(
    (
      { c, count },
      i
    ) => {
      const x = 57 + (i % cols) * cw, y = 118 + Math.floor(i / cols) * rh, d = info(c), w = cw - 10;
      const typeColor = cardTypeColor(d);
      box(x, y, w, rh - 9, '#ede1c1', d.rare ? '#e2ae57' : typeColor, 6);
      box(x + 4, y + 4, w - 8, 4, typeColor, null, 1);
      text(d.cost, x + w - 12, y + 75, 17, '#20454b', 'right', true);
      const title = d.name + (count > 1 ? ' ×' + count : '');
      wrap(title, x + 8, y + 20, w - 16, 17, c.plus ? '#7d5830' : '#173c42', 19, 3, true);
      text(d.type.toUpperCase(), x + 8, y + 75, 12, typeColor, 'left', true);
      wrap(d.text, x + 8, y + 94, w - 16, 14, '#173c42', 16, 4);
    }
  );
}

// Reward, rest, shop, event, and treasure panels.
function panelScreen() {
  shade();
  ornament(188, 77, 904, 369);
  const mode = state.screen;
  const title = {
    reward: 'DELIVERY COMPLETE',
    rest: 'THE LAST DRY ROOM',
    shop: 'THE SALVAGE COUNTER',
    event: 'A LETTER WITHOUT A NAME',
    treasure: 'LOST & FOUND'
  }[mode];
  text(title, 640, 112, 30, C.gold, 'center', true);
  if (mode === 'reward') {
    text(
      `+${state.fightType === 'boss' ? 45 : state.fightType === 'elite' ? 32 : 22} Shells`,
      640,
      151,
      18,
      C.text,
      'center'
    );
    state.offers.forEach(
      (
        c,
        i
      ) => {
        const x = 349 + i * 208;
        drawCard(c, x, 181, 178, 188);
        state.ui.push(
          {
            x, y: 181, w: 178, h: 188, action: () => state.actions.reward(i)
          }
        );
      }
    );
    button('SKIP & CONTINUE', 514, 393, 252, 35, () => state.actions.reward(-1), 'dark');
  }
  if (mode === 'rest') {
    text('A warm lantern. A moment above the black water.', 640, 160, 20, C.text, 'center');
    lantern(640, 232, 1.7);
    button(
      'REST · Heal ' + Math.ceil(state.player.maxHp * .3) + ' HP',
      299,
      327,
      296,
      55,
      () => state.actions.rest('heal')
    );
    button('REFIT · Upgrade a card', 678, 327, 302, 55, () => state.actions.rest('upgrade'));
    text('Restores 30% of maximum health', 447, 401, 16, '#b5d4c7', 'center');
    text('Choose a letter to improve permanently', 829, 401, 16, '#b5d4c7', 'center');
  }
  if (mode === 'shop') {
    text(`Spend your salvage wisely.  ◈ ${state.shells} Shells`, 640, 151, 18, C.text, 'center');
    state.offers.forEach(
      (
        c,
        i
      ) => {
        const x = 349 + i * 208;
        drawCard(c, x, 176, 178, 185);
        button(
          state.bought.includes(i) ? 'SOLD' : `BUY · ${state.prices[i]} Shells`,
          x,
          370,
          178,
          34,
          () => state.actions.buy(i),
          state.bought.includes(i) ? 'dark' : 'gold'
        );
      }
    );
    button('LEAVE', 922, 405, 132, 29, () => state.actions.finishNode(), 'dark');
  }
  if (mode === 'event') {
    text('A sealed envelope beats like a tiny heart.', 640, 165, 23, C.text, 'center');
    text('“Carry me, courier. There is still someone waiting.”', 640, 202, 19, '#a9d6c9', 'center');
    art('dead', 640, 263, 1.1);
    button(
      'OPEN IT · Lose 8 HP, gain a rare card',
      285,
      333,
      710,
      43,
      () => state.actions.event('open')
    );
    button(
      'SELL THE SEAL · Gain 18 Shells, gain Weak next fight',
      285,
      386,
      710,
      37,
      () => state.actions.event('sell'),
      'dark'
    );
  }
  if (mode === 'treasure') {
    glow(640, 236, 100, '#ddc780');
    art('seal', 640, 226, 1.6);
    const r = RELICS[state.foundRelic];
    text(r.name, 640, 304, 27, C.gold, 'center', true);
    text(r.text, 640, 343, 20, C.text, 'center');
    button('TAKE RELIC', 500, 384, 280, 43, () => state.actions.treasure());
  }
}

function upgradeOverlay() {
  shade();
  state.ui = [];
  ornament(65, 72, 1150, 387);
  text('REFIT A LETTER', 640, 105, 29, C.gold, 'center', true);
  text('Choose a card. The upgrade is permanent.', 640, 142, 18, C.text, 'center');
  const available = state.deck.filter(c => !c.plus);
  available.forEach(
    (
      c,
      i
    ) => {
      const x = 88 + (i % 7) * 158, y = 180 + Math.floor(i / 7) * 121;
      const d = info(c);
      box(x, y, 146, 106, '#e8dbb5', '#cdb475', 5);
      wrap(d.name, x + 10, y + 17, 127, 18, '#16343e', 20, 2, true);
      const upgraded = info({
        ...c, plus: true
      });
      wrap(upgraded.text, x + 10, y + 65, 127, 15, '#254c48', 18, 2);
      state.ui.push({
        x, y, w: 146, h: 106, action: () => state.actions.upgrade(c.uid)
      });
    }
  );
  if (!available.length)
    button('CONTINUE', 500, 375, 280, 44, () => state.actions.finishNode());
}

// Title and ending screens.
function titleScreen() {
  glow(925, 230, 260, '#4aa99d');
  courier();
  ctx.save();
  ctx.translate(930, 220);
  ctx.scale(1.4, 1.4);
  path('M-73 -56 L73 -56 L73 53 L-73 53 Z', '#153b48', '#a69461', 3);
  path('M-73 -56 L0 -104 L73 -56 Z', '#174551', '#aa9869', 3);
  box(-52, -31, 104, 47, '#092530', '#9e996a', 5);
  text('POST', 0, -8, 25, C.gold, 'center', true);
  box(-28, 31, 56, 11, '#020f1a', '#af9759', 3);
  lantern(90, -20, .7);
  ctx.restore();
  text('AN UNDERWATER ROGUELIKE DECKBUILDER', 640, 83, 15, C.cyan, 'center', true);
  text('THE DROWNED', 640, 148, 60, '#f0e0b4', 'center', true);
  text('POST', 640, 212, 72, C.gold, 'center', true);
  line([[450, 254], [594, 254]], '#8e9768');
  line([[686, 254], [830, 254]], '#8e9768');
  text('✦', 640, 254, 25, C.cyan, 'center');
  text('The sea took the city. The mail still has to arrive.', 640, 287, 21, '#cbe0d2', 'center');
  button('START RUN', 503, 324, 274, 54, () => state.actions.start());
  text(
    'Play letters with Wax · Break their guard · Deliver the final curse',
    640,
    407,
    18,
    '#d0ddd0',
    'center'
  );
  text(
    'Click a card, then its recipient. Skills cast immediately.  ' +
    '[1–7] Cards  [Space] End turn  [D] Deck  [M] Map',
    640,
    440,
    16,
    '#a8cfc3',
    'center'
  );
  text(
    'A ten-letter satchel. Three drowned districts. One last delivery.',
    640,
    466,
    14,
    C.gold,
    'center'
  );
}

function ending() {
  shade();
  ornament(285, 88, 710, 337);
  text(
    state.screen === 'victory' ? 'THE LAST LETTER, DELIVERED.' : 'LOST TO THE DEEP',
    640,
    143,
    34,
    C.gold,
    'center',
    true
  );
  text(
    state.screen === 'victory'
      ? 'At last, the city can rest. Your route is complete.'
      : 'The tide keeps your letters. Another courier will follow.',
    640,
    200,
    20,
    C.text,
    'center'
  );
  text('SCORE  ' + state.actions.score(), 640, 254, 39, C.cyan, 'center', true);
  text(
    `${state.completed} districts · ${state.enemiesBeaten} recipients · ${state.cardsPlayed} cards played`,
    640,
    301,
    18,
    '#c5dacb',
    'center'
  );
  button('BEGIN ANOTHER ROUTE', 459, 347, 362, 48, () => state.actions.start());
}

// Screen compositor.
export function render(
  canvas,
  s
) {
  ctx = canvas.getContext('2d');
  state = s;
  state.ui = [];
  ctx.clearRect(0, 0, W, H);
  ctx.save();
  if (!s.shot && performance.now() - s.shake < 150) {
    const t = performance.now() - s.shake;
    ctx.translate(Math.sin(t) * 3, Math.cos(t) * 2);
  }
  backdrop();
  if (s.screen === 'title') {
    titleScreen();
    ctx.restore();
    return;
  }
  hud();
  if (s.screen === 'map' || s.mapView)
    mapScreen();
  else if (['combat', 'reward', 'defeat', 'victory'].includes(s.screen))
      combat();
    else
      mapScreen();
  if (['reward', 'rest', 'shop', 'event', 'treasure'].includes(s.screen) && !s.mapView)
    panelScreen();
  if (['victory', 'defeat'].includes(s.screen))
    ending();
  if (s.overlay === 'deck')
    deckOverlay();
  if (s.overlay === 'upgrade')
    upgradeOverlay();
  ctx.restore();
}
