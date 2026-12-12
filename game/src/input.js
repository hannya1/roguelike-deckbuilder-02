// Pointer and keyboard routes. Render registers clickable rectangles
// in s.ui every frame; input simply finds the topmost one under the
// pointer. The same click/key functions are exposed for automated
// playtests, so a bot drives exactly what a player drives.

export function bindInput(canvas, s, redraw) {
  function toGamePoint(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) * 1280) / rect.width,
      y: ((event.clientY - rect.top) * 480) / rect.height,
    };
  }

  function clickAt(x, y) {
    redraw();
    const hit = [...s.ui]
      .reverse()
      .find((r) => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h);
    if (hit) {
      hit.action();
      redraw();
    }
    return Boolean(hit);
  }

  canvas.addEventListener('pointermove', (event) => {
    s.hover = toGamePoint(event);
    const over = s.ui.some(
      (r) =>
        s.hover.x >= r.x &&
        s.hover.x < r.x + r.w &&
        s.hover.y >= r.y &&
        s.hover.y < r.y + r.h,
    );
    canvas.style.cursor = over ? 'pointer' : 'default';
  });

  canvas.addEventListener('pointerleave', () => {
    s.hover = null;
  });

  canvas.addEventListener('pointerdown', (event) => {
    const point = toGamePoint(event);
    canvas.focus();
    clickAt(point.x, point.y);
  });

  function handleKeyEvent(event) {
    if (event.repeat) return;
    const key = String(event.key).toLowerCase();
    if ([' ', 'enter', 'arrowleft', 'arrowright'].includes(key)) {
      event.preventDefault();
    }
    if (key === 'escape') {
      s.overlay = null;
      s.mapView = false;
      s.selected = null;
    } else if (key === 'd') {
      s.actions.toggleDeck();
    } else if (key === 'm') {
      s.actions.toggleMap();
    } else if (!s.overlay && !s.mapView) {
      if (key === ' ' || key === 'enter') {
        s.actions.endTurn();
      } else if (/^[1-9]$/.test(key)) {
        s.actions.card(Number(key) - 1);
      }
    }
    redraw();
  }

  function handleKey(key) {
    handleKeyEvent({ key, repeat: false, preventDefault() {} });
  }

  window.addEventListener('keydown', handleKeyEvent);
  return { click: clickAt, key: handleKey };
}
