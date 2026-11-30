// roda antes de a tela ser desenhada (D27); arquivo à parte por causa da CSP
try {
  if (localStorage.getItem('clozzy.tema') === 'branco-preto') {
    document.documentElement.setAttribute('data-tema', 'branco-preto')
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', '#ffffff')
  }
} catch {
  // armazenamento bloqueado: fica o tema padrão
}
