export type QrMatrix = { count: number; isDark: (row: number, column: number) => boolean }

/** A biblioteca só carrega em F06. O QR contém somente o código. */
export async function buildQr(code: string): Promise<QrMatrix> {
  const { default: qrcode } = await import('qrcode-generator')
  const qr = qrcode(0, 'M')
  qr.addData(code)
  qr.make()
  return { count: qr.getModuleCount(), isDark: (row, column) => qr.isDark(row, column) }
}
