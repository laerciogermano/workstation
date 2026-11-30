/** Fontes prontas. Gabarito e Figtree vêm no projeto; as demais são do aparelho. */
export const FONT_PRESETS: Record<string, string> = {
  Gabarito: 'Gabarito, system-ui, sans-serif',
  Figtree: 'Figtree, system-ui, sans-serif',
  Sistema: 'system-ui, sans-serif',
  Arredondada: "ui-rounded, 'SF Pro Rounded', Nunito, system-ui, sans-serif",
  Serifa: "Georgia, 'Times New Roman', serif",
  Mono: 'ui-monospace, Menlo, monospace',
}

export const fontStack = (family: string) => FONT_PRESETS[family] ?? `'${family}', system-ui, sans-serif`
