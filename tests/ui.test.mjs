import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import { createRequire, registerHooks } from "node:module";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { fileURLToPath, pathToFileURL } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const pkgRoot = path.resolve(__dirname, "..");
const distDir = path.join(pkgRoot, "dist");

// Deduplicate react/react-dom across workspace symlinks (just like Next.js/Vite bundlers)
const req = createRequire(import.meta.url);
const canonicalReact = pathToFileURL(req.resolve("react")).href;
const canonicalReactJsx = pathToFileURL(req.resolve("react/jsx-runtime")).href;
const canonicalReactDom = pathToFileURL(req.resolve("react-dom")).href;
registerHooks({
    resolve(specifier, context, nextResolve) {
        if (specifier === "react") return { url: canonicalReact, shortCircuit: true };
        if (specifier === "react/jsx-runtime") return { url: canonicalReactJsx, shortCircuit: true };
        if (specifier === "react-dom") return { url: canonicalReactDom, shortCircuit: true };
        return nextResolve(specifier, context);
    },
});

const React = (await import("react")).default;
const { renderToString } = await import("react-dom/server");

test("Build artifacts: directives, shebang, and bundle hygiene", () => {
    const indexJs = fs.readFileSync(path.join(distDir, "index.js"), "utf8");
    const devtoolsJs = fs.readFileSync(path.join(distDir, "devtools.js"), "utf8");
    const serverJs = fs.readFileSync(path.join(distDir, "server.js"), "utf8");
    const binCjs = fs.readFileSync(path.join(distDir, "bin.cjs"), "utf8");
    const stylesCss = fs.readFileSync(path.join(distDir, "css", "styles.css"), "utf8");

    assert.ok(indexJs.startsWith('"use client";'), "dist/index.js must preserve 'use client'");
    assert.ok(devtoolsJs.startsWith('"use client";'), "dist/devtools.js must preserve 'use client'");
    assert.ok(!serverJs.startsWith('"use client"'), "dist/server.js must NOT have 'use client'");
    assert.ok(binCjs.startsWith("#!/usr/bin/env node"), "dist/bin.cjs must start with shebang at byte 0");
    assert.ok(stylesCss.length > 1000, "dist/css/styles.css should be compiled");

    // Ensure phantom/node-only imports aren't in browser bundles
    const jsFiles = fs.readdirSync(distDir).filter((f) => f.endsWith(".js") && !f.startsWith("bin."));
    for (const file of jsFiles) {
        const content = fs.readFileSync(path.join(distDir, file), "utf8");
        assert.ok(!content.includes('from"hashids"') && !content.includes("from 'hashids'"), `${file} must not import hashids`);
        assert.ok(!content.includes('from"http"') && !content.includes("from 'http'"), `${file} must not import node http`);
    }
});

test("Runtime safety: String.prototype.trim is NOT monkey-patched", async () => {
    await import(path.join(distDir, "index.js"));
    const sample = "  hello   world\n  indented  ";
    assert.equal(sample.trim(), "hello   world\n  indented");
});

test("Server entrypoint (@zuzjs/ui/server): Dynamic as={...} JIT + SSR style collection", async () => {
    const server = await import(path.join(distDir, "server.js"));
    server.resetZuzJIT();
    server.setZuzMap({});

    const width = 347;
    const accent = "#ff00aa";
    const pad = 22;

    const classes = server.css(`--card w:${width} bg:${accent} &hover(c:#ffffff) @md(p:${pad}) @dark(@md(bg:#111111)) ph:12! rotate3d:1,0,0,45 fs:clamp[12,64,390,1440] bg:linear-gradient-to-right-$primary-500-$blue-500 https://example.com`);

    // Custom classes and URLs pass through untouched
    assert.ok(classes.includes("--card"), "custom class should pass through");
    assert.ok(classes.includes("https://example.com"), "URL should pass through without becoming CSS");

    // Dynamic utilities should be hashed (not raw strings)
    assert.ok(!classes.includes("w:347"), "w:347 should be compiled to an atomic hash");
    assert.ok(!classes.includes("bg:#ff00aa"), "bg:#ff00aa should be compiled to an atomic hash");

    const cssText = server.getServerStyles();
    assert.ok(cssText.includes("width: 347px;"), `Expected width: 347px in:\n${cssText}`);
    assert.ok(cssText.includes("background: #ff00aa;"), `Expected background: #ff00aa in:\n${cssText}`);
    assert.ok(cssText.includes(":hover { color: #ffffff; }"), `Expected hover rule in:\n${cssText}`);
    assert.ok(cssText.includes("@media (min-width: 768px)") && cssText.includes("padding: 22px;"), "Expected @md rule");
    assert.ok(cssText.includes('[color-scheme="dark"]') && cssText.includes("background: #111111;"), "Expected nested @dark(@md(...)) rule");
    assert.ok(cssText.includes("padding-left:12px !important; padding-right:12px !important;"), `Expected multi-declaration !important in:\n${cssText}`);
    assert.ok(cssText.includes("rotate: 1 0 0 45deg;"), `Expected rotate3d in:\n${cssText}`);
    assert.ok(cssText.includes("calc(4.9524vw - 7.3143px)"), `Expected fixed clamp negative intercept in:\n${cssText}`);
    assert.ok(cssText.includes("linear-gradient(to right, var(--primary-500), var(--blue-500))"), `Expected gradient CSS vars in:\n${cssText}`);

    const tag = server.getServerStyleTag(true);
    assert.ok(tag.startsWith('<style id="zuz-jit-styles" data-zuz-jit="true">'));
    assert.equal(server.getServerStyles(), "", "flush should clear SSR buffer");
});

test("Client Runtime JIT: injects and deduplicates dynamic rules into <style id='zuz-jit-styles'>", async () => {
    const server = await import(path.join(distDir, "server.js"));
    server.resetZuzJIT();
    server.setZuzMap({});

    const insertedRules = [];
    const createdNodes = [];
    const mockStyleEl = {
        id: "",
        textContent: "",
        attrs: {},
        setAttribute(k, v) { this.attrs[k] = v; },
        sheet: {
            get cssRules() { return insertedRules; },
            insertRule(rule) { insertedRules.push(rule); },
        },
        appendChild(node) { createdNodes.push(node); },
        remove() {},
    };

    const prevDocument = globalThis.document;
    globalThis.document = {
        getElementById(id) { return mockStyleEl.id === id ? mockStyleEl : null; },
        createElement() { return mockStyleEl; },
        createTextNode(t) { return t; },
        head: { appendChild() {} },
        documentElement: { appendChild() {} },
    };

    try {
        const c1 = server.css("w:275 bg:#abcdef");
        const c2 = server.css("w:275 bg:#abcdef");
        assert.equal(c1, c2, "Repeated dynamic utility calls should return identical hashes");
        assert.equal(insertedRules.length, 2, "Should inject exactly 2 deduplicated CSS rules");
        assert.ok(insertedRules.some((r) => r.includes("width: 275px;")));
        assert.ok(insertedRules.some((r) => r.includes("background: #abcdef;")));
    } finally {
        globalThis.document = prevDocument;
        server.resetZuzJIT();
    }
});

test("CLI builder (`zuzjs build`): scans template literals, variables, and matches JIT hashes 100%", async () => {
    const server = await import(path.join(distDir, "server.js"));
    server.resetZuzJIT();
    server.setZuzMap({});

    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "zuz-cli-test-"));
    const srcDir = path.join(tmpDir, "src");
    const outDir = path.join(tmpDir, "out-css");
    fs.mkdirSync(srcDir, { recursive: true });

    fs.writeFileSync(
        path.join(srcDir, "Sample.tsx"),
        `
        const cardStyle = "w:320 r:12";
        export function Sample({ active }: { active: boolean }) {
            return <div as={\`p:16 \${active ? "bg:red" : "bg:blue"} m:8\`} data-alt={cardStyle} />;
        }
        export function Sample2() {
            return <div as={cardStyle} />;
        }
        `
    );

    execFileSync(process.execPath, [path.join(distDir, "bin.cjs"), "build", "--cssPath", outDir, "--safelist", "w:444"], {
        cwd: tmpDir,
        stdio: "pipe",
    });

    const zuzScss = fs.readFileSync(path.join(outDir, "zuz.scss"), "utf8");
    const zuzMapFile = fs.readFileSync(path.join(outDir, "zuzmap.ts"), "utf8");

    assert.ok(zuzScss.includes("padding: 16px;"), "Should extract head of template literal");
    assert.ok(zuzScss.includes("margin: 8px;"), "Should extract tail of template literal");
    assert.ok(zuzScss.includes("background: red;") && zuzScss.includes("background: blue;"), "Should extract ternary inside template");
    assert.ok(zuzScss.includes("width: 320px;") && zuzScss.includes("border-radius: 12px;"), "Should trace local const variable");
    assert.ok(zuzScss.includes("width: 444px;"), "Should include --safelist token");

    // Verify CLI hash for w:320 matches JIT hash 100% identically
    const match = zuzMapFile.match(/"w:320":\s*"([^"]+)"/);
    assert.ok(match, "w:320 should exist in zuzmap.ts");
    const jitHash = server.resolveDynamicToken("w:320");
    assert.equal(match[1], jitHash, "CLI hash and runtime/SSR JIT hash must be identical");

    fs.rmSync(tmpDir, { recursive: true, force: true });
});

test("Full SSR (`renderToString`): all major components render cleanly on the server with dynamic JIT styles", async () => {
    const ui = await import(path.join(distDir, "index.js"));
    ui.resetZuzJIT();
    ui.setZuzMap({});

    const e = React.createElement;
    const cyclicNodes = [
        { tag: "root", label: "Root", under: "child" },
        { tag: "child", label: "Child", under: "root" },
    ];

    const app = e(
        ui.ThemeProvider,
        { storageKey: 'test"key' },
        e(
            ui.Box,
            { as: "w:333 bg:#123456 p:14" },
            e(ui.Flex, { ais: true, gap: 8 }, e(ui.Span, null, "Hello"), e(ui.Text, { lines: 2 }, "Body copy")),
            e(ui.Grid, { cols: { ph: 1, md: 2, xl: 4 } }, e("div", null, "Cell 1"), e("div", null, "Cell 2")),
            e(ui.Button, null, "Click"),
            e(ui.Badge, { count: 0 }),
            e(ui.Avatar, { alt: "User", size: 40 }),
            e(ui.Accordion, { title: "Q1" }, "Answer"),
            e(ui.ActionBar, { items: [] }),
            e(ui.Alert, { title: "Info", message: "Details", type: ui.ALERT.Info }),
            e(ui.AutoComplete, { options: ["Alpha", "Beta"] }),
            e(ui.Calendar, { value: null }),
            e(ui.Carousel, { items: ["A", "B"], renderItem: (x) => e("div", null, x) }),
            e(ui.CheckBox, { label: "Accept" }),
            e(ui.CodeBlock, { code: "const x = 1;", lang: "ts" }),
            e(ui.ColorPicker, { value: "#ff0000" }),
            e(ui.ColorScheme, { type: "switch" }),
            e(ui.CookiesConsent, null),
            e(ui.Cover, { when: true, message: "Loading" }),
            e(ui.Crumb, {
                maxItems: 3,
                items: [
                    { label: "Home", href: "/" },
                    { label: "Docs", href: "/docs" },
                    { label: "UI", href: "/docs/ui" },
                    { label: "Crumb" },
                ],
            }),
            e(ui.DatePicker, { minuteStep: 0 }),
            e(ui.DependencyTree, { nodes: [{ id: "1", label: "Init", status: "done" }] }),
            e(ui.Dialog, { title: "Modal", message: "Hello" }),
            e(ui.Drawer, { open: false }, "Drawer body"),
            e(ui.Fab, { icon: "plus" }),
            e(ui.Fieldset, { legend: "Group" }, "Fields"),
            e(ui.Filters, { names: [ui.FILTER.Gooey] }),
            e(ui.Form, null, e(ui.Input, { name: "email" }), e(ui.Textarea, { name: "bio" })),
            e(ui.Group, null, e("span", null, "G1")),
            e(ui.Icon, { name: "check" }),
            e(ui.Image, { src: "/logo.png", alt: "Logo" }),
            e(ui.KeyboardKeys, { keys: ["command", "k"] }),
            e(ui.Label, null, "Field"),
            e(ui.Lightbox, { items: ["/a.png"], isOpen: false }),
            e(ui.List, { items: ["One", "Two"] }),
            e(ui.MagneticGrid, { rows: 2, cols: 2 }),
            e(ui.NetworkStatus, null),
            e(ui.Odontogram, { value: [11, 21] }),
            e(ui.Overlay, { when: false }),
            e(ui.Pagination, { itemCount: 0, itemsPerPage: 10 }),
            e(ui.Password, { strengthMeter: true }),
            e(ui.PhoneInput, null),
            e(ui.PinInput, { count: 4 }),
            e(ui.ProgressBar, { progress: 0 }),
            e(ui.Radio, { label: "Option A" }),
            e(ui.ScrollView, null, "Scrollable"),
            e(ui.Search, null),
            e(ui.Segmented, { items: [{ label: "A", value: "a" }, { label: "B", value: "b" }] }),
            e(ui.Select, { options: [{ label: "One", value: "1" }] }),
            e(ui.Sheet, null),
            e(ui.Slider, { min: 0, max: 100, value: 50 }),
            e(ui.Spinner, { color: "#00ff00" }),
            e(ui.Stack, { deck: false, horizontal: false, gap: 8 }, e("div", null, "S1")),
            e(ui.Steps, { steps: [{ label: "One" }, { label: "Two" }], current: 0 }),
            e(ui.Switch, { label: "Enabled" }),
            e(ui.TabView, { tabs: [{ label: "T1", body: e("div", null, "Tab 1") }] }),
            e(ui.Table, { schema: [], rows: [] }),
            e(ui.TableOfContents, { items: [] }),
            e(ui.Terminal, { commands: {} }),
            e(ui.TextWheel, { value: "42.50" }),
            e(ui.TimePicker, { minuteStep: 0, secondStep: 0 }),
            e(ui.TimelineProvider, { timeline: { mode: "scroll", layers: [] } }, e("div", null, "TL")),
            e(ui.Toast, { id: 1, index: 0, total: 1, isHovered: false, type: ui.ToastType.Success, title: "Saved", onClose: () => {} }),
            e(ui.Token, { label: "Tag" }),
            e(ui.ToolTip, { title: "Tip" }, e("span", null, "Hover")),
            e(ui.TreeView, { roots: ["root"], nodes: cyclicNodes })
        )
    );

    const html = renderToString(app);
    assert.ok(html.length > 500, "SSR should emit rendered HTML");
    assert.ok(html.includes('type="button"'), "Button should default to type=button");
    assert.ok(html.includes('type="tel"'), "PhoneInput should render type=tel");
    assert.ok(!html.includes("UNDEFINED"), "KeyboardKeys should not render literal UNDEFINED");
    assert.ok(!html.includes("--undefined"), "Button should not emit --undefined variant class");
    assert.ok(html.includes('localStorage.getItem("test\\"key")'), "ThemeProvider script must JSON-escape storageKey");

    const ssrCss = ui.flushServerStyles();
    assert.ok(ssrCss.includes("width: 333px;"), "SSR JIT must collect dynamic w:333");
    assert.ok(ssrCss.includes("background: #123456;"), "SSR JIT must collect dynamic bg:#123456");
});
