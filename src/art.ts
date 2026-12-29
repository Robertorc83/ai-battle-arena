// A 480 x 112 pixel coastline drawn in back-to-front layers.
export function coast(canvas: HTMLCanvasElement | null) {
  if (!canvas) return;
  const c = canvas.getContext("2d")!;
  let seed = 39;
  function rand(n: number) {
    seed = (seed * 16807) % 2147483647;
    return Math.floor((seed / 2147483647) * n);
  }
  function box(x: number, y: number, w: number, h: number, color: string) {
    c.fillStyle = color;
    c.fillRect(Math.round(x), Math.round(y), w, h);
  }
  const sky = c.createLinearGradient(0, 0, 0, 80);
  ["#241953", "#473293", "#9b56ce", "#f779a9", "#ffad78", "#ffde8c"].forEach(
    (color, i) => sky.addColorStop(i / 5, color),
  );
  c.fillStyle = sky;
  c.fillRect(0, 0, 480, 90);
  for (let i = 0; i < 150; i++) {
    const x = rand(480),
      y = rand(46);
    box(x, y, 1, 1, "#ffe5fc93");
    if (i % 14 === 0) {
      box(x - 1, y, 3, 1, "#fff0d9");
      box(x, y - 1, 1, 3, "#fff0d9");
    }
  }
  for (let i = 0; i < 26; i++) {
    const x = rand(490),
      y = 15 + rand(48);
    for (let j = 0; j < 8; j++)
      box(
        x + rand(35),
        y + rand(4),
        5 + rand(22),
        1 + rand(2),
        y > 41 ? "#ffd69f65" : "#db83e340",
      );
  }
  for (let y = -16; y <= 16; y++) {
    const w = Math.round(Math.sqrt(268 - y * y));
    if (![6, 10, 13].includes(y))
      box(327 - w, 58 + y, 2 * w, 1, y < 4 ? "#fff4bf" : "#ffdf91");
  }
  for (let i = 0; i < 6; i++) {
    const x = 280 + rand(92),
      y = 24 + rand(22);
    box(x, y, 2, 1, "#42245a");
    box(x + 2, y + 1, 2, 1, "#42245a");
    box(x + 4, y, 2, 1, "#42245a");
  }
  for (let x = 220; x < 480; x++)
    box(x, 74 + 4 * Math.sin(x / 14) + Math.sin(x / 3), 1, 10, "#a45eab");
  for (let y = 79; y < 112; y++) {
    box(
      0,
      y,
      480,
      1,
      ["#ec87ac", "#ba69bf", "#8955b7", "#5d42a4", "#382e75"][
        Math.floor((y - 79) / 7)
      ],
    );
    for (let i = 0; i < 50; i++) box(rand(480), y, rand(10), 1, "#ffc2ce55");
    for (let i = 0; i < 6; i++)
      box(311 + rand(30), y, 1 + rand(12), 1, y < 90 ? "#ffda94" : "#ff9494");
  }
  for (let layer = 0; layer < 3; layer++) {
    const start = [349, 368, 389][layer],
      ground = [78, 85, 96][layer];
    const dark = ["#78478f", "#432970", "#211946"][layer];
    for (let x = start; x < 480; x++) {
      const y = ground + Math.sin(x / 8) * 2 + rand(2);
      box(x, y, 1, Math.floor((x - start) * 0.37) + 3, dark);
    }
    for (let x = start + 6; x < 483;) {
      const w = 6 + rand(8) + layer * 3,
        h = 6 + rand(13 + Math.floor((x - start) * 0.35));
      const y = ground - h;
      box(x, y, w, h + 3, dark);
      box(x + 2, y - 2, w - 4, 2, dark);
      box(x, y, 2, h, "#ec8299");
      for (let j = y + 2; j < ground; j += 4)
        for (let k = x + 3; k < x + w - 1; k += 3)
          box(
            k,
            j,
            2,
            2,
            ["#ffce87", "#f18fad", "#9863ba", dark, dark][rand(5)],
          );
      if (rand(3) === 0) box(x + 4, y - 8, 1, 8, dark);
      x += w + rand(4);
    }
  }
  function palm(x: number, y: number, h: number) {
    const ink = "#161333";
    for (let j = 0; j < h; j++)
      box(x + ((j * j) / h) * 0.16, y + j, 2 + Math.floor(j / 24), 1, ink);
    for (let i = -4; i <= 4; i++) {
      const dx = i > 0 ? 1 : -1;
      const length = h * (0.18 + Math.abs(i) * 0.045);
      for (let j = 0; j < length; j++) {
        const yy =
          y + ((0.55 * j * j) / length - j * (1.42 - Math.abs(i) * 0.29));
        box(x + j * dx, yy, 2, 2 + rand(4), ink);
      }
    }
  }
  for (const [x, y, h] of [
    [458, 17, 98],
    [432, 50, 65],
    [405, 68, 46],
    [379, 74, 28],
    [471, 48, 75],
  ])
    palm(x, y, h);
  for (let x = 372; x < 480; x++)
    box(x, 113 - (x - 372) * 0.23 - rand(5), 1, 35, "#161333");
  const shade = c.createLinearGradient(0, 0, 340, 0);
  shade.addColorStop(0, "#15132e");
  shade.addColorStop(0.57, "#1b1639fa");
  shade.addColorStop(0.78, "#211942cf");
  shade.addColorStop(1, "#26184800");
  c.fillStyle = shade;
  c.fillRect(0, 0, 480, 112);
}
