import type { Plugin } from 'vite';
import { resolve } from 'node:path';

const VIRTUAL_PREFIX = 'virtual:landing-data/';
const RESOLVED_PREFIX = '\0' + VIRTUAL_PREFIX;

/** Seções da landing trocadas por uma versão do site, sem alterar src/system/landing. */
const SECTION_OVERRIDES: Record<string, string> = {
  '/components/landing/TechFeatures': 'src/components/TechFeatures.tsx',
};

const isLandingFile = (id = '') => id.replace(/\\/g, '/').includes('/src/system/landing/');

/**
 * Divide a landing em várias, uma por rota (branding.url_landing_types), como no EmmiPlay.
 * Os JSON importados pela landing passam a vir de getLandingData, que usa a pasta do
 * segmento e recorre a src/values/data quando o arquivo não existe nela.
 */
export function landingSegmentationPlugin(): Plugin {
  let root = process.cwd();

  return {
    name: 'emminova-landing-segmentation',
    enforce: 'pre',
    configResolved(config) {
      root = config.root;
    },
    transform(code, id) {
      const file = id.split('?')[0];
      if (!isLandingFile(file) || !/\.[jt]sx?$/.test(file)) return null;
      const transformed = code.replace(
        /(\bfrom\s*)(["'])@values\/data\/([^/"'?#]+\.json)\2/g,
        (_match, prefix: string, quote: string, name: string) => `${prefix}${quote}${VIRTUAL_PREFIX}${name}${quote}`,
      );
      return transformed === code ? null : { code: transformed, map: null };
    },
    resolveId(source, importer) {
      if (source.startsWith(VIRTUAL_PREFIX)) return `\0${source}.js`;
      if (!isLandingFile(importer)) return null;
      const section = Object.keys(SECTION_OVERRIDES).find((path) => source.endsWith(path));
      return section ? resolve(root, SECTION_OVERRIDES[section]).replace(/\\/g, '/') : null;
    },
    load(id) {
      if (!id.startsWith(RESOLVED_PREFIX)) return null;
      const fileName = id.slice(RESOLVED_PREFIX.length, -'.js'.length);
      return `import { getLandingData } from '/src/values/landing/landingData.ts';\nexport default getLandingData(${JSON.stringify(fileName)});`;
    },
  };
}
