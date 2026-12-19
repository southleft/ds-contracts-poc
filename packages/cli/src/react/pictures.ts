// Holds a component beside its set as pictures (0162): the browser's picture of each mount, and Figma's of the variant it goes with.
import type { FigmaPicture } from "@dsc/core";

type Page = <T = unknown>(method: string, params?: object) => Promise<T>;
type Evaluate = <T>(expression: string) => Promise<T>;

/** Room around a component, for a shadow or an outline that lies outside it. */
const ROOM = 12;
/**
 * The two ways a picture is held: the pixels around one that are taken together with it, how far apart the two may then be, of 255, and which share
 * that may be of all the difference there is around it. Letters that the two draw each their own way stay under both. The first sees a line or an
 * edge. The second sees faint words that are not there: light letters on dark are thinner in Figma, by less than a third of what they stand out.
 */
const WAYS = [[1, 48, 0], [3, 20, 1 / 3]];
/**
 * The third way, with no blur, for what is thin (0179): how much stands out beside a pixel in one picture where nothing does in the other, of 255,
 * how little "nothing" is, and within how many pixels. A line one pixel wide that is elsewhere, or missing, is hardly there once blurred.
 */
const ALONE_BY = [24, 6, 8];
/**
 * And a faint mark on a flat box (0335): what stands out beside a pixel by more than this and at most the first of ALONE_BY, where the pixel itself is
 * as far from the other picture's and that one is flat (under 2 of 255) within 2 pixels. Base Web's light tick on its disabled box is under the rest.
 */
const FAINT = 8;
/** How far apart two sizes may be, in pixels or in percent, to be laid on one another: words in another font make a box that hugs a little wider. */
const NEAR = 4;
/** The same for words in a font one side does not have, as a share of their width. */
const WORDS = 0.15;
/** How many such pixels a variant may have and still look the same. */
export const SAME = 20;

/**
 * In the page: only the components are left on it, each with room around it. Gives where each one stands, and where its words do. One that fills a
 * box no width is declared for (0050) is given the width its set has. The focus ring a browser draws of its own is not the component's (0222), and each
 * stands on a whole pixel: beside one with a part of a pixel in its height, the next was smeared over two rows. What stands in a slot is as large as Figma's
 * stand-in there (0225), found by the key its element was given (`dsc-slot-`), which React keeps with the element.
 */
const ALONE = `(wide, high, stood) => {
  for (const el of [document.documentElement, document.body]) el.style.cssText += ";margin:0!important;padding:0!important;background:none!important";
  for (const el of document.querySelectorAll("[data-dsc-at]")) el.style.cssText += ";margin:${6 * ROOM}px!important;display:flow-root!important;opacity:0";
  const hosts = wide.map((_, index) => document.querySelector('[data-dsc="' + index + '"]'));
  const over = hosts.map((host) => (host.style.width ? -1 : (host.firstElementChild?.getBoundingClientRect().width ?? 0) - host.clientWidth));
  hosts.forEach((host, index) => over[index] > -1 && (host.style.width = wide[index] - over[index] + "px"));
  const within = (el, key, own = el[Object.keys(el).find((name) => name.startsWith("__reactFiber$"))]) => {
    for (let at = own; at && (at === own || typeof at.type !== "string"); at = at.return) if (at.key === key) return true;
  };
  hosts.forEach((host, index) => stood[index].forEach(([slot, side, size]) => [...host.querySelectorAll("*")].filter((el) => within(el, "dsc-slot-" + slot)).forEach((el) => (el.style.setProperty("box-sizing", "border-box", "important"), el.style.setProperty(side, size + "px", "important")))));
  // What covers the window covers its host, which is as large as the set (0228).
  hosts.forEach((host, index) => host.firstElementChild && getComputedStyle(host.firstElementChild).position === "fixed" && (host.style.cssText += ";transform:translate(0);width:" + wide[index] + "px;height:" + high[index] + "px"));
  for (const el of document.querySelectorAll("[data-dsc] *")) if (getComputedStyle(el).outlineStyle === "auto") el.style.setProperty("outline", "none", "important");
  const blocks = [...document.querySelectorAll("[data-dsc-at]")], whole = blocks.map((el) => Math.ceil(el.getBoundingClientRect().height));
  blocks.forEach((el, index) => (el.style.height = whole[index] + "px"));
  return hosts.map((host) => {
    const el = host.firstElementChild;
    const words = [], glyphs = [];
    // Only words that are seen (0362): a label kept at opacity 0 under a loader is no room to leave out.
    const seen = (el) => getComputedStyle(el).visibility === "visible" && !(function up(at) { return at && at !== host && (getComputedStyle(at).opacity === "0" || up(at.parentElement)); })(el);
    // Three letters or more drawn no wider than one letter are an icon font's glyph, not words (0389): another font there is another icon.
    // So is one character of a private-use area (0397), however wide.
    const glyph = (node, rect) => (node.data.trim().length >= 3 && rect.width <= 1.1 * parseFloat(getComputedStyle(node.parentElement).fontSize)) || /^[\\u{e000}-\\u{f8ff}\\u{f0000}-\\u{10ffff}]$/u.test(node.data.trim());
    for (const walk = document.createTreeWalker(host, NodeFilter.SHOW_TEXT), range = document.createRange(); walk.nextNode(); ) seen(walk.currentNode.parentElement) && (range.selectNodeContents(walk.currentNode), (glyph(walk.currentNode, range.getBoundingClientRect()) ? glyphs : words).push(...range.getClientRects()));
    for (let at = el?.parentElement; at && at !== document.body; at = at.parentElement) at.style.setProperty("background", "none", "important");
    const box = el?.getBoundingClientRect();
    return box && { x: Math.round(box.x + scrollX), y: Math.round(box.y + scrollY), width: box.width, height: box.height, words: words.map((one) => [one.x - box.x, one.y - box.y, one.width, one.height].map(Math.round)), glyphs: glyphs.map((one) => [one.x - box.x, one.y - box.y, one.width, one.height].map(Math.round)) };
  });
}`;

/**
 * In the page: how many pixels of two pictures are far apart. Both lie on the same gray, which is neither white nor black, and are blurred, a
 * little and then more (WAYS): the larger count stands. A pixel counts where nothing within a pixel of it in the other picture is near its color, asked both ways: so a line that is missing on
 * either side counts, and one that stands a fraction of a pixel off does not. `lettered`: where words stand is left out, for a font one side lacks,
 * and what they push along may stand further along the row by as much as they may be wider, strip by strip (0226).
 */
const HOLD = `async (web, figma, box, width, height, lettered) => {
  const draw = async (data, x, y, wide, high) => {
    const context = new OffscreenCanvas(width, height).getContext("2d", { willReadFrequently: true });
    context.fillStyle = "#808080";
    context.fillRect(0, 0, width, height);
    const picture = data && (await createImageBitmap(await (await fetch("data:image/png;base64," + data)).blob()));
    if (picture) context.drawImage(picture, x, y, picture.width * wide, picture.height * high);
    return context.getImageData(0, 0, width, height).data;
  };
  const soft = (from, reach) => {
    const to = new Float32Array(width * height * 3);
    for (let row = reach; row < height - reach; row++) for (let col = reach; col < width - reach; col++) for (let c = 0; c < 3; c++) {
      let sum = 0;
      for (let dy = -reach; dy <= reach; dy++) for (let dx = -reach; dx <= reach; dx++) sum += from[((row + dy) * width + col + dx) * 4 + c];
      to[(row * width + col) * 3 + c] = sum / (2 * reach + 1) ** 2;
    }
    return to;
  };
  const [wide, high] = ["width", "height"].map((size) => (box && figma[size] > 1 && Math.abs(box[size] - figma[size]) <= Math.max(${NEAR}, box[size] * (lettered ? ${WORDS} : ${NEAR / 100})) ? box[size] / figma[size] : 1));
  const [there, gone, near] = ${JSON.stringify(ALONE_BY)};
  const mine = await draw(web, 0, 0, 1, 1), reaches = [0, ...${JSON.stringify(WAYS.map(([reach]) => reach))}], softs = reaches.map((reach) => soft(mine, reach));
  const apart = (one, other, row, col) => {
    let least = 255;
    for (let dy = -1; dy < 2; dy++) for (let dx = -1; dx < 2; dx++) {
      const [at, by] = [(row * width + col) * 3, ((row + dy) * width + col + dx) * 3];
      least = Math.min(least, Math.max(Math.abs(one[at] - other[by]), Math.abs(one[at + 1] - other[by + 1]), Math.abs(one[at + 2] - other[by + 2])));
    }
    return least;
  };
  const around = (one, row, col, edge, reach = 7) => Math.max(...[0, 1, 2].map((c) => {
    let [low, high] = [255, 0];
    for (let y = Math.max(edge, row - reach); y <= Math.min(height - edge - 1, row + reach); y++) for (let x = Math.max(edge, col - reach); x <= Math.min(width - edge - 1, col + reach); x++) {
      const value = one[(y * width + x) * 3 + c];
      [low, high] = [Math.min(low, value), Math.max(high, value)];
    }
    return high - low;
  }));
  // Words in another font are a share wider or narrower, from either end.
  const among = (row, col) => lettered && box?.words.some(([x, y, w, h]) => Math.abs(col - ${ROOM} - x - w / 2) <= w * ${0.5 + WORDS} + 2 && Math.abs(row - ${ROOM} - y - h / 2) <= h / 2 + 3);
  const alone = (one, other, row, col) => around(one, row, col, 0, 1) > there && around(other, row, col, 0, near) < gone;
  const faint = (one, other, row, col, by = around(one, row, col, 0, 1), at = (row * width + col) * 3) => by > ${FAINT} && by <= there && around(other, row, col, 0, 2) < 2 && [0, 1, 2].some((c) => Math.abs(one[at + c] - other[at + c]) > ${FAINT});
  // How many pixels of each column are far apart, in each of the three ways, with Figma's picture so many pixels further along.
  const columns = async (step) => {
    const theirs = await draw(figma.png, ${ROOM} + Math.round(figma.x * wide) + step, ${ROOM} + Math.round(figma.y * high), wide, high);
    return reaches.map((reach, way) => {
      const [a, b, edge, far] = [softs[way], soft(theirs, reach), reach + 1, new Float32Array(width)];
      const [, most, share] = [[], ...${JSON.stringify(WAYS)}][way];
      for (let row = edge; row < height - edge; row++) for (let col = edge; col < width - edge; col++) {
        if (among(row, col)) continue;
        if (!way) { if (alone(a, b, row, col) || alone(b, a, row, col) || faint(a, b, row, col) || faint(b, a, row, col)) far[col]++; continue; }
        const by = Math.max(apart(a, b, row, col), apart(b, a, row, col));
        if (by > most && by > share * Math.max(around(a, row, col, edge), around(b, row, col, edge))) far[col]++;
      }
      return far;
    });
  };
  const sum = (list) => Math.round(list.reduce((all, one) => all + one, 0));
  const strips = (far) => far.map((_, col) => { const strip = far.slice(Math.max(0, col - 8), col + 9); return strip.reduce((all, one) => all + one, 0) / strip.length; });
  let best = await columns(0), count = Math.max(...best.map(sum));
  const push = lettered ? Math.min(${ROOM}, Math.ceil(Math.max(0, ...(box?.words ?? []).map((word) => word[2])) * ${WORDS})) : 0;
  if (push && count > ${SAME}) best = best.map(strips);
  for (let step = 1; step <= push && count > ${SAME}; step++) for (const way of [step, -step]) {
    const now = (await columns(way)).map(strips);
    // The component's own edges are where they are, however wide its words (0226).
    best = best.map((one, at) => one.map((far, col) => (col > ${ROOM} + 8 && col < ${ROOM} + box.width - 8 ? Math.min(far, now[at][col]) : far)));
    count = Math.max(...best.map(sum));
  }
  // A word is missing where Figma's picture has ink in less than half as many columns as the browser's, over the room words in another font may
  // take: no words, or an ellipsis in their place (0266).
  const inked = (one, [x, y, w, h], by, least) => {
    let n = 0;
    for (let col = Math.max(0, Math.floor(x - by)) + ${ROOM}; col < Math.min(box.width, Math.ceil(x + w + by)) + ${ROOM}; col++) {
      let most = 0;
      for (let c = 0; c < 3; c++) {
        let [low, high] = [255, 0];
        for (let row = Math.max(0, y - (by && 3)) + ${ROOM}; row < Math.min(box.height, y + h + (by && 3)) + ${ROOM}; row++) [low, high] = [Math.min(low, one[(row * width + col) * 3 + c]), Math.max(high, one[(row * width + col) * 3 + c])];
        most = Math.max(most, high - low);
      }
      if (most > least) n++;
    }
    return n;
  };
  const theirs = lettered && soft(await draw(figma.png, ${ROOM} + Math.round(figma.x * wide), ${ROOM} + Math.round(figma.y * high), wide, high), 0);
  for (const word of lettered ? box?.words ?? [] : []) {
    const mine = inked(softs[0], word, 0, there);
    if (mine && inked(theirs, word, word[2] * ${WORDS} + 2, there / 2) * 2 < mine) count += word[2] * word[3];
  }
  // An icon font's glyph is another icon where some of its pixels are far apart, however small the mark (0391): a tick where code has a dash.
  const plain = box?.glyphs.length && soft(await draw(figma.png, ${ROOM} + Math.round(figma.x * wide), ${ROOM} + Math.round(figma.y * high), wide, high), 0);
  for (const [x, y, w, h] of plain ? box.glyphs : []) {
    let n = 0;
    for (let row = Math.max(0, y) + ${ROOM}; row < Math.min(box.height, y + h) + ${ROOM}; row++) for (let col = Math.max(0, x) + ${ROOM}; col < Math.min(box.width, x + w) + ${ROOM}; col++) if (Math.max(apart(softs[0], plain, row, col), apart(plain, softs[0], row, col)) > 96) n++;
    if (n >= 6) count += w * h;
  }
  // A run of words with nothing before it in its row, not in the middle of the component, begins where the browser's does (0351): another
  // font changes how far words reach, not where they begin. Ink in Figma's picture just before it, where the browser's has none, moved it.
  for (const word of lettered ? box?.words ?? [] : []) {
    const [x, y, w, h] = word;
    if (Math.abs(x + w / 2 - box.width / 2) <= 2 || box.words.some((other) => other !== word && other[0] + other[2] <= x + 1 && Math.abs(other[1] - y) < h / 2)) continue;
    const ink = (one, col) => [0, 1, 2].some((c) => { let [low, high] = [255, 0]; for (let row = Math.max(0, y) + ${ROOM}; row < Math.min(box.height, y + h) + ${ROOM}; row++) [low, high] = [Math.min(low, one[(row * width + col) * 3 + c]), Math.max(high, one[(row * width + col) * 3 + c])]; return high - low > there; });
    let [sooner, mine] = [0, 0];
    for (let col = Math.max(0, Math.floor(x) - 6) + ${ROOM}; col < Math.max(0, Math.floor(x) - 2) + ${ROOM}; col++) [sooner, mine] = [sooner + (ink(theirs, col) ? 1 : 0), mine + (ink(softs[0], col) ? 1 : 0)];
    if (sooner >= 3 && !mine) count += w * h;
  }
  return count;
}`;

/** How many pixels of each mount on the page are far from its variant's picture. A mount that shows nothing is held as an empty picture. */
export async function holdPictures(page: Page, evaluate: Evaluate, pictures: FigmaPicture[], lettered = false): Promise<number[]> {
  await page("Emulation.setDefaultBackgroundColorOverride", { color: { r: 0, g: 0, b: 0, a: 0 } });
  const boxes = await evaluate<({ x: number; y: number; width: number; height: number } | null)[]>(`(${ALONE})(${JSON.stringify(pictures.map((one) => one.width))}, ${JSON.stringify(pictures.map((one) => one.height))}, ${JSON.stringify(pictures.map((one) => one.stood ?? []))})`);
  // On a Mac a browser thickens letters as it paints them, and Figma does not (0190).
  await evaluate(`void (document.head.appendChild(document.createElement("style")).textContent = "* { -webkit-font-smoothing: antialiased !important; }")`);
  const far: number[] = [];
  for (const [index, figma] of pictures.entries()) {
    const box = boxes[index];
    // One at a time: what a component lays over the whole page would lie over every other one's picture.
    await evaluate(`document.querySelectorAll("[data-dsc-at]").forEach((el, at) => (el.style.opacity = at === ${index} ? "1" : "0"))`);
    const [width, height] = (["width", "height"] as const).map((size) => Math.ceil(Math.max(box?.[size] ?? 0, figma[size])) + 2 * ROOM) as [number, number];
    const web = box ? (await page<{ data: string }>("Page.captureScreenshot", { format: "png", captureBeyondViewport: true, clip: { x: box.x - ROOM, y: box.y - ROOM, width, height, scale: 1 } })).data : "";
    far.push(await evaluate<number>(`(${HOLD})(${JSON.stringify(web)}, ${JSON.stringify(figma)}, ${JSON.stringify(box)}, ${width}, ${height}, ${lettered})`));
  }
  return far;
}
