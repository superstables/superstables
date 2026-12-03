#!/usr/bin/env node
// Installs the client the ways people install it, each in an empty folder, and runs it there.
//
//   checkout   a copy of this checkout (tracked and untracked files, uncommitted changes included): npm ci, npm run build,
//              then the command through `npm exec` in the checkout, with --no, so npx never downloads a package of that name
//   tarball    npm pack in that checkout, then npm install <tgz> in an empty folder
//   global     the same tarball, npm install -g into an empty prefix, the way the README installs it from npm
//   registry   the same tarball served by a registry on 127.0.0.1 that reports it has a shrinkwrap, as registry.npmjs.org
//              does, then `npx --yes @superstables/client@<version>` with an empty npm cache. npm honours the shrinkwrap
//              only for a package that comes from a registry, so this is the route that shows what npx installs.
//   omit-dev   the same checkout after npm prune --omit=dev: no tsx, no budget-only packages, so budget runs dist/budget
//   git        npm install git+file://...#<commit> in an empty folder: npm clones, installs the dev packages, runs
//              `prepare` (the build) and installs what it packs. It installs HEAD, committed changes only.
//
// Each route runs, with SUPERSTABLES_HOME in a fresh temporary folder and the working directory an empty folder:
//   superstables --help, superstables find --help, superstables budget --help, superstables budget --version,
//   superstables budget doctor --rail evm   (no keys here: it reads the RPC, fails its key checks and must still end with
//                                            a RESULT line and exit 0 or 1, never a crash)
// and checks what the route must and must not install. Every command has a time limit, so nothing can hang.
//
// node scripts/install-check.mjs [checkout] [tarball] [global] [registry] [omit-dev] [git] [--keep]   (no route named: all six)

import { execFileSync, spawn, spawnSync } from "node:child_process";
import { copyFileSync, existsSync, lstatSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { isProduction } from "./shrinkwrap.mjs";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const ROUTES = ["checkout", "tarball", "global", "registry", "omit-dev", "git"];
const args = process.argv.slice(2);
const keep = args.includes("--keep");
const unknown = args.filter((a) => a !== "--keep" && !ROUTES.includes(a));
if (unknown.length) {
  console.error(`install-check: unknown argument ${unknown.join(" ")}. Routes: ${ROUTES.join(", ")}`);
  process.exit(2);
}
const wanted = args.filter((a) => ROUTES.includes(a));
const routes = wanted.length ? ROUTES.filter((r) => wanted.includes(r)) : ROUTES;
if (process.platform === "win32") {
  console.error("install-check: runs on Linux and macOS (and WSL)");
  process.exit(2);
}

const work = mkdtempSync(join(tmpdir(), "superstables-install-check-"));
const BUDGET_ONLY = ["@solana/web3.js", "mppx", "bs58", "@x402/fetch"];
const COMMAND_LIMIT_MS = 120_000;
const INSTALL_LIMIT_MS = 900_000;

// npm run sets npm_* variables (the calling project's config and paths); the installs here must not inherit them.
const cleanEnv = Object.fromEntries(Object.entries(process.env).filter(([k]) => !/^npm_/i.test(k)));

function sh(cmd, cmdArgs, cwd, env = cleanEnv) {
  console.log(`\n$ (cd ${cwd} && ${cmd} ${cmdArgs.join(" ")})`);
  execFileSync(cmd, cmdArgs, { cwd, stdio: "inherit", env, timeout: INSTALL_LIMIT_MS });
}

const failures = [];
const results = [];
function check(route, what, ok, detail = "") {
  results.push({ route, what, ok });
  console.log(`  ${ok ? "ok  " : "FAIL"}  ${what}${detail ? `: ${detail}` : ""}`);
  if (!ok) failures.push(`${route}: ${what}${detail ? `: ${detail}` : ""}`);
}

const emptyDir = (name) => {
  const d = join(work, name);
  mkdirSync(d, { recursive: true });
  return d;
};

/**
 * Runs the installed command and checks it. `superstables` is [program, ...args] that starts it.
 * `version` is a pattern the budget --version line must match: which build this route runs.
 */
function exercise(route, superstables, { version, cwd }) {
  const home = mkdtempSync(join(work, `home-${route}-`));
  const env = { ...cleanEnv, SUPERSTABLES_HOME: home };
  const run = (extra) => {
    const [cmd, ...pre] = superstables;
    console.log(`\n$ ${superstables.join(" ")} ${extra.join(" ")}`);
    const r = spawnSync(cmd, [...pre, ...extra], { cwd, env, encoding: "utf8", timeout: COMMAND_LIMIT_MS });
    const out = (r.stdout ?? "") + (r.stderr ?? "");
    process.stdout.write(out.split("\n").slice(0, 12).map((l) => `    ${l}`).join("\n") + "\n");
    if (r.error) console.log(`    (${r.error.message})`);
    console.log(`    exit ${r.status ?? r.signal}`);
    return r;
  };
  let r = run(["--help"]);
  check(route, "superstables --help", r.status === 0 && /Usage: superstables/.test(r.stdout), `exit ${r.status ?? r.signal}`);
  r = run(["find", "--help"]);
  check(route, "superstables find --help", r.status === 0 && /Usage: superstables find/.test(r.stdout), `exit ${r.status ?? r.signal}`);
  r = run(["budget", "--help"]);
  check(route, "superstables budget --help", r.status === 0 && /superstables budget setup/.test(r.stdout), `exit ${r.status ?? r.signal}`);
  r = run(["budget", "--version"]);
  check(route, "superstables budget --version", r.status === 0 && version.test(r.stdout), `exit ${r.status ?? r.signal}, want ${version}`);
  r = run(["budget", "doctor", "--rail", "evm"]);
  const last = (r.stdout ?? "").trimEnd().split("\n").pop() ?? "";
  let result = null;
  try { result = last.startsWith("RESULT {") ? JSON.parse(last.slice(7)) : null; } catch {}
  check(route, "superstables budget doctor --rail evm", (r.status === 0 || r.status === 1) && result?.command === "doctor", `exit ${r.status ?? r.signal}, ${result ? `RESULT state ${result.state}` : "no RESULT line"}`);
}

// name@version of every package under a node_modules folder, nested ones included; the client itself left out. `where`
// collects the node_modules folders each one was found in.
function installedVersions(nodeModules, where = new Map()) {
  const found = new Set();
  const walk = (dir) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      if (entry.name.startsWith(".") || !(entry.isDirectory() || entry.isSymbolicLink())) continue;
      const folders = entry.name.startsWith("@") ? readdirSync(join(dir, entry.name)).map((n) => join(dir, entry.name, n)) : [join(dir, entry.name)];
      for (const folder of folders) {
        let pkg;
        try { pkg = JSON.parse(readFileSync(join(folder, "package.json"), "utf8")); } catch { continue; }
        if (pkg.name !== "@superstables/client") {
          const id = `${pkg.name}@${pkg.version}`;
          found.add(id);
          where.set(id, [...(where.get(id) ?? []), dir]);
        }
        if (existsSync(join(folder, "node_modules"))) walk(join(folder, "node_modules"));
      }
    }
  };
  walk(nodeModules);
  return found;
}

// What the lockfile (package-lock.json, which the published npm-shrinkwrap.json is derived from) says an install of the
// client gets: its production entries (no dev, no optional peers).
const lockPackages = JSON.parse(readFileSync(join(root, "package-lock.json"), "utf8")).packages;
const tested = new Set(
  Object.entries(lockPackages)
    .filter(([k, v]) => k && isProduction(v))
    .map(([k, v]) => `${k.slice(k.lastIndexOf("node_modules/") + "node_modules/".length)}@${v.version}`),
);
// viem pins ws exactly; the lockfile's override (package.json) moves it to the version the lockfile names.
const viemWs = { pinned: `ws@${lockPackages["node_modules/viem"].dependencies.ws}`, overridden: `ws@${lockPackages["node_modules/ws"].version}` };

/**
 * Checks an installed @superstables/client: dist/budget with its notices, no budget-only packages. `nodeModules` is the
 * node_modules it was installed into; a global install puts the package's own dependencies in its own node_modules.
 * `fromShrinkwrap` is true for an install that npm resolved from the package's npm-shrinkwrap.json (a registry install):
 * npm then puts the client's dependencies in the client's own node_modules, which it does not for an install from a file.
 * `hasShrinkwrap` is false for the git route: npm runs `prepare` there and not `prepack`, so what it packs from the clone
 * has no shrinkwrap, and the install resolves its dependencies when it runs.
 */
function checkInstalled(route, nodeModules, { fromShrinkwrap = false, hasShrinkwrap = true } = {}) {
  const pkg = join(nodeModules, "@superstables", "client");
  check(route, "the package has dist/budget/cli.mjs", existsSync(join(pkg, "dist", "budget", "cli.mjs")));
  check(route, "the package has dist/budget/THIRD_PARTY_NOTICES.txt", existsSync(join(pkg, "dist", "budget", "THIRD_PARTY_NOTICES.txt")));
  check(route, "the package has no budget/ sources", !existsSync(join(pkg, "budget")));
  check(route, hasShrinkwrap ? "the package has npm-shrinkwrap.json" : "the package has no npm-shrinkwrap.json (git installs are not pinned)", existsSync(join(pkg, "npm-shrinkwrap.json")) === hasShrinkwrap);
  const present = BUDGET_ONLY.filter((p) => existsSync(join(nodeModules, p)) || existsSync(join(pkg, "node_modules", p)));
  check(route, "no budget-only package installed", present.length === 0, present.join(", "));
  if (fromShrinkwrap) check(route, "npm honoured the shrinkwrap: the client has its own node_modules", existsSync(join(pkg, "node_modules")));
  // A dependency range somewhere down the tree that a newer release now satisfies shows here, as a package that the
  // lockfile (the tested set) does not name.
  const nestedUnder = new Map();
  const got = installedVersions(nodeModules, nestedUnder);
  // The root override that gives x402 the client's zod (package.json) is the lockfile's, and npm applies a package's
  // overrides only when it is the root, and its shrinkwrap only for a registry install. A route that installs from a file
  // or a git URL therefore resolves x402's own `zod ^3` and nests a 3.x under @x402/*, and gives viem the ws it pins in
  // place of the overridden one. Those are the only differences it may have; the registry route, which npx runs, is held
  // to the lockfile exactly.
  const x402Zod = (p) => !fromShrinkwrap && /^zod@3\./.test(p) && nestedUnder.get(p)?.every((d) => /[\\/]node_modules[\\/]@x402[\\/][^\\/]+[\\/]node_modules$/.test(d));
  const viemPin = !fromShrinkwrap && got.has(viemWs.pinned);
  const extra = [...got].filter((p) => !tested.has(p) && !x402Zod(p) && !(viemPin && p === viemWs.pinned));
  const missing = [...tested].filter((p) => !got.has(p) && !(viemPin && p === viemWs.overridden));
  check(route, `installs exactly the production versions package-lock.json resolved${fromShrinkwrap ? " (the published shrinkwrap)" : ""}`, !extra.length && !missing.length, [...extra.map((p) => `+${p}`), ...missing.map((p) => `-${p}`)].join(" "));
}

// ---- the checkout copy: the files git knows about or would add, as they are on disk now ----------------------------
function copyCheckout(to) {
  const files = execFileSync("git", ["ls-files", "-z", "--cached", "--others", "--exclude-standard"], { cwd: root, encoding: "utf8" }).split("\0").filter(Boolean);
  for (const f of files) {
    const from = join(root, f);
    if (!existsSync(from) || lstatSync(from).isDirectory()) continue; // deleted, or a nested repository
    mkdirSync(dirname(join(to, f)), { recursive: true });
    copyFileSync(from, join(to, f));
  }
  return files.length;
}

const checkoutDir = join(work, "checkout");
let checkoutReady = false;
function prepareCheckout() {
  if (checkoutReady) return;
  const n = copyCheckout(checkoutDir);
  console.log(`\ninstall-check: copied ${n} files of this checkout to ${checkoutDir}`);
  sh("npm", ["ci", "--no-audit", "--no-fund"], checkoutDir); // prepare builds
  sh("npm", ["run", "build"], checkoutDir);
  checkoutReady = true;
}
const inCheckout = ["npm", "exec", "--prefix", checkoutDir, "--no", "--", "superstables"];

let tarball = null;
/** npm pack in the checkout copy, once: the file npm publish would upload. */
function packCheckout() {
  if (tarball) return tarball;
  prepareCheckout();
  const packs = emptyDir("packs");
  sh("npm", ["pack", "--pack-destination", packs], checkoutDir);
  tarball = join(packs, readdirSync(packs).find((f) => f.endsWith(".tgz")));
  return tarball;
}

/** Starts scripts/local-registry.mjs for the tarball; resolves to its URL once it listens. */
let registry = null;
async function startRegistry(tgz) {
  const child = spawn(process.execPath, [join(root, "scripts", "local-registry.mjs"), tgz], { stdio: ["ignore", "pipe", "inherit"] });
  registry = child;
  const url = await new Promise((done, fail) => {
    let out = "";
    child.stdout.on("data", (chunk) => {
      out += chunk;
      if (out.includes("\n")) done(out.trim());
    });
    child.on("error", fail);
    child.on("exit", (code) => fail(new Error(`the local registry exited (${code}) before it listened`)));
  });
  console.log(`\ninstall-check: local registry for ${tgz} at ${url}`);
  return url;
}
process.on("exit", () => registry?.kill());

const version = JSON.parse(execFileSync("node", ["-p", "JSON.stringify(require('./package.json').version)"], { cwd: root, encoding: "utf8" }));

for (const route of routes) {
  console.log(`\n==== ${route} ${"=".repeat(90 - route.length)}`);
  try {
    if (route === "checkout") {
      prepareCheckout();
      exercise(route, inCheckout, { version: /\(checkout: runs the TypeScript sources with tsx/, cwd: emptyDir("run-checkout") });
    }
    if (route === "tarball") {
      const tgz = packCheckout();
      const dir = emptyDir("install-tarball");
      sh("npm", ["install", "--no-audit", "--no-fund", tgz], dir);
      checkInstalled(route, join(dir, "node_modules"));
      exercise(route, [join(dir, "node_modules", ".bin", "superstables")], { version: new RegExp(`^superstables budget ${version.replace(/\./g, "\\.")} \\(standalone build`), cwd: emptyDir("run-tarball") });
    }
    if (route === "global") {
      const tgz = packCheckout();
      const prefix = emptyDir("install-global");
      sh("npm", ["install", "--global", "--prefix", prefix, "--no-audit", "--no-fund", tgz], emptyDir("from-global"));
      checkInstalled(route, join(prefix, "lib", "node_modules"));
      exercise(route, [join(prefix, "bin", "superstables")], { version: new RegExp(`^superstables budget ${version.replace(/\./g, "\\.")} \\(standalone build`), cwd: emptyDir("run-global") });
    }
    if (route === "registry") {
      const tgz = packCheckout();
      const url = await startRegistry(tgz);
      const cache = emptyDir("npm-cache-registry");
      const env = { ...cleanEnv, npm_config_cache: cache };
      sh("npx", ["--yes", `--@superstables:registry=${url}`, `@superstables/client@${version}`, "--help"], emptyDir("run-registry"), env);
      const installs = readdirSync(join(cache, "_npx"));
      check(route, "npx made one install in its cache", installs.length === 1, installs.join(", "));
      const nodeModules = join(cache, "_npx", installs[0], "node_modules");
      checkInstalled(route, nodeModules, { fromShrinkwrap: true });
      exercise(route, [join(nodeModules, ".bin", "superstables")], { version: new RegExp(`^superstables budget ${version.replace(/\./g, "\\.")} \\(standalone build`), cwd: emptyDir("run-registry-commands") });
    }
    if (route === "omit-dev") {
      prepareCheckout();
      sh("npm", ["prune", "--omit=dev", "--no-audit", "--no-fund"], checkoutDir);
      checkoutReady = false; // the dev packages are gone: a later route needing them reinstalls
      check(route, "no tsx in the pruned checkout", !existsSync(join(checkoutDir, "node_modules", ".bin", "tsx")));
      const present = BUDGET_ONLY.filter((p) => existsSync(join(checkoutDir, "node_modules", p)));
      check(route, "no budget-only package in the pruned checkout", present.length === 0, present.join(", "));
      exercise(route, ["node", join(checkoutDir, "dist", "cli", "main.js")], { version: /\(standalone build.*has no tsx/, cwd: emptyDir("run-omit-dev") });
    }
    if (route === "git") {
      // A clone of HEAD with a branch on it, so npm can fetch it by name whatever this checkout's HEAD is (detached in
      // CI) and nothing in this checkout changes.
      const sha = execFileSync("git", ["rev-parse", "HEAD"], { cwd: root, encoding: "utf8" }).trim();
      if (execFileSync("git", ["status", "--porcelain", "--untracked-files=no"], { cwd: root, encoding: "utf8" }).trim()) {
        console.log(`install-check: uncommitted changes are not part of this route: it installs HEAD (${sha.slice(0, 12)})`);
      }
      const src = join(work, "git-source");
      sh("git", ["clone", "--quiet", "--no-checkout", root, src], work);
      sh("git", ["branch", "install-check", sha], src);
      const dir = emptyDir("install-git");
      sh("npm", ["install", "--no-audit", "--no-fund", `git+${pathToFileURL(src).href}#install-check`], dir);
      checkInstalled(route, join(dir, "node_modules"), { hasShrinkwrap: false });
      exercise(route, [join(dir, "node_modules", ".bin", "superstables")], { version: new RegExp(`^superstables budget ${version.replace(/\./g, "\\.")} \\(standalone build, commit ${sha.slice(0, 7)}`), cwd: emptyDir("run-git") });
    }
  } catch (err) {
    check(route, "install", false, err.message.split("\n")[0]);
  }
}

console.log(`\n==== summary ${"=".repeat(84)}`);
for (const route of routes) {
  const mine = results.filter((r) => r.route === route);
  console.log(`  ${mine.every((r) => r.ok) && mine.length ? "ok  " : "FAIL"}  ${route} (${mine.filter((r) => r.ok).length}/${mine.length} checks)`);
}
// the local registry's child process and its stdout pipe would keep node running after the last route
registry?.kill();
if (keep) console.log(`\nkept ${work}`);
else rmSync(work, { recursive: true, force: true });
if (failures.length) {
  console.error(`\ninstall-check: ${failures.length} failed:\n  ${failures.join("\n  ")}`);
  process.exit(1);
}
