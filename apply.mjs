// node apply.mjs pill     put the pill on the installed Opensky
// node apply.mjs notch    put the notch on it instead
// node apply.mjs remove   put the official files back
import { execFileSync, spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { open, patch, patched, styles, version } from "./patch.mjs";

const folder =
  process.env.OPENSKY_DIR ||
  path.join(process.env.LOCALAPPDATA, "Programs", "opensky");
const exe = path.join(folder, "Opensky.exe");
const target = path.join(folder, "resources", "app.asar");
const choice = process.argv[2] ?? "pill";
const remove = choice === "remove";
const pause = (ms) => new Promise((r) => setTimeout(r, ms));

const updater = path.join(process.env.LOCALAPPDATA, "opensky-updater") + path.sep;
const installer = /^(opensky-.*setup|uninstall opensky|old-uninstaller|au_|un_[a-z])$/i;
// Opensky itself, or an update that installs itself after Opensky closes.
function inUse() {
  const out = execFileSync(
    "powershell",
    ["-NoProfile", "-Command", "Get-Process | ForEach-Object { $_.ProcessName + '|' + $_.Path }"],
    { encoding: "utf8" },
  );
  return out.split(/\r?\n/).some((line) => {
    const [name, file = ""] = line.toLowerCase().split("|");
    return (
      file === exe.toLowerCase() ||
      file.startsWith(updater.toLowerCase()) ||
      installer.test(name)
    );
  });
}
function state() {
  try {
    const { size, mtimeMs } = fs.statSync(target);
    return fs.existsSync(exe) ? size + "@" + mtimeMs : "";
  } catch {
    return "";
  }
}
// Nothing running and the files untouched, for several seconds in a row.
async function quiet() {
  let before = "";
  for (let calm = 0; calm < 6; ) {
    const now = inUse() ? "" : state();
    calm = now && now === before ? calm + 1 : 0;
    before = now;
    await pause(1000);
  }
  return before;
}
// The backup sits beside the file it came from. An update clears it away
// together with the version it belongs to. Work everything out before touching the installed file.
function prepare() {
  const now = open(target);
  const name = version(now);
  const backup = path.join(folder, "resources", `official-${name}.asar`);
  if (patched(now) && !fs.existsSync(backup))
    throw Error(`The backup for ${name} is missing. Reinstall Opensky to start clean.`);
  const official = patched(now) ? open(backup) : now;
  if (patched(official) || version(official) !== name)
    throw Error("The backup doesn't match this version of Opensky.");
  if (remove) return { name, bytes: official.all };
  const bytes = patch(official, choice);
  if (!patched(now)) {
    fs.writeFileSync(backup, now.all);
    if (!fs.readFileSync(backup).equals(now.all)) throw Error("The backup didn't save correctly.");
  }
  return { name, bytes };
}
try {
  if (!remove && !styles.includes(choice))
    throw Error(`Choose ${styles.join(", ")} or remove.`);
  if (process.platform !== "win32") throw Error("This skin is for Windows.");
  if (!fs.existsSync(target)) throw Error("Opensky isn't installed in " + folder);
  prepare();
  if (inUse())
    console.log("Waiting for Opensky to close. Right-click its tray icon and choose Quit.");
  // Quitting can install an update, so wait for that and read the files again.
  const settled = await quiet();
  const { name, bytes } = prepare();
  fs.writeFileSync(target + ".new", bytes);
  if (inUse() || state() !== settled) {
    fs.rmSync(target + ".new");
    throw Error("Opensky started or changed meanwhile. Try again.");
  }
  fs.renameSync(target + ".new", target);
  console.log(remove ? `Official look restored on Opensky ${name}.` : `The ${choice} is on Opensky ${name}.`);
  if (!process.env.OPENSKY_DIR) spawn(exe, { detached: true, stdio: "ignore" }).unref();
} catch (error) {
  console.error("Nothing was changed. " + error.message);
  process.exitCode = 1;
}
