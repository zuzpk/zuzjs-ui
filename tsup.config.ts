import fs from 'fs';
import path from 'path';
import { defineConfig } from 'tsup';

const ensureUseClientDirective = (files: string[]) => {
  for (const relPath of files) {
    const absPath = path.resolve(process.cwd(), relPath);
    if (!fs.existsSync(absPath)) continue;
    const content = fs.readFileSync(absPath, 'utf8');
    if (!content.startsWith('"use client"') && !content.startsWith("'use client'")) {
      fs.writeFileSync(absPath, `"use client";\n${content}`);
    }
  }
};

export default defineConfig([
  // 1. Client React library & DevTools (preserve "use client" directive for Next.js App Router / RSC)
  {
    entry: {
      index: 'src/index.ts',
      devtools: 'src/dev/index.tsx',
    },
    format: ['cjs', 'esm'],
    dts: true,
    splitting: true,
    sourcemap: false,
    clean: false,
    minify: true,
    treeshake: true,
    external: ['react', 'react-dom'],
    shims: true,
    onSuccess: async () => {
      ensureUseClientDirective([
        'dist/index.js',
        'dist/index.cjs',
        'dist/devtools.js',
        'dist/devtools.cjs',
      ]);
      console.log('✅ ZuzJS Client Build Complete');
    },
  },
  // 2. Server-Component / SSR-safe utilities entrypoint (@zuzjs/ui/server)
  {
    entry: {
      server: 'src/server.ts',
    },
    format: ['cjs', 'esm'],
    dts: true,
    splitting: false,
    sourcemap: false,
    clean: false,
    minify: true,
    treeshake: true,
    external: ['react', 'react-dom'],
    shims: true,
  },
  // 3. CLI binary (preserves #!/usr/bin/env node at byte 0 from src/bin.ts)
  {
    entry: {
      bin: 'src/bin.ts',
    },
    format: ['cjs', 'esm'],
    dts: false,
    splitting: false,
    sourcemap: false,
    clean: false,
    minify: true,
    treeshake: true,
    external: ['react', 'react-dom'],
    shims: true,
  },
]);
