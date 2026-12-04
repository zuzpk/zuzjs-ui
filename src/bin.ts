#!/usr/bin/env node

import { colors } from "@zuzjs/logger";
import { spawn } from "child_process";
import chokidar from "chokidar";
import { program } from "commander";
import fs from "fs";
import path, { basename } from "path";
import { fileURLToPath } from "url";
import builder from "./builder";
import styleGenerator from "./builder/style-generator";
import { cssDirect, cssProps } from "./builder/stylesheet";
import { writeStylesToDisk } from "./builder/write-styles";
import componentSnippets from "./snippets";
import { dynamic } from "./types/shared";

const cwd = process.cwd();

let isReady = false;

const defaultCssPath = path.join(cwd, `src`, `app`, `css`);
let cssPath = defaultCssPath;
let zuzcssPath = path.join(cssPath, `zuz.scss`);
let zuzmapPath = path.join(cssPath, `zuzmap.ts`);

const daemonDir = path.join(cwd, `.zuz`);
const daemonPidPath = path.join(daemonDir, `daemon.pid`);
const daemonLogPath = path.join(daemonDir, `daemon.log`);

const setCssPaths = (customCssPath?: string) => {
    cssPath = customCssPath
        ? (path.isAbsolute(customCssPath) ? customCssPath : path.resolve(cwd, customCssPath))
        : defaultCssPath;

    zuzcssPath = path.join(cssPath, `zuz.scss`);
    zuzmapPath = path.join(cssPath, `zuzmap.ts`);
};

const writeFiles = () => {
    writeStylesToDisk(zuzcssPath);
    builder.saveManifest(zuzmapPath);
};

const compareSemver = (a: string, b: string): number => {
    const pa = a.split(`.`).map((n) => parseInt(n, 10) || 0);
    const pb = b.split(`.`).map((n) => parseInt(n, 10) || 0);
    for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
        const diff = (pa[i] || 0) - (pb[i] || 0);
        if (diff !== 0) return diff;
    }
    return 0;
};

const checkUpdate = async () => {
    try {
        const __dirname = path.dirname(fileURLToPath(import.meta.url));
        const pkgPath = path.resolve(__dirname, `../package.json`);
        const pkg = JSON.parse(fs.readFileSync(pkgPath, `utf8`));

        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 3000);
        const response = await fetch(`https://registry.npmjs.org/@zuzjs/ui/latest`, {
            signal: controller.signal,
        });
        clearTimeout(timeout);

        const data = await response.json();
        const latest = String(data.version || ``).trim();
        const current = String(pkg.version || ``).trim();

        if (latest && compareSemver(latest, current) > 0) {
            const line1 = `  Update available! ${colors.dim(current)} → ${colors.green(latest)}  `;
            const line2 = `  Run: ${colors.cyan(`npm i ${pkg.name}@latest`)}  `;

            const getVisibleLength = (str: string) =>
                str.replace(/\u001b\[[0-9;]*m/g, ``).length;

            const len1 = getVisibleLength(line1);
            const len2 = getVisibleLength(line2);
            const contentLen = Math.max(len1, len2);

            const top = colors.yellow(`┌${`─`.repeat(contentLen + 2)}┐`);
            const bottom = colors.yellow(`└${`─`.repeat(contentLen + 2)}┘`);

            const padLine = (line: string, len: number) => {
                const padding = ` `.repeat(contentLen - len);
                return `${colors.yellow(`│`)} ${line}${padding} ${colors.yellow(`│`)}`;
            };

            console.log(`\n${top}`);
            console.log(padLine(line1, len1));
            console.log(padLine(line2, len2));
            console.log(`${bottom}\n`);
        }
    } catch {
        // Ignore network/offline update check failures
    }
};

const isProcessRunning = (pid: number): boolean => {
    try {
        process.kill(pid, 0);
        return true;
    } catch {
        return false;
    }
};

const readDaemonPid = (): number | null => {
    if (!fs.existsSync(daemonPidPath)) return null;
    try {
        const pid = Number(fs.readFileSync(daemonPidPath, `utf8`).trim());
        return Number.isInteger(pid) && pid > 0 ? pid : null;
    } catch {
        return null;
    }
};

const IGNORED_DIRS = new Set([
    `node_modules`,
    `dist`,
    `build`,
    `out`,
    `.next`,
    `.git`,
    `.zuz`,
    `.turbo`,
    `.venv`,
    `venv`,
    `__pycache__`,
]);

const isIgnoredDirName = (name: string): boolean =>
    IGNORED_DIRS.has(name) || name.startsWith(`.next.`);

const resolveTargetDir = (customDir?: string): string => {
    if (customDir) {
        return path.isAbsolute(customDir) ? customDir : path.resolve(cwd, customDir);
    }
    const srcDir = path.join(cwd, `src`);
    try {
        if (fs.existsSync(srcDir) && fs.statSync(srcDir).isDirectory()) {
            return srcDir;
        }
    } catch {
        // Fallback to cwd
    }
    return cwd;
};

const createIgnoredMatcher = (rootDir: string) => (filePath: string, stats?: fs.Stats): boolean => {
    const absPath = path.isAbsolute(filePath) ? filePath : path.resolve(cwd, filePath);
    const rel = path.relative(rootDir, absPath);
    if (rel && !rel.startsWith(`..`)) {
        const segments = rel.split(/[\\/]+/).filter(Boolean);
        if (segments.some((seg) => isIgnoredDirName(seg))) return true;
    }
    if (stats?.isFile() && !builder.isSupportedFile(absPath)) return true;
    return false;
};

const walkFiles = (dir: string, out: string[] = []): string[] => {
    let entries: fs.Dirent[];
    try {
        entries = fs.readdirSync(dir, { withFileTypes: true });
    } catch {
        return out;
    }
    for (const entry of entries) {
        if (isIgnoredDirName(entry.name)) continue;
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) {
            walkFiles(full, out);
        } else if (entry.isFile() && builder.isSupportedFile(full)) {
            out.push(full);
        }
    }
    return out;
};

const applySafelist = (safelist?: string) => {
    if (!safelist) return;
    const tokens = safelist
        .split(/[,\s]+/)
        .map((t) => t.trim())
        .filter(Boolean);
    if (tokens.length > 0) {
        builder.addSafelist(tokens);
    }
};

program.option(`--cssPath <path>`, `Custom CSS output directory`);

// --- Command: Init ---
program
    .command(`init`)
    .description(`Initialize Zuz snippets and configuration`)
    .action(() => {
        const vscodePath = path.join(cwd, `.vscode`);
        const snippetPath = path.join(vscodePath, `zuz.code-snippets`);
        const settingsPath = path.join(vscodePath, `settings.json`);

        const propChoices = Object.keys(cssProps).join(`,`);
        const directChoices = Object.keys(cssDirect).join(`,`);

        const snippetContent = {
            "Zuz Property": {
                prefix: `zp`,
                body: [`as="\${1|${propChoices}|}:\$0"`],
                description: `Zuz Property (adds colon)`,
            },
            "Zuz Shortcut": {
                prefix: `zs`,
                body: [`as="\${1|${directChoices}|}\$0"`],
                description: `Zuz Direct Shortcut`,
            },
            ...componentSnippets,
        };

        let settings: dynamic = {};
        if (fs.existsSync(settingsPath)) {
            try {
                settings = JSON.parse(fs.readFileSync(settingsPath, `utf-8`));
            } catch {
                settings = {};
            }
        }

        settings[`editor.suggest.snippetsPreventQuickSuggestions`] = false;
        settings[`editor.quickSuggestions`] = {
            ...(typeof settings[`editor.quickSuggestions`] === `object` ? settings[`editor.quickSuggestions`] : {}),
            strings: true,
        };

        if (!fs.existsSync(vscodePath)) {
            fs.mkdirSync(vscodePath, { recursive: true });
        }

        fs.writeFileSync(snippetPath, JSON.stringify(snippetContent, null, 2));
        fs.writeFileSync(settingsPath, JSON.stringify(settings, null, 2));

        const componentCount = Object.keys(componentSnippets).length;
        console.log(colors.green(`✔ Zuz VS Code configuration initialized!`));
        console.log(colors.cyan(`  - .vscode/zuz.code-snippets (zp/zs + ` + componentCount + ` component snippets)`));
        console.log(colors.cyan(`  - .vscode/settings.json (QuickSuggestions enabled)`));
        console.log(colors.dim(`\n  Usage: type ui-<component> in a .tsx/.jsx file`));
    });

// --- Command: One-shot Build ---
program
    .command(`build`)
    .alias(`b`)
    .description(`Scan project once and emit Zuz CSS + manifest`)
    .option(`--cssPath <path>`, `Custom CSS output directory`)
    .option(`--dir <path>`, `Directory to scan (defaults to src if present, otherwise cwd)`)
    .option(`--safelist <tokens>`, `Comma or space separated utility tokens to always emit`)
    .action((cmdOpts: { cssPath?: string; dir?: string; safelist?: string }) => {
        const rootOpts = program.opts<{ cssPath?: string }>();
        setCssPaths(cmdOpts.cssPath || rootOpts.cssPath);

        const startedAt = Date.now();
        const scanDir = resolveTargetDir(cmdOpts.dir);
        const files = walkFiles(scanDir);
        for (const file of files) {
            builder.processFile(file);
        }
        applySafelist(cmdOpts.safelist);
        writeFiles();

        const elapsed = Date.now() - startedAt;
        console.log(colors.green(`✓ Zuz CSS built (${files.length} files scanned in ${elapsed}ms)`));
        console.log(colors.cyan(`  - ${path.relative(cwd, zuzcssPath)}`));
        console.log(colors.cyan(`  - ${path.relative(cwd, zuzmapPath)}`));
    });

// --- Command: Stop Daemon ---
program
    .command(`stop`)
    .description(`Stop a running ZuzJS background watcher daemon`)
    .action(() => {
        const pid = readDaemonPid();
        if (!pid) {
            console.log(colors.yellow(`No ZuzJS daemon PID file found.`));
            return;
        }
        if (!isProcessRunning(pid)) {
            try { fs.unlinkSync(daemonPidPath); } catch {}
            console.log(colors.yellow(`Stale daemon PID (${pid}) cleaned up.`));
            return;
        }
        try {
            process.kill(pid, `SIGTERM`);
            try { fs.unlinkSync(daemonPidPath); } catch {}
            console.log(colors.green(`✓ Stopped ZuzJS daemon (PID ${pid}).`));
        } catch (err) {
            console.error(colors.red(`Failed to stop daemon (PID ${pid}): ${err}`));
        }
    });

// --- Command: Daemon Status ---
program
    .command(`status`)
    .description(`Check status of ZuzJS background watcher daemon`)
    .action(() => {
        const pid = readDaemonPid();
        if (pid && isProcessRunning(pid)) {
            console.log(colors.green(`● ZuzJS daemon is running (PID ${pid})`));
            console.log(colors.dim(`  Logs: ${path.relative(cwd, daemonLogPath)}`));
        } else {
            console.log(colors.gray(`○ ZuzJS daemon is not running.`));
        }
    });

// --- Command: Watch (Foreground or Background Daemon) ---
program
    .command(`watch`)
    .alias(`w`)
    .description(`Start ZuzJS CSS watcher (supports --daemon background engine)`)
    .option(`--cssPath <path>`, `Custom CSS output directory`)
    .option(`--dir <path>`, `Directory to watch (defaults to src if present, otherwise cwd)`)
    .option(`-d, --daemon`, `Run watcher as a detached background daemon`)
    .option(`--poll`, `Use filesystem polling (fallback for network/Docker mounts)`)
    .option(`--debounce <ms>`, `Debounce write interval in ms`, `60`)
    .option(`--safelist <tokens>`, `Comma or space separated utility tokens to always emit`)
    .action((cmdOpts: { cssPath?: string; dir?: string; daemon?: boolean; poll?: boolean; debounce?: string; safelist?: string }) => {
        const rootOpts = program.opts<{ cssPath?: string }>();
        const effectiveCssPath = cmdOpts.cssPath || rootOpts.cssPath;

        if (cmdOpts.daemon && !process.env.__ZUZ_DAEMON_CHILD) {
            const existingPid = readDaemonPid();
            if (existingPid && isProcessRunning(existingPid)) {
                console.log(colors.yellow(`ZuzJS daemon is already running (PID ${existingPid}).`));
                return;
            }

            if (!fs.existsSync(daemonDir)) {
                fs.mkdirSync(daemonDir, { recursive: true });
            }

            const logFd = fs.openSync(daemonLogPath, `a`);
            const childArgs = process.argv.slice(1).filter((a) => a !== `-d` && a !== `--daemon`);
            const child = spawn(process.execPath, childArgs, {
                cwd,
                detached: true,
                stdio: [`ignore`, logFd, logFd],
                env: { ...process.env, __ZUZ_DAEMON_CHILD: `1` },
            });
            child.unref();

            if (child.pid) {
                fs.writeFileSync(daemonPidPath, String(child.pid));
                console.log(colors.green(`✓ ZuzJS daemon started in background (PID ${child.pid})`));
                console.log(colors.dim(`  Logs: ${path.relative(cwd, daemonLogPath)}`));
                console.log(colors.dim(`  Stop: npx zuzjs stop`));
            }
            return;
        }

        setCssPaths(effectiveCssPath);
        applySafelist(cmdOpts.safelist);

        if (!process.env.__ZUZ_DAEMON_CHILD) {
            checkUpdate();
        } else {
            const cleanupPid = () => {
                try {
                    if (readDaemonPid() === process.pid) {
                        fs.unlinkSync(daemonPidPath);
                    }
                } catch {}
                process.exit(0);
            };
            process.on(`SIGINT`, cleanupPid);
            process.on(`SIGTERM`, cleanupPid);
        }

        const debounceMs = Math.max(0, parseInt(cmdOpts.debounce || `60`, 10) || 60);
        let flushTimer: ReturnType<typeof setTimeout> | null = null;

        const scheduleWrite = (reason?: string) => {
            if (!isReady) return;
            if (flushTimer) clearTimeout(flushTimer);
            flushTimer = setTimeout(() => {
                flushTimer = null;
                writeFiles();
                console.log(colors.blue(`⚡ Zuz CSS updated${reason ? ` (${reason})` : ``}.`));
            }, debounceMs);
        };

        const watchDir = resolveTargetDir(cmdOpts.dir);
        const watchLabel = path.relative(cwd, watchDir)
            ? `${basename(cwd)}/${path.relative(cwd, watchDir)}`
            : basename(cwd);

        const watcher = chokidar.watch(watchDir, {
            cwd,
            ignored: createIgnoredMatcher(watchDir),
            persistent: true,
            usePolling: Boolean(cmdOpts.poll),
            followSymlinks: false,
            ignoreInitial: false,
        });

        watcher.on(`add`, (filePath) => {
            if (builder.isSupportedFile(filePath)) {
                builder.processFile(path.resolve(cwd, filePath));
                if (isReady) {
                    console.log(colors.gray(`○ File added: ${filePath}`));
                    scheduleWrite(`add ${filePath}`);
                }
            }
        });

        watcher.on(`change`, (filePath) => {
            if (builder.isSupportedFile(filePath)) {
                console.log(colors.gray(`○ File changed: ${filePath}`));
                const fullPath = path.resolve(cwd, filePath);
                styleGenerator.clearFileCache(fullPath);
                builder.processFile(fullPath);
                scheduleWrite(filePath);
            }
        });

        watcher.on(`unlink`, (filePath) => {
            if (builder.isSupportedFile(filePath)) {
                console.log(colors.gray(`○ File removed: ${filePath}`));
                const fullPath = path.resolve(cwd, filePath);
                builder.removeFile(fullPath);
                scheduleWrite(`removed ${filePath}`);
            }
        });

        watcher.on(`ready`, () => {
            isReady = true;
            writeFiles();
            console.log(colors.green(`\n✓ Initial Build Complete.`));
            console.log(colors.cyan(`○ Watching: ${watchLabel}\n`));
        });

        watcher.on(`error`, (error) => console.error(colors.red(`Watcher Error: ${error}`)));
    });

program.parse(process.argv);
