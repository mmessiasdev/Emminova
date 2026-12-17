# Contrato de performance dos temas da landing

Todo tema atual ou futuro é carregado pelo `LandingThemeBoundary`, que fornece a política central por meio de `useLandingPerformance()`.

1. Abaixo de 768 px, nenhuma animação decorativa, autoplay, rolagem suave, canvas ou efeito contínuo deve ser iniciado.
2. `prefers-reduced-motion: reduce` tem o mesmo comportamento estático em qualquer largura.
3. `landing.json.motion.enabled: false` desativa movimento também no desktop.
4. O conteúdo deve nascer em seu estado final visível quando `motionAllowed` for falso; animação nunca pode ser requisito para leitura ou navegação.
5. Interações funcionais — menu, botões, carrossel manual, formulários e links — permanecem disponíveis.
6. Timelines, observers, listeners, timers e `requestAnimationFrame` só podem existir quando necessários e sempre devem ter cleanup.
7. Não crie detecção local de viewport nem leia a intensidade diretamente do JSON. Use `motionAllowed`, `motionIntensity` e `scrollBehavior` do contexto central.

O CSS compartilhado é uma última barreira visual. Componentes JavaScript ainda devem evitar criar trabalho quando o movimento estiver desativado.

## Visibilidade por conteúdo

`landing.json.sections.enabled` autoriza a seção, mas não cria conteúdo ausente. Os temas genéricos seguem as mesmas guardas dos componentes do `theme1`:

- `solutionVideo` exige que a seção de dados não esteja desativada e que `videoUrl` seja preenchida;
- `socialProof`, `benefits`, `howItWorks` e `testimonials` exigem ao menos um item;
- `download` exige `branding.appStoreUrl` ou `branding.playStoreUrl`;
- `hero` permanece obrigatório.

Assim, habilitar uma seção vazia nunca deixa um título ou contêiner órfão na página.
