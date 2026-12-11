const { test, expect } = require('@playwright/test');

// grid.js is a pure module; it is loaded in the page because the panel serves it as an ES module.
async function grid(page, fn) {
  await page.goto('/panel/');
  return page.evaluate(async (src) => {
    const g = await import('./grid.js');
    return new Function('g', `return (${src})(g);`)(g);
  }, fn.toString());
}

test('with More rows on a tablet off, every screen keeps the 12 × 6 page', async ({ page }) => {
  const r = await grid(page, (g) => [
    g.gridForViewport(780, 360), g.gridForViewport(360, 780),
    g.gridForViewport(1024, 768), g.gridForViewport(768, 1024), g.gridForViewport(1280, 800),
  ]);
  expect(r).toEqual([
    { cols: 12, rows: 6, tablet: false, portrait: false },
    { cols: 6, rows: 6, tablet: false, portrait: true },
    { cols: 12, rows: 6, tablet: false, portrait: false },
    { cols: 6, rows: 6, tablet: false, portrait: true },
    { cols: 12, rows: 6, tablet: false, portrait: false },
  ]);
});

test('with More rows on a tablet on, the rows follow the tablet screen and match the editor presets', async ({ page }) => {
  const r = await grid(page, (g) => {
    const on = { tabletRows: true };
    return {
      phone: g.gridForViewport(780, 360, on),
      phoneUpright: g.gridForViewport(360, 780, on),
      nexus9: g.gridForViewport(1024, 768, on),
      nexus9Upright: g.gridForViewport(768, 1024, on),
      nexus9Design: g.designGrid(768, 1024, on),
      wide: g.gridForViewport(1280, 800, on),
      hd: g.gridForViewport(1280, 720, on).rows,
      tall: g.gridForViewport(1200, 800, on).rows,
      widePhone: g.gridForViewport(800, 360, on),
      max: g.MAX_ROWS,
    };
  });
  expect(r.phone).toEqual({ cols: 12, rows: 6, tablet: false, portrait: false });
  expect(r.phoneUpright).toEqual({ cols: 6, rows: 6, tablet: false, portrait: true });
  expect(r.nexus9).toEqual({ cols: 12, rows: 10, tablet: true, portrait: false });
  expect(r.nexus9Upright).toEqual({ cols: 12, rows: 6, tablet: true, portrait: true });
  expect(r.nexus9Design).toEqual({ cols: 12, rows: 10, tablet: true, portrait: false });
  expect(r.wide).toEqual({ cols: 12, rows: 8, tablet: true, portrait: false });
  expect([r.hd, r.tall]).toEqual([7, 9]); // the counts the editor's note gives as examples
  expect(r.widePhone).toEqual({ cols: 12, rows: 6, tablet: false, portrait: false });
  expect(r.nexus9.rows).toBeLessThanOrEqual(r.max);
});

test('widgets are placed, clipped or left out by the grid they land on', async ({ page }) => {
  const r = await grid(page, (g) => {
    const page = [{ id: 'top', x: 0, y: 0, w: 4, h: 2 }, { id: 'tablet', x: 0, y: 6, w: 4, h: 2 }, { id: 'edge', x: 4, y: 4, w: 4, h: 4 }];
    return {
      hidden: g.placeWidget({ x: 0, y: 6, w: 4, h: 2 }, 12, 6),
      kept: g.placeWidget({ x: 0, y: 6, w: 4, h: 2 }, 12, 10),
      clamped: g.placeWidget({ x: 10, y: 4, w: 4, h: 4 }, 12, 6),
      phone: g.widgetsOnGrid(page, 12, 6).map((w) => w.id),
      tablet: g.widgetsOnGrid(page, 12, 10).map((w) => w.id),
    };
  });
  expect(r.hidden).toBeNull();
  expect(r.kept).toEqual({ x: 0, y: 6, w: 4, h: 2 });
  expect(r.clamped).toEqual({ x: 10, y: 4, w: 2, h: 2 });
  expect(r.phone).toEqual(['top', 'edge']);
  expect(r.tablet).toEqual(['top', 'tablet', 'edge']);
});

test('upright, a widget wider than the columns keeps its area, so a 12 × 6 page fills the screen', async ({ page }) => {
  const r = await grid(page, (g) => {
    // a games page drawn on the 12 × 6 phone grid: a library card and a shortcuts grid across the page
    const lib = { x: 0, y: 0, w: 5, h: 2 }, keys = { x: 0, y: 2, w: 12, h: 4 };
    const six = g.portraitLayout([keys, lib], 6);
    const twelve = g.portraitLayout([keys, lib], 12);
    return {
      lib: six.pos.get(lib), keys: six.pos.get(keys), rows: six.rows,
      twelveKeys: twelve.pos.get(keys),
      sizes: [g.portraitSize({ w: 12, h: 6 }, 6), g.portraitSize({ w: 7, h: 6 }, 6), g.portraitSize({ w: 4, h: 3 }, 6)],
    };
  });
  expect(r.lib).toEqual({ x: 0, y: 0, w: 5, h: 2 });
  // before, the shortcuts were cut to 6 × 4 and the page stopped at row 6 of 12
  expect(r.keys).toEqual({ x: 0, y: 2, w: 6, h: 8 });
  expect(r.rows).toBe(12);
  expect(r.twelveKeys).toEqual({ x: 0, y: 2, w: 12, h: 4 });
  expect(r.sizes).toEqual([{ w: 6, h: 12 }, { w: 6, h: 7 }, { w: 4, h: 3 }]);
});

test('an upright place stays inside the 6 × 12 upright grid, and a widget without one is left off', async ({ page }) => {
  const r = await grid(page, (g) => [
    g.uprightPlace({ upright: { x: 0, y: 4, w: 6, h: 8 } }),
    g.uprightPlace({ upright: { x: 5, y: 11, w: 4, h: 3 } }),
    g.uprightPlace({ upright: { x: 0, y: 0, w: 9, h: 20 } }),
    g.uprightPlace({ x: 0, y: 0, w: 4, h: 2 }),
    g.uprightPlace({ upright: { x: 'a', y: 0, w: 1, h: 1 } }),
    [g.UPRIGHT_COLS, g.UPRIGHT_ROWS],
  ]);
  expect(r).toEqual([{ x: 0, y: 4, w: 6, h: 8 }, { x: 2, y: 9, w: 4, h: 3 }, { x: 0, y: 0, w: 6, h: 12 }, null, null, [6, 12]]);
});

test('half a landscape tablet in split screen packs into 8 columns and fills its height', async ({ page }) => {
  const r = await grid(page, (g) => {
    const on = { tabletRows: true };
    // a 12 × 8 tablet Home: four stats and the music on top, then pairs of 4-wide cards
    const home = [
      ...[0, 2, 4, 6].map((x) => ({ id: `stat${x}`, x, y: 0, w: 2, h: 1 })),
      { id: 'media', x: 8, y: 0, w: 4, h: 2 }, { id: 'clock', x: 0, y: 1, w: 4, h: 2 }, { id: 'html', x: 4, y: 1, w: 4, h: 2 },
      { id: 'crypto', x: 8, y: 2, w: 4, h: 3 }, { id: 'sessions', x: 0, y: 3, w: 4, h: 3 }, { id: 'projects', x: 4, y: 3, w: 4, h: 5 },
      { id: 'stocks', x: 8, y: 5, w: 4, h: 3 }, { id: 'duet', x: 0, y: 6, w: 4, h: 2 },
    ];
    const split = g.gridForViewport(679, 853, on);
    const packed = g.portraitLayout(home, split.cols);
    const cells = [...packed.pos.values()].reduce((n, p) => n + p.w * p.h, 0);
    return { split, upright: g.gridForViewport(768, 1024, on), off: g.gridForViewport(679, 853),
      rows: packed.rows, widths: [...packed.pos.values()].map((p) => p.w), placed: packed.pos.size, cells,
      six: g.portraitLayout([{ x: 0, y: 0, w: 4, h: 2 }], 6).rows };
  });
  expect(r.split).toEqual({ cols: 8, rows: 6, tablet: true, portrait: true });
  // a tablet held upright keeps its 12 columns, and without More rows on a tablet the 6 columns are as before
  expect(r.upright.cols).toBe(12);
  expect(r.off.cols).toBe(6);
  expect(r.placed).toBe(12);
  expect(r.widths).toEqual([2, 2, 2, 2, 4, 4, 4, 4, 4, 4, 4, 4]); // every widget keeps its width
  // the packed rows are the page: nothing is left empty below the last card
  expect(r.rows).toBeLessThanOrEqual(Math.ceil(r.cells / 8) + 1);
  expect(r.six).toBe(12); // a short page on 6 columns keeps the 6 × 12 upright page
});
