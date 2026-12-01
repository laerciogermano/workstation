/** Distância do par na tela. A API manda passos de 100 m; abaixo disso, só “perto”. */
export function formatDistance(meters: number): string {
  if (meters < 100) return 'perto'
  if (meters < 1_000) return `${Math.round(meters)} m`
  return `${(meters / 1_000).toLocaleString('pt-BR', { maximumFractionDigits: 1 })} km`
}
