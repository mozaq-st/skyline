// Puts the pill or notch skin into an Opensky app.asar, or refuses and changes nothing.
import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const added = {
  "app/notch.css": "notch.css",
  "app/notch.js": "notch.js",
  "app/notch-peak.svg": "notch-peak.svg",
  "app/controls/notch-review.css": "notch-review.css",
};
export const styles = ["pill", "notch"];
// Each piece of text must be there exactly once, or Opensky has changed.
const editsFor = (style) => ({
  "app/bar.html": [
    ['<link rel="stylesheet" href="bar.css" />', '<link rel="stylesheet" href="bar.css" /><link rel="stylesheet" href="notch.css" />'],
    ['<script src="settings.js"></script>', '<script src="settings.js"></script><script src="notch.js"></script>'],
  ],
  "app/controls/review.html": [
    ['<link rel="stylesheet" href="review.css" />', '<link rel="stylesheet" href="review.css" /><link rel="stylesheet" href="notch-review.css" />'],
  ],
  "app/bar-bounds.js": [
    ["const compact = { width: 240, height: 42 };", "const compact = { width: 480, height: 40 };"],
    ["this.top = area.y + 7;", "this.top = area.y;"],
    ["return this.last && { center: this.center, top: this.last.y };", "return this.last && { center: this.center, top: this.last.y + " + (style === "notch" ? 0 : 8) + " };"],
  ],
  "app/settings.js": [
    ['tip(tr("Opens and hides Opensky from any app."))', 'tip("Starts and stops listening from any app. Ctrl Shift Space opens the bar for typing.")'],
  ],
  "app/native.js": [
    ["  const outer = lib.func(\"int GetWindowRect(void *, void *)\");", "  const outer = lib.func(\"int GetWindowRect(void *, void *)\");\n  const rootOf = lib.func(\"void *GetAncestor(void *, uint32_t)\");"],
    [
      "    resize: (handle, width, height) =>",
      `    // Pill skin: what is behind these points? 0 the desktop, 1 an app,
    // 2 an app that fills the whole screen.
    behind(points, display) {
      let found = null; // Null when Opensky itself covers them all.
      for (const point of points) {
        const window = rootOf(windowAt(point), 2);
        if (!window) continue;
        const id = Buffer.alloc(4);
        owner(window, id);
        if (id.readUInt32LE() === process.pid) continue;
        if (["Progman", "WorkerW", "Shell_TrayWnd"].includes(className(window))) {
          found = Math.max(found ?? 0, 0);
          continue;
        }
        const data = Buffer.alloc(16);
        if (!outer(window, data)) continue;
        const area = rectangle(data);
        const full = ["x", "y", "width", "height"].every((side) => area[side] === display[side]);
        found = Math.max(found ?? 0, full ? 2 : 1);
      }
      return found;
    },
    resize: (handle, width, height) =>`,
    ],
  ],
  "app/main.js": [
    ['ipcMain.on("resize", (event, width, height) => {', 'ipcMain.on("resize", (event, width, height, part) => {'],
    [
      "  position({ width, height });",
      `  position({ width, height });
  // Pill skin: the window stays put, and only this part of it is there.
  if (Array.isArray(part) && part.length === 4 && part.every(Number.isFinite)) {
    const [x, y, w, h] = part.map(Math.round);
    bar.setShape([{ x, y, width: Math.max(1, w), height: Math.max(1, h) }]);
  }`,
    ],
    [
      `    if (process.platform === "win32")\n      stopActiveWatch = watchActiveWindow(bar, () => {`,
      `      // Pill skin: tell the bar whether an app is behind it.
      let behind = 0;
      setInterval(() => {
        if (bar.isDestroyed() || !bar.isVisible() || !layout.last) return;
        try {
          const { x, y, width } = layout.last;
          const middle = x + width / 2;
          const next = driver.behind(
            [middle - 125, middle + 125].map((at) =>
              screen.dipToScreenPoint({ x: Math.round(at), y: y + 24 }),
            ),
            screen.dipToScreenRect(null, screen.getDisplayMatching(layout.last).bounds),
          );
          if (next !== null && next !== behind) ui("behind", (behind = next));
        } catch {
          // Without an answer, the pill stays as it is.
        }
      }, 250).unref?.();
    if (process.platform === "win32")
      stopActiveWatch = watchActiveWindow(bar, () => {`,
    ],    [
      "    hotkey = new Hotkey(globalShortcut, toggle, {",
      `    // Notch skin: the main shortcut talks, a second one types.
    let startingTalk = 0;
    const talk = () => {
      if (!config.onboarded || setup?.active || config.voice === false)
        return toggle();
      // The microphone takes a moment. A second press then has to cancel it.
      const starting = performance.now() - startingTalk < 1500;
      startingTalk = 0;
      if (voice || busy || starting) return stop();
      const mine = (startingTalk = performance.now());
      show({ listen: false }).then(() => {
        if (mine === startingTalk && !voice && !busy) ui("listen");
      });
    };
    const write = () => {
      if (!config.onboarded || setup?.active) return toggle();
      if (!voice && bar.isVisible() && bar.isFocused()) return toggle();
      // A running task or an open question carries on.
      if (voice && !busy) stop();
      show({ listen: false });
    };
    typeShortcut = (on) => {
      const keys = "Control+Shift+Space";
      if (hotkey.current === keys) return;
      if (!on) globalShortcut.unregister(keys);
      else if (!globalShortcut.isRegistered(keys) && !globalShortcut.register(keys, write))
        console.warn("Another app uses " + keys);
    };
    hotkey = new Hotkey(globalShortcut, talk, {`,
    ],
    ["const layout = new BarBounds();", "const layout = new BarBounds();\nlet typeShortcut = () => {};"],
    ["        shortcut = value;\n", "        shortcut = value;\n        typeShortcut(true);\n"],
    ['  if (action === "record") return hotkey.pause();', '  if (action === "record") {\n    typeShortcut(false);\n    return hotkey.pause();\n  }'],
    ["  // A failed change or cancellation may also lose the original registration.", "  typeShortcut(true);\n  // A failed change or cancellation may also lose the original registration."],
  ],
});

export function open(file) {
  const all = fs.readFileSync(file);
  const size = all.readUInt32LE(4);
  const header = JSON.parse(all.toString("utf8", 16, 16 + all.readUInt32LE(12)));
  return { all, header, data: all.subarray(8 + size) };
}
const find = (header, name) =>
  name.split("/").reduce((node, part) => node?.files?.[part], header);
const read = ({ header, data }, name) => {
  const entry = find(header, name);
  if (!entry || entry.offset === undefined) throw Error(`${name} is missing.`);
  return data.toString("utf8", +entry.offset, +entry.offset + entry.size);
};
export const version = (asar) => JSON.parse(read(asar, "package.json")).version;
export const patched = (asar) => !!find(asar.header, "app/notch.js");

const sha = (bytes) => createHash("sha256").update(bytes).digest("hex");
function integrity(bytes) {
  const blockSize = 4 * 1024 * 1024;
  const blocks = [];
  for (let i = 0; i === 0 || i < bytes.length; i += blockSize)
    blocks.push(sha(bytes.subarray(i, i + blockSize)));
  return { algorithm: "SHA256", hash: sha(bytes), blockSize, blocks };
}
// A file that doesn't parse would keep Opensky from starting.
function check(name, text) {
  if (!name.endsWith(".js")) return;
  try {
    new vm.Script(`(function (exports, require, module) {${text}\n})`);
  } catch (error) {
    throw Error(`${name} would not run: ${error.message}`);
  }
}
// The same files make both styles.
function styled(file, style) {
  const text = fs.readFileSync(path.join(here, "skin", file), "utf8");
  if (style === "pill") return text;
  if (file === "notch.js") {
    const from = 'const STYLE = "pill";';
    if (!text.includes(from)) throw Error("skin/notch.js has no style to set.");
    return text.replace(from, 'const STYLE = "notch";');
  }
  if (file === "notch-review.css")
    return text + "main.surface {\n  border-radius: 0 0 20px 20px;\n}\n";
  return text;
}
export function patch(asar, style = "pill") {
  if (!styles.includes(style)) throw Error(`There is no style called ${style}.`);
  const header = structuredClone(asar.header);
  const parts = [asar.data];
  let end = asar.data.length;
  const put = (name, text) => {
    const bytes = Buffer.from(text);
    const at = name.lastIndexOf("/");
    find(header, name.slice(0, at)).files[name.slice(at + 1)] = {
      size: bytes.length,
      integrity: integrity(bytes),
      offset: String(end),
    };
    parts.push(bytes);
    end += bytes.length;
  };
  for (const [name, changes] of Object.entries(editsFor(style))) {
    let text = read(asar, name);
    for (const [from, to] of changes) {
      if (text.split(from).length !== 2)
        throw Error(`Opensky changed ${name}, so the skin no longer fits.`);
      text = text.replace(from, () => to);
    }
    check(name, text);
    put(name, text);
  }
  for (const [name, file] of Object.entries(added)) {
    const text = styled(file, style);
    check(name, text);
    put(name, text);
  }
  const json = Buffer.from(JSON.stringify(header));
  const padded = Math.ceil(json.length / 4) * 4;
  const head = Buffer.alloc(16 + padded);
  head.writeUInt32LE(4, 0);
  head.writeUInt32LE(padded + 8, 4);
  head.writeUInt32LE(padded + 4, 8);
  head.writeUInt32LE(json.length, 12);
  json.copy(head, 16);
  return Buffer.concat([head, ...parts]);
}
