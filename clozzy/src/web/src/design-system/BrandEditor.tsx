import { useEffect, useState, type ReactNode } from 'react'
import {
  colorKeys,
  defaultBrand,
  parseBrand,
  resetBrand,
  setBrand,
  useBrand,
  type BrandConfig,
  type ColorKey,
} from '@/shared/brand/brand'
import { FONT_PRESETS } from '@/shared/brand/fonts'
import { useTheme } from '@/shared/theme/theme'
import { Button } from '@/shared/ui/Button'
import { ButtonRow } from '@/shared/ui/ButtonRow'
import { Hint } from '@/shared/ui/Hint'
import { Icon } from '@/shared/ui/Icon'
import { ICON_SETS, iconNames, iconSetIds, type IconSetId } from '@/shared/ui/icons'
import { Notice } from '@/shared/ui/Notice'
import { TextField } from '@/shared/ui/TextField'
import { ScreenPreview } from './Screens'
import styles from './editor.module.css'

const COLOR_LABELS: Record<ColorKey, string> = {
  surface: 'Fundo',
  'surface-2': 'Blocos',
  chip: 'Botão secundário',
  line: 'Linhas',
  muted: 'Texto de apoio',
  ink: 'Texto',
  title: 'Títulos',
  accent: 'Botão principal',
  'accent-ink': 'Texto do botão',
  detail: 'Detalhe',
}

const IMAGES = [
  { slot: 'logo', side: 'dark', label: 'Logo · fundo escuro' },
  { slot: 'logo', side: 'light', label: 'Logo · fundo claro' },
  { slot: 'symbol', side: 'dark', label: 'Símbolo · fundo escuro' },
  { slot: 'symbol', side: 'light', label: 'Símbolo · fundo claro' },
] as const

const same = (a: object, b: object) => JSON.stringify(a) === JSON.stringify(b)

function readFile(file: File) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result))
    reader.onerror = () => reject(reader.error)
    reader.readAsDataURL(file)
  })
}

/** `#abc` → `#aabbcc` (o seletor de cor só aceita 6 dígitos). */
function toHex(value: string) {
  const color = value.trim().toLowerCase()
  if (/^#[0-9a-f]{3}$/.test(color)) return `#${[...color.slice(1)].map((c) => c + c).join('')}`
  return /^#[0-9a-f]{6}$/.test(color) ? color : '#000000'
}

/** Como a imagem aparece no fundo em que será usada; sem imagem, o nome ou a inicial. */
function ImagePreview({
  brand,
  slot,
  side,
  label,
}: {
  brand: BrandConfig
  slot: 'logo' | 'symbol'
  side: 'dark' | 'light'
  label: string
}) {
  const name = brand.name.trim() || defaultBrand.name
  const src = brand[slot][side] ?? brand[slot][side === 'dark' ? 'light' : 'dark']
  return (
    <span className={`${styles.thumb} ${styles[slot]}`} data-tema={side === 'dark' ? 'preto' : 'branco-preto'}>
      {src ? <img src={src} alt={`${label} em uso`} /> : <b>{slot === 'logo' ? name : Array.from(name)[0]}</b>}
    </span>
  )
}

function FilePicker({
  label,
  accept,
  onPick,
  children,
}: {
  label: string
  accept: string
  onPick: (file: File) => void
  /** prévia do que está em uso */
  children?: ReactNode
}) {
  return (
    <label className={styles.file}>
      <span>{label}</span>
      {children}
      <input
        aria-label={label}
        type="file"
        accept={accept}
        onChange={(event) => {
          const file = event.target.files?.[0]
          event.target.value = ''
          if (file) onPick(file)
        }}
      />
    </label>
  )
}

/** Editor white label: tudo vale na hora, na página inteira. */
export function BrandEditor({ onClose }: { onClose: () => void }) {
  const brand = useBrand()
  const [theme, setTheme] = useTheme()
  const [error, setError] = useState<string | null>(null)
  const [computed, setComputed] = useState<Partial<Record<ColorKey, string>>>({})

  // cores em uso no tema, para o seletor partir do valor certo
  useEffect(() => {
    const root = getComputedStyle(document.documentElement)
    // o valor só existe depois que o CSS da marca entra no DOM
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setComputed(Object.fromEntries(colorKeys.map((key) => [key, root.getPropertyValue(`--color-${key}`)])))
  }, [brand, theme])

  const update = (patch: Partial<BrandConfig>) => {
    const saved = setBrand({ ...brand, ...patch })
    setError(saved ? null : 'Arquivo grande demais para salvar no navegador. Exporte a marca antes de recarregar.')
  }

  // com o logo de fábrica, trocar o nome passa a mostrá-lo em texto (e voltar o nome devolve o logo)
  const rename = (name: string) => {
    const original = name === defaultBrand.name
    const untouched = (slot: 'logo' | 'symbol') =>
      same(brand[slot], defaultBrand[slot]) || (!brand[slot].dark && !brand[slot].light)
    const image = (slot: 'logo' | 'symbol') =>
      untouched(slot) ? (original ? defaultBrand[slot] : {}) : brand[slot]
    update({ name, logo: image('logo'), symbol: image('symbol') })
  }

  const upload = async (file: File, apply: (data: string) => void, accepted: (data: string) => boolean) => {
    const data = await readFile(file)
    if (accepted(data)) apply(data)
    else setError('Formato não aceito.')
  }

  const families = [...Object.keys(FONT_PRESETS), ...brand.customFonts.map((font) => font.family)]

  const exportBrand = () => {
    const url = URL.createObjectURL(new Blob([`${JSON.stringify(brand, null, 2)}\n`], { type: 'application/json' }))
    const link = document.createElement('a')
    link.href = url
    link.download = 'brand.json'
    link.click()
    URL.revokeObjectURL(url)
  }

  return (
    <aside className={styles.panel} aria-label="Personalizar marca">
      <div className={styles.controls} role="group" aria-label="Campos da marca">
        <header className={styles.head}>
          <h2>Marca</h2>
          <Button size="sm" variant="sec" onPress={onClose}>
            Fechar
          </Button>
        </header>
        {error ? <Notice tone="error">{error}</Notice> : null}

        <section>
          <h3>Plataforma</h3>
          <TextField label="Nome da plataforma" value={brand.name} onValueChange={rename} maxLength={30} />
          {IMAGES.map(({ slot, side, label }) => (
            <FilePicker
              key={label}
              label={label}
              accept="image/svg+xml,image/png,image/jpeg,image/webp"
              onPick={(file) =>
                void upload(
                  file,
                  (data) => update({ [slot]: { ...brand[slot], [side]: data } }),
                  (data) => Boolean(parseBrand({ logo: { dark: data } }).logo.dark),
                )
              }
            >
              <ImagePreview brand={brand} slot={slot} side={side} label={label} />
            </FilePicker>
          ))}
          <ButtonRow>
            <Button size="sm" variant="sec" onPress={() => update({ logo: {}, symbol: {} })}>
              Só o nome
            </Button>
            <Button
              size="sm"
              variant="sec"
              onPress={() => update({ logo: defaultBrand.logo, symbol: defaultBrand.symbol })}
            >
              Logos padrão
            </Button>
          </ButtonRow>
        </section>

        <section>
          <h3>Cores</h3>
          <ButtonRow>
            <Button size="sm" variant={theme === 'preto' ? 'primary' : 'sec'} onPress={() => setTheme('preto')}>
              Tema escuro
            </Button>
            <Button
              size="sm"
              variant={theme === 'branco-preto' ? 'primary' : 'sec'}
              onPress={() => setTheme('branco-preto')}
            >
              Tema claro
            </Button>
          </ButtonRow>
          {colorKeys.map((key) => {
            const value = toHex(brand.colors[theme][key] ?? computed[key] ?? '')
            return (
              <label key={key} className={styles.color}>
                <span>{COLOR_LABELS[key]}</span>
                <code>{value}</code>
                <input
                  type="color"
                  aria-label={COLOR_LABELS[key]}
                  value={value}
                  onChange={(event) =>
                    update({
                      colors: { ...brand.colors, [theme]: { ...brand.colors[theme], [key]: event.target.value } },
                    })
                  }
                />
              </label>
            )
          })}
          <Button size="sm" variant="ghost" onPress={() => update({ colors: { ...brand.colors, [theme]: {} } })}>
            Restaurar cores deste tema
          </Button>
        </section>

        <section>
          <h3>Fontes</h3>
          {(
            [
              ['display', 'Títulos e botões', 'Gabarito'],
              ['text', 'Texto', 'Figtree'],
            ] as const
          ).map(([role, label, fallback]) => (
            <label key={role} className={styles.select}>
              <span>{label}</span>
              <select
                value={brand.fonts[role] ?? fallback}
                onChange={(event) => update({ fonts: { ...brand.fonts, [role]: event.target.value } })}
              >
                {families.map((family) => (
                  <option key={family} value={family}>
                    {family}
                  </option>
                ))}
              </select>
            </label>
          ))}
          <FilePicker
            label="Enviar fonte (TTF, OTF, WOFF, WOFF2)"
            accept=".ttf,.otf,.woff,.woff2"
            onPick={(file) => {
              const family = file.name.replace(/\.[^.]+$/, '').replace(/[^\p{L}\p{N} _-]+/gu, ' ').trim().slice(0, 40)
              void upload(
                file,
                (src) =>
                  update({
                    customFonts: [...brand.customFonts.filter((font) => font.family !== family), { family, src }],
                  }),
                (src) => parseBrand({ customFonts: [{ family, src }] }).customFonts.length === 1,
              )
            }}
          />
          <Hint>A fonte enviada passa a aparecer nas duas listas.</Hint>
        </section>

        <section>
          <h3>Ícones</h3>
          <label className={styles.select}>
            <span>Biblioteca de ícones</span>
            <select value={brand.iconSet} onChange={(event) => update({ iconSet: event.target.value as IconSetId })}>
              {iconSetIds.map((id) => (
                <option key={id} value={id}>
                  {ICON_SETS[id].label}
                </option>
              ))}
            </select>
          </label>
          <div className={styles.preview}>
            {iconNames.map((name) => (
              <Icon key={name} name={name} />
            ))}
          </div>
        </section>

        <section>
          <h3>Arquivo da marca</h3>
          <Button size="sm" icon="download" onPress={exportBrand}>
            Exportar brand.json
          </Button>
          <FilePicker
            label="Importar brand.json"
            accept="application/json,.json"
            onPick={(file) => {
              void file
                .text()
                .then((text) => update(parseBrand(JSON.parse(text))))
                .catch(() => setError('Não deu para ler o arquivo.'))
            }}
          />
          <Button size="sm" variant="ghost" onPress={resetBrand}>
            Restaurar marca padrão
          </Button>
          <Hint>As mudanças ficam neste navegador. Para valer no app, substitua src/brand.json pelo arquivo exportado.</Hint>
        </section>
      </div>
      <ScreenPreview />
    </aside>
  )
}
