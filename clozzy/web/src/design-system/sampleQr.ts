/** Matriz de exemplo para o catálogo (desenho do hi-fi; não codifica dado). */
const N = 25

function build(seed: number) {
  let s = seed
  const dark = new Set<number>()
  for (let row = 0; row < N; row++) {
    for (let column = 0; column < N; column++) {
      s = (s * 48271) % 2147483647
      const x = column < 8 ? column : column - (N - 7)
      const y = row < 8 ? row : row - (N - 7)
      const finder = (column < 8 && row < 8) || (column > 16 && row < 8) || (column < 8 && row > 16)
      const ring = Math.max(Math.abs(x - 3), Math.abs(y - 3))
      if (finder ? ring === 3 || ring <= 1 : s % 100 < 47) dark.add(row * N + column)
    }
  }
  return dark
}

const dark = build(11)

export const sampleQr = { count: N, isDark: (row: number, column: number) => dark.has(row * N + column) }
