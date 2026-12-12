// Shared pointer and keyboard routes for players and automated drivers.

export function bindInput(
  canvas,
  s,
  redraw
) {
  const point =
    e => {
      const r = canvas.getBoundingClientRect();
      return {
        x: (e.clientX - r.left) * 1280 / r.width, y: (e.clientY - r.top) * 480 / r.height
      };
    };
  function clickAt(
    x,
    y
  ) {
    redraw();
    const hit = [...s.ui].reverse().find(r => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h);
    if (hit) {
      hit.action();
      redraw();
    }
    return !!hit;
  }
  canvas.addEventListener(
    'pointermove',
    e => {
      s.hover = point(e);
      canvas.style.cursor
        = s.ui.some(
          r => s.hover.x >= r.x && s.hover.x < r.x + r.w && s.hover.y >= r.y && s.hover.y < r.y + r.h
        )
          ? 'pointer'
          : 'default';
    }
  );
  canvas.addEventListener('pointerleave', () => s.hover = null);
  canvas.addEventListener(
    'pointerdown',
    e => {
      const p = point(e);
      canvas.focus();
      clickAt(p.x, p.y);
    }
  );
  function handleKeyEvent(
    e
  ) {
    if (e.repeat)
      return;
    const k = e.key.toLowerCase();
    if ([' ', 'enter', 'arrowleft', 'arrowright'].includes(k))
      e.preventDefault();
    if (k === 'escape') {
      s.overlay = null;
      if (s.mapView)
        s.mapView = false;
      s.selected = null;
    }
    else if (k === 'd')
        s.actions.toggleDeck();
      else if (k === 'm')
          s.actions.toggleMap();
        else if (!s.overlay && !s.mapView) {
            if (k === ' ' || k === 'enter')
              s.actions.endTurn();
            else if (/^[1-9]$/.test(k))
                s.actions.card(Number(k) - 1);
          }
    redraw();
  }
  function handleKey(
    k
  ) {
    handleKeyEvent({
      key: k, repeat: false, preventDefault() {
      }
    });
  }
  window.addEventListener('keydown', handleKeyEvent);
  return {
    click: clickAt, key: handleKey
  };
}
