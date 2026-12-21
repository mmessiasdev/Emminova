/**
 * Endereços antigos, em português, e a rota atual de cada um. Na Vercel o redirecionamento
 * permanente (301/308) vem do vercel.json; aqui ele vale para a navegação interna e o ambiente local.
 */
export const legacyRoutes: Record<string, string> = {
  '/software-sob-demanda': '/custom-software',
  '/consultoria-erp': '/erp-consulting',
  '/consultoria-ciberseguranca': '/cybersecurity-consulting',
  '/consultoria-ti': '/it-consulting',
  '/produtos': '/products',
};
