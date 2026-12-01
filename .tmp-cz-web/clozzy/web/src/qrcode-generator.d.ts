declare module 'qrcode-generator' {
  type Qr = {
    addData(data: string): void
    make(): void
    getModuleCount(): number
    isDark(row: number, column: number): boolean
  }

  export default function qrcode(typeNumber: TypeNumber, errorCorrectionLevel: 'L' | 'M' | 'Q' | 'H'): Qr
  type TypeNumber = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10
}
