import { useSyncExternalStore } from 'react'
import base from '@/brand.json'
import { iconSetIds, type IconSetId } from '@/shared/ui/icons/types'
import { fontStack } from './fonts'

export const themeIds = ['preto', 'branco-preto'] as const
export type ThemeId = (typeof themeIds)[number]

export const colorKeys = [
  'surface',
  'surface-2',
  'chip',
  'line',
  'muted',
  'ink',
  'title',
  'accent',
  'accent-ink',
  'detail',
] as const
export type ColorKey = (typeof colorKeys)[number]

/** `dark` = para fundo escuro · `light` = para fundo claro. Sem imagem, vale o nome em texto. */
export type BrandImage = { dark?: string; light?: string }

/** Tudo o que muda de uma marca para outra. O padrão do app é `src/brand.json`. */
export type BrandConfig = {
  name: string
  logo: BrandImage
  symbol: BrandImage
  fonts: { display?: string; text?: string }
  customFonts: { family: string; src: string }[]
  colors: Record<ThemeId, Partial<Record<ColorKey, string>>>
  iconSet: IconSetId
}

const KEY = 'whitelabel.marca'
const STYLE_ID = 'whitelabel'

// o valor entra em CSS e em `src`: só passa o que tem formato conhecido
const HEX = /^#[0-9a-f]{6}$/i
const FAMILY = /^[\p{L}\p{N} _-]{1,40}$/u
const IMAGE = /^(data:image\/(svg\+xml|png|jpeg|webp);base64,[a-z0-9+/=]+|\/(?!\/)[\w./-]+)$/i
const FONT = /^(data:[\w.+/-]*;base64,[a-z0-9+/=]+|\/(?!\/)[\w./-]+)$/i

type Loose = Record<string, unknown>
const object = (value: unknown): Loose => (value && typeof value === 'object' ? (value as Loose) : {})
const match = (value: unknown, pattern: RegExp) =>
  typeof value === 'string' && pattern.test(value) ? value : undefined

function images(value: unknown): BrandImage {
  const source = object(value)
  return { dark: match(source.dark, IMAGE), light: match(source.light, IMAGE) }
}

export function parseBrand(input: unknown): BrandConfig {
  const source = object(input)
  const fonts = object(source.fonts)
  const colors = object(source.colors)
  const palette = (theme: ThemeId) =>
    Object.fromEntries(
      colorKeys.flatMap((key) => {
        const color = match(object(colors[theme])[key], HEX)
        return color ? [[key, color]] : []
      }),
    )
  return {
    name: typeof source.name === 'string' ? source.name.slice(0, 30) : base.name,
    logo: images(source.logo),
    symbol: images(source.symbol),
    fonts: { display: match(fonts.display, FAMILY), text: match(fonts.text, FAMILY) },
    customFonts: (Array.isArray(source.customFonts) ? source.customFonts : []).flatMap((item) => {
      const family = match(object(item).family, FAMILY)
      const src = match(object(item).src, FONT)
      return family && src ? [{ family, src }] : []
    }),
    colors: { preto: palette('preto'), 'branco-preto': palette('branco-preto') },
    iconSet: iconSetIds.find((id) => id === source.iconSet) ?? 'padrao',
  }
}

export const defaultBrand = parseBrand(base)

/** CSS que sobrepõe os tokens com as escolhas da marca. */
export function brandCss({ fonts, customFonts, colors }: BrandConfig) {
  const rules = customFonts.map(
    ({ family, src }) => `@font-face{font-family:'${family}';src:url("${src}");font-display:swap}`,
  )
  const families = [
    fonts.display && `--cz-fonte-display:${fontStack(fonts.display)};`,
    fonts.text && `--cz-fonte-texto:${fontStack(fonts.text)};`,
  ]
    .filter(Boolean)
    .join('')
  if (families) rules.push(`:root:root,[data-tema][data-tema]{${families}}`)
  for (const theme of themeIds) {
    const vars = Object.entries(colors[theme])
      .map(([key, color]) => `--color-${key}:${color};`)
      .join('')
    if (vars) rules.push(`[data-tema='${theme}'][data-tema='${theme}']{${vars}}`)
  }
  return rules.join('\n')
}

let memory: { raw: string | null; value: BrandConfig } | undefined
const listeners = new Set<() => void>()

function parseSaved(raw: string) {
  try {
    return parseBrand(JSON.parse(raw))
  } catch {
    return defaultBrand
  }
}

/** A marca salva no aparelho (pelo editor do catálogo) vale sobre `brand.json`. */
export function getBrand(): BrandConfig {
  const raw = localStorage.getItem(KEY)
  if (!memory || memory.raw !== raw) memory = { raw, value: raw ? parseSaved(raw) : defaultBrand }
  return memory.value
}

export function applyBrand() {
  let style = document.getElementById(STYLE_ID)
  if (!style) {
    style = document.createElement('style')
    style.id = STYLE_ID
    document.head.append(style)
  }
  style.textContent = brandCss(getBrand())
}

function publish() {
  applyBrand()
  listeners.forEach((listener) => listener())
}

/** Aplica na hora. Devolve `false` se não coube no armazenamento (vale só até recarregar). */
export function setBrand(next: BrandConfig) {
  const value = parseBrand(next)
  let saved = true
  try {
    localStorage.setItem(KEY, JSON.stringify(value))
  } catch {
    saved = false
  }
  memory = { raw: localStorage.getItem(KEY), value }
  publish()
  return saved
}

export function resetBrand() {
  localStorage.removeItem(KEY)
  memory = undefined
  publish()
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export function useBrand() {
  return useSyncExternalStore(subscribe, getBrand)
}

/** Nome da marca em formato de arquivo (ex.: `cracha-<slug>.png`). */
export const brandSlug = (name: string) =>
  name
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '') || 'app'
