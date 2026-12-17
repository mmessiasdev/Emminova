import type { Plugin } from 'vite';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';

type Product = { name: string; slug?: string; link: string };

/**
 * Preenche as colunas do footer.json marcadas com "source": "products" com os itens
 * do products.json, na mesma ordem. Assim a lista de produtos existe em um só lugar.
 */
export function footerProductsPlugin(): Plugin {
  let dataDir = '';

  return {
    name: 'emminova-footer-products',
    enforce: 'pre',
    configResolved(config) {
      dataDir = resolve(config.root, 'src/values/data');
    },
    async transform(code, id) {
      if (!id.split('?')[0].endsWith('/values/data/footer.json')) return null;

      const productsFile = resolve(dataDir, 'products.json');
      // Em desenvolvimento, editar o products.json também atualiza o rodapé.
      this.addWatchFile(productsFile);
      const { items } = JSON.parse(await readFile(productsFile, 'utf8')) as { items: Product[] };

      const footer = JSON.parse(code);
      for (const column of footer.columns) {
        if (column.source !== 'products') continue;
        column.links = items.map(({ name, slug, link }) => slug
          ? { label: name, type: 'navigate', target: `/produtos/${slug}` }
          : { label: name, type: 'href', target: link, blank: true });
      }
      return { code: JSON.stringify(footer), map: null };
    },
  };
}
