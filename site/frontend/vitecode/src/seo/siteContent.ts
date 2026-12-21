import onDemand from '@values/data/on-demand.json';
import products from '@values/data/products.json';
import services from '@values/data/services.json';
import type { SiteContent } from './siteSeo';

export const siteContent: SiteContent = {
  products: products.items,
  productsTitle: products.title,
  productsDescription: products.description,
  onDemand,
  services,
};
