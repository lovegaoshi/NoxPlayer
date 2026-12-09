import fs from 'node:fs';
import path from 'node:path';
import type { Plugin } from 'vite';

export interface TraceImportsOptions {
  /** Project root, used to print paths relative to the repo. */
  root: string;
  /**
   * Raw import specifiers and resolved module ids to trace.
   * Defaults to RNUtils(.ts/.tsx/.js/.jsx).
   */
  pattern?: RegExp;
  /** Vite resolve.alias map. Only aliases pointing at absolute paths are used. */
  aliases?: Record<string, string>;
  /** Maximum number of ancestor chains printed per module. */
  maxChains?: number;
}

const DEFAULT_PATTERN = /(?:^|[/\\])RNUtils(?:\.(?:[cm]?[jt]sx?))?$/;
const EXTENSIONS = [
  '.ts',
  '.tsx',
  '.mts',
  '.cts',
  '.js',
  '.jsx',
  '.mjs',
  '.cjs',
  '.json',
];

const stripQuery = (id: string) => id.split('?')[0].split('#')[0];

const isFile = (file: string) => {
  try {
    return fs.statSync(file).isFile();
  } catch {
    return false;
  }
};

/**
 * Small extension resolver used only for reconstructing the import graph.
 * It deliberately does not affect Vite/Rollup resolution.
 */
const resolveWithExtensions = (base: string): string | undefined => {
  if (isFile(base)) return base;
  for (const ext of EXTENSIONS) {
    if (isFile(base + ext)) return base + ext;
  }
  // TS/ESM imports sometimes point at .js while the source file is .ts.
  const currentExt = path.extname(base);
  if (currentExt) {
    for (const ext of EXTENSIONS) {
      const candidate = base.slice(0, -currentExt.length) + ext;
      if (isFile(candidate)) return candidate;
    }
  }
  for (const ext of EXTENSIONS) {
    const candidate = path.join(base, 'index' + ext);
    if (isFile(candidate)) return candidate;
  }
  return undefined;
};

const resolveSpecifier = (
  source: string,
  importer: string,
  aliases: Record<string, string>,
): string => {
  const spec = stripQuery(source);
  if (!spec || spec.startsWith('\0')) return `\0${spec}`;

  let base: string | undefined;

  if (spec.startsWith('.')) {
    base = path.resolve(path.dirname(importer), spec);
  } else if (path.isAbsolute(spec)) {
    base = spec;
  } else {
    const alias = Object.entries(aliases)
      .filter(([, value]) => path.isAbsolute(value))
      .sort(([a], [b]) => b.length - a.length)
      .find(([key]) => spec === key || spec.startsWith(`${key}/`));

    if (alias) {
      const [key, value] = alias;
      base = path.join(value, spec === key ? '' : spec.slice(key.length + 1));
    }
  }

  if (!base) return `\0bare:${spec}`;
  return path.normalize(resolveWithExtensions(base) ?? base);
};

/**
 * Prints why a module (RNUtils by default) was pulled into the build graph.
 *
 * It records every resolveId(source, importer) edge, reconstructs the
 * child -> parent graph, and prints ancestor chains when the traced module is
 * loaded. It also dumps a final report if the build fails.
 *
 * Useful env vars:
 *   TRACE_IMPORTS=0                 disable the plugin
 *   TRACE_IMPORT_PATTERN=foo        trace a different module (RegExp source)
 *   TRACE_IMPORT_VERBOSE=1          also print every resolve request edge
 */
export function traceImportsPlugin(options: TraceImportsOptions): Plugin {
  const {
    root,
    pattern = DEFAULT_PATTERN,
    aliases = {},
    maxChains = 8,
  } = options;

  const verbose = process.env.TRACE_IMPORT_VERBOSE === '1';
  const parentsByModule = new Map<string, Set<string>>();
  const importsByModule = new Map<string, Map<string, string>>();
  const tracedModules = new Set<string>();
  const reportedModules = new Set<string>();

  const normalizeId = (id: string) => path.normalize(stripQuery(id));
  const isTraced = (id: string) => pattern.test(stripQuery(id));

  const display = (id: string) => {
    if (!id) return id;
    if (id.startsWith('\0')) return id.slice(1);
    if (!path.isAbsolute(id)) return id;
    const relative = path.relative(root, id);
    return relative && !relative.startsWith('..') ? relative : id;
  };

  const log = (...args: unknown[]) => console.log('[trace-imports]', ...args);

  const recordEdge = (source: string, importer: string) => {
    const from = normalizeId(importer);
    const resolved = resolveSpecifier(source, from, aliases);

    let parents = parentsByModule.get(resolved);
    if (!parents) parentsByModule.set(resolved, (parents = new Set()));
    parents.add(from);

    let imports = importsByModule.get(from);
    if (!imports) importsByModule.set(from, (imports = new Map()));
    imports.set(source, resolved);
  };

  const buildChains = (target: string): string[][] => {
    const chains: string[][] = [];
    const seen = new Set<string>([target]);

    const walk = (node: string, stack: string[], depth: number) => {
      if (chains.length >= maxChains) return;
      if (depth > 100) {
        chains.push([...stack].reverse());
        return;
      }

      const parents = [...(parentsByModule.get(node) ?? [])];
      if (parents.length === 0) {
        chains.push([...stack].reverse());
        return;
      }

      for (const parent of parents) {
        if (seen.has(parent)) continue;
        seen.add(parent);
        stack.push(parent);
        walk(parent, stack, depth + 1);
        stack.pop();
        seen.delete(parent);
      }
    };

    walk(target, [target], 0);
    if (chains.length === 0) chains.push([target]);
    return chains;
  };

  const report = (moduleId: string, heading: string) => {
    const target = normalizeId(moduleId);
    tracedModules.add(target);

    log(heading);
    log(`  module: ${display(target)}`);

    const directImporters = [...(parentsByModule.get(target) ?? [])];
    if (directImporters.length === 0) {
      log('  direct importer(s): <none recorded>');
    } else {
      log('  direct importer(s):');
      for (const importer of directImporters) {
        log(`    - ${display(importer)}`);
      }
    }

    log('  import chain(s) from entry module(s):');
    for (const chain of buildChains(target)) {
      const rendered = chain.map(display).join(`\n      ↳ `);
      log(`    ${rendered}`);
    }

    const imports = importsByModule.get(target);
    if (imports?.size) {
      log('  imports requested by this module:');
      for (const [source, resolved] of imports) {
        const resolvedLabel = resolved.startsWith('\0')
          ? 'UNRESOLVED / EXTERNAL'
          : display(resolved);
        log(`    - ${source} -> ${resolvedLabel}`);
      }
    }
  };

  return {
    name: 'trace-imports',
    enforce: 'pre',

    resolveId(source, importer) {
      // Entry points have no importer; only record real module edges.
      if (!importer) return null;

      recordEdge(source, importer);

      if (isTraced(source)) {
        log(
          `import request: "${source}" from ${display(normalizeId(importer))}`,
        );
      } else if (verbose) {
        log(`edge: ${display(normalizeId(importer))} -> ${source}`);
      }

      return null;
    },

    load(id) {
      if (!isTraced(id)) return null;

      const normalized = normalizeId(id);
      if (reportedModules.has(normalized)) return null;
      reportedModules.add(normalized);

      report(id, 'traced module loaded');
      return null;
    },

    buildEnd(error) {
      // On failure, print a final graph snapshot. By then all import requests
      // that were reached before the failure have been recorded.
      const candidates = new Set<string>([
        ...tracedModules,
        ...[...parentsByModule.keys()].filter(isTraced),
      ]);

      if (candidates.size === 0) return;

      log(
        error
          ? 'build failed; final import graph for traced modules'
          : 'build finished; final import graph for traced modules',
      );
      for (const candidate of candidates) {
        report(candidate, 'final report');
      }
    },
  };
}
