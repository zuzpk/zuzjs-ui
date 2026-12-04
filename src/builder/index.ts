import fs from "fs";
import path from "path";
import {
    Project,
    ScriptKind,
    SyntaxKind,
} from "ts-morph";
import { buildScrollScenesModel, ScrollScenesConfig } from "../funs/scroll-scenes";
import { splitAtoms } from "../funs";
import styleGenerator from "./style-generator";

class Builder {

    project: Project;
    stylesToGenerate: Set<string>;
    private manifest: Record<string, string> = {};
    private readonly supportedExtensions = ['.tsx', '.jsx', '.mdx', '.md'];

    private readLiteralNode(node: any): any {
        if (!node) return undefined;

        if (
            node.asKind(SyntaxKind.StringLiteral) ||
            node.asKind(SyntaxKind.NoSubstitutionTemplateLiteral)
        ) {
            return node.getLiteralValue();
        }

        if (node.asKind(SyntaxKind.NumericLiteral)) {
            return Number(node.getText());
        }

        if (node.getKind() === SyntaxKind.TrueKeyword) return true;
        if (node.getKind() === SyntaxKind.FalseKeyword) return false;

        if (node.asKind(SyntaxKind.ArrayLiteralExpression)) {
            return node.getElements().map((el: any) => this.readLiteralNode(el));
        }

        if (node.asKind(SyntaxKind.ObjectLiteralExpression)) {
            const out: Record<string, any> = {};
            node.getProperties().forEach((prop: any) => {
                if (prop.asKind(SyntaxKind.PropertyAssignment)) {
                    const nameNode = prop.getNameNode();
                    const key = nameNode?.getText().replace(/^['"]|['"]$/g, "");
                    if (!key) return;
                    out[key] = this.readLiteralNode(prop.getInitializer());
                }
            });
            return out;
        }

        return undefined;
    }

    private extractScrollScenes(sourceFile: any, filePath: string) {
        const calls = sourceFile.getDescendantsOfKind(SyntaxKind.CallExpression)
            .filter((call: any) => call.getExpression().getText() === "useScrollScenes");

        calls.forEach((call: any) => {
            const firstArg = call.getArguments()[0];
            const config = this.readLiteralNode(firstArg) as ScrollScenesConfig | undefined;

            if (!config || !config.id || !config.scenes || typeof config.scenes !== "object") {
                return;
            }

            const model = buildScrollScenesModel(config);
            if (model.cssText.trim()) {
                styleGenerator.registerRawRule(filePath, model.cssText);
            }
        });
    }

    constructor(){
        
        this.project = new Project({
            compilerOptions: { 
                allowJs: true, 
                jsx: 1 
            } // 1 = Preserve, for JSX analysis
        });

        this.stylesToGenerate = new Set();
        
    }

    private extractStyles(
        node: any,
        prefix = "",
        depth = 0,
        localBindings?: Map<string, any>,
        visitedIds?: Set<string>
    ) {
        if (!node || depth > 60) {
            return;
        }

        // Unwrap JSX expressions, parentheses, and TypeScript assertions
        if (
            node.asKind(SyntaxKind.JsxExpression) ||
            node.asKind(SyntaxKind.ParenthesizedExpression) ||
            node.asKind(SyntaxKind.AsExpression) ||
            node.asKind(SyntaxKind.SatisfiesExpression) ||
            node.asKind(SyntaxKind.NonNullExpression)
        ) {
            const expr = node.getExpression?.();
            if (expr) this.extractStyles(expr, prefix, depth + 1, localBindings, visitedIds);
            return;
        }

        // Base Case: Strings or Numbers (Leaf nodes)
        if (
            node.asKind(SyntaxKind.StringLiteral) || 
            node.asKind(SyntaxKind.NoSubstitutionTemplateLiteral) ||
            node.asKind(SyntaxKind.NumericLiteral)
        ) {
            const raw = node.getLiteralValue().toString();
            const combined = prefix ? `${prefix}${raw}` : raw;
            if (combined.trim()) {
                this.stylesToGenerate.add(combined);
            }
            return;
        }

        // Local variable reference: const boxAs = "p:12 bg:red"; <Box as={boxAs} />
        if (node.asKind(SyntaxKind.Identifier) && localBindings) {
            const name = node.getText();
            const seen = visitedIds ?? new Set<string>();
            if (!seen.has(name) && localBindings.has(name)) {
                const nextSeen = new Set(seen);
                nextSeen.add(name);
                this.extractStyles(localBindings.get(name), prefix, depth + 1, localBindings, nextSeen);
            }
            return;
        }

        // Object / map lookup: const variants = { sm: "p:8", lg: "p:16" }; <Box as={variants[size]} />
        if (node.asKind(SyntaxKind.ElementAccessExpression) && localBindings) {
            const target = node.getExpression?.();
            if (target?.asKind(SyntaxKind.Identifier)) {
                const init = localBindings.get(target.getText());
                if (init?.asKind(SyntaxKind.ObjectLiteralExpression)) {
                    init.getProperties().forEach((prop: any) => {
                        if (prop.asKind(SyntaxKind.PropertyAssignment)) {
                            this.extractStyles(prop.getInitializer(), prefix, depth + 1, localBindings, visitedIds);
                        }
                    });
                }
            }
            return;
        }

        // Object literal values (when tracing bound objects)
        if (node.asKind(SyntaxKind.ObjectLiteralExpression)) {
            node.getProperties().forEach((prop: any) => {
                if (prop.asKind(SyntaxKind.PropertyAssignment)) {
                    this.extractStyles(prop.getInitializer(), prefix, depth + 1, localBindings, visitedIds);
                }
            });
            return;
        }

        // Template Literals: `p:12 w:${wide ? 400 : 200} ${active ? 'bg:red' : 'bg:blue'} r:8`
        if (node.asKind(SyntaxKind.TemplateExpression)) {
            const extractChunkAndPendingPrefix = (chunk: string): string => {
                // If chunk ends with a partial token like "w:" or "bg:" or "-", keep it as prefix for the next expression
                const match = chunk.match(/^(.*?)([^\s()]*[:\-])$/s);
                if (match) {
                    const staticPart = match[1].trim();
                    if (staticPart) this.stylesToGenerate.add(staticPart);
                    return match[2];
                }
                if (chunk.trim()) {
                    this.stylesToGenerate.add(chunk.trim());
                }
                return "";
            };

            let pendingPrefix = prefix + extractChunkAndPendingPrefix(node.getHead().getLiteralText());

            node.getTemplateSpans().forEach((span: any) => {
                this.extractStyles(span.getExpression(), pendingPrefix, depth + 1, localBindings, visitedIds);
                const literalTail = span.getLiteral().getLiteralText();
                pendingPrefix = extractChunkAndPendingPrefix(literalTail);
            });
            return;
        }

        // Ternary: t ? 50 : 60
        if (node.asKind(SyntaxKind.ConditionalExpression)) {
            this.extractStyles(node.getWhenTrue(), prefix, depth + 1, localBindings, visitedIds);
            this.extractStyles(node.getWhenFalse(), prefix, depth + 1, localBindings, visitedIds);
            return;
        }

        // Arrays: [`w:100`, `h:100`]
        if (node.asKind(SyntaxKind.ArrayLiteralExpression)) {
            node.getElements().forEach((el: any) => this.extractStyles(el, prefix, depth + 1, localBindings, visitedIds));
            return;
        }

        // Binary Expressions: cond && "bg:red", a || "p:8", a ?? "p:8", "p:12 " + other
        if (node.asKind(SyntaxKind.BinaryExpression)) {
            const op = node.getOperatorToken?.().getKind();
            if (op === SyntaxKind.AmpersandAmpersandToken) {
                // Only right-hand side contributes a style token in `cond && "bg:red"`
                this.extractStyles(node.getRight(), prefix, depth + 1, localBindings, visitedIds);
            } else {
                this.extractStyles(node.getLeft(), prefix, depth + 1, localBindings, visitedIds);
                this.extractStyles(node.getRight(), prefix, depth + 1, localBindings, visitedIds);
            }
        }

    };

    private collectLocalBindings(sourceFile: any): Map<string, any> {
        const bindings = new Map<string, any>();
        const decls = sourceFile.getDescendantsOfKind(SyntaxKind.VariableDeclaration);
        decls.forEach((decl: any) => {
            const nameNode = decl.getNameNode?.();
            const init = decl.getInitializer?.();
            if (nameNode?.asKind(SyntaxKind.Identifier) && init) {
                bindings.set(nameNode.getText(), init);
            }
        });
        return bindings;
    }

    public removeFile(filePath: string) {
        styleGenerator.clearFileCache(filePath);
        const existing = this.project.getSourceFile(filePath);
        if (existing) {
            this.project.removeSourceFile(existing);
        }
    }

    public addSafelist(tokens: string[], sourceKey = "__safelist__") {
        tokens
            .map((t) => t.trim())
            .filter(Boolean)
            .forEach((token) => {
                const hashes = styleGenerator.parseAndGenerate(token, sourceKey);
                if (hashes.length > 0) {
                    this.manifest[token] = hashes.join(" ");
                }
            });
    }

    public processFile(filePath: string){

        // // 1. Clear previous local file state so we only process what's in THIS file
        this.stylesToGenerate.clear();

        const isMdx = filePath.endsWith('.mdx') || filePath.endsWith('.md');
        let sourceFile;

        try {
            if (isMdx) {
                const fileContent = fs.readFileSync(filePath, "utf-8");
                sourceFile = this.project.createSourceFile(filePath, fileContent, {
                    overwrite: true,
                    scriptKind: ScriptKind.TSX
                });
            } else {
                sourceFile = this.project.addSourceFileAtPath(filePath);
                sourceFile.refreshFromFileSystemSync();
            }
        } catch (error: any) {
            // A watcher can observe inaccessible documentation or transient editor
            // files. Skip that file without taking down CSS generation for the app.
            if (error?.code === "EACCES" || error?.code === "ENOENT") {
                return;
            }
            throw error;
        }

        const localBindings = this.collectLocalBindings(sourceFile);

        // Use a broader filter to catch BOTH <Box>...</Box> and <Box />
        const elements = [
            ...sourceFile.getDescendantsOfKind(SyntaxKind.JsxOpeningElement),
            ...sourceFile.getDescendantsOfKind(SyntaxKind.JsxSelfClosingElement)
        ];

        elements.forEach(node => {
            
            const asAttribute = node.getAttribute("as")?.asKind(SyntaxKind.JsxAttribute);
            const initializer = asAttribute?.getInitializer();

            if (initializer) {
                this.extractStyles(initializer, "", 0, localBindings);
            }

        })

        // --- Handle css("...") and buildClassString("...") function calls ---
        const cssCalls = sourceFile.getDescendantsOfKind(SyntaxKind.CallExpression)
            .filter(call => {
                const name = call.getExpression().getText();
                return name === "css" || name === "buildClassString";
            });

        cssCalls.forEach(call => {
            const args = call.getArguments();
            if (args.length > 0) {
                this.extractStyles(args[0], "", 0, localBindings);
            }
        });

        // --- Handle useScrollScenes({...}) CSS generation ---
        this.extractScrollScenes(sourceFile, filePath);

        // 2. Generate hashes for everything found (from both as and css)
        this.stylesToGenerate.forEach(rawStyle => {

            // Split strings like "w:99 h:102" into ["w:99", "h:102"]
            // const individualTokens = rawStyle.split(/\s+/).filter(Boolean);
            const individualTokens = splitAtoms(rawStyle).filter(Boolean)
            // console.log(`indT`, individualTokens)
            individualTokens.forEach(token => {

                const groupMatch = token.match(/^([&@][\w-]+)\((.*)\)$/);

                if (groupMatch) {
                    const [fullMatch, prefix, innerContent] = groupMatch;
                    const innerAtoms = splitAtoms(innerContent).filter(Boolean);
                    innerAtoms.forEach(innerAtom => {
                        const fullToken = `${prefix}(${innerAtom})`;
                        const hashes = styleGenerator.parseAndGenerate(fullToken, filePath);
                        if (hashes.length > 0) {
                            this.manifest[fullToken] = hashes.join(' ');
                        }
                    });
                    // Also map the full original group token just in case
                    const hashes = styleGenerator.parseAndGenerate(token, filePath);
                    if (hashes.length > 0) {
                        this.manifest[token] = hashes.join(' ');
                    }
                }
                else{
                    const hashes = styleGenerator.parseAndGenerate(token, filePath);
                    if (hashes.length > 0) {
                        // Map the individual token, NOT the whole combined string
                        this.manifest[token] = hashes.join(' ');
                    }
                }
            });

        })

        if (isMdx) {
            this.project.removeSourceFile(sourceFile);
        }
        // console.log(`cache`, styleGenerator.getCache())

        // console.log(pc.green(`✔ Processed ${filePath}`));

    }

    public isSupportedFile(filePath: string): boolean {
        return this.supportedExtensions.some(ext => filePath.endsWith(ext));
    }

    public getStyleCount(): number {
        return this.stylesToGenerate.size;
    }

    public getManifestPath = () => {
        
        const root = process.cwd();
        
        // Check for common Next.js structures
        const paths = [
            path.join(root, "src/app/css"),
            path.join(root, "app/css"),
            path.join(root, "src/css"),
            path.join(root, "css")
        ];

        const targetDir = paths.find(p => fs.existsSync(p)) || paths[0];

        // Ensure the directory exists
        if (!fs.existsSync(targetDir)) {
            fs.mkdirSync(targetDir, { recursive: true });
        }

        return path.join(targetDir, "zuzmap.ts");
        
    };

    /**
     * Generates the physical manifest file that useBase will import.
     */
    public saveManifest(outPath: string) {
        
        const dir = path.dirname(outPath);
        if (!fs.existsSync(dir)) {
            fs.mkdirSync(dir, { recursive: true });
        }

        // Clean the manifest: only keep entries whose hashes are still actively referenced by files
        const activeHashes = styleGenerator.getActiveHashes();
        const activeCache = styleGenerator.getCache();
        const cleanManifest: Record<string, string> = {};

        for (const [token, hashes] of Object.entries(this.manifest)) {
            const isActive = hashes
                .split(/\s+/)
                .filter(Boolean)
                .every(hash => activeHashes.has(hash) && activeCache.has(hash));

            if (isActive) {
                cleanManifest[token] = hashes;
            }
        }

        // Replace the global manifest with the cleaned one to prevent ghosting
        this.manifest = cleanManifest;

        // We export as a constant so it's easily importable in the UI package
        const content = `/* Zuz Generated Manifest - Do not edit */\nexport const zuzMap: Record<string, string> = ${JSON.stringify(this.manifest, null, 2)};`;
        
        fs.writeFileSync(outPath, content);
        // console.log(pc.blue(`\n📦 Manifest saved to ${outPath}`));
    }


}

export default new Builder()