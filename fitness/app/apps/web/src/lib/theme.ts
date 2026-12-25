export const THEMES = [
  { id: 'pista', name: 'Pista', sw: ['#0B0B0B', '#FF4D00'] },
  { id: 'giz', name: 'Giz e tijolo', sw: ['#F5F1EA', '#FF4D00'] },
  { id: 'preto', name: 'Preto', sw: ['#000000', '#5B7BFF'] },
  { id: 'lima', name: 'Lima sobre preto', sw: ['#000000', '#C6F432'] },
] as const;
export type ThemeId = (typeof THEMES)[number]['id'];

export function currentTheme(): ThemeId {
  const t = document.documentElement.dataset.theme;
  return THEMES.some((x) => x.id === t) ? (t as ThemeId) : 'pista';
}

export function applyTheme(id: ThemeId): void {
  const go = () => {
    document.documentElement.dataset.theme = id;
    try {
      localStorage.setItem('ft-theme', id);
    } catch {
      /* sem storage */
    }
  };
  if (document.startViewTransition && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    document.startViewTransition(go);
  } else go();
}
