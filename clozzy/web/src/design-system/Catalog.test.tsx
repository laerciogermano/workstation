import { fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { afterEach, expect, it } from 'vitest'
import { defaultBrand, getBrand, parseBrand, resetBrand } from '@/shared/brand/brand'
import { ICON_SETS, iconNames, iconSetIds } from '@/shared/ui/icons'
import { Catalog } from './Catalog'
import { SCREENS } from './Screens'

afterEach(resetBrand)

const open = () =>
  render(
    <MemoryRouter>
      <Catalog />
    </MemoryRouter>,
  )

const names = (files: Record<string, unknown>) =>
  Object.keys(files)
    .filter((path) => !path.endsWith('.test.tsx'))
    .map((path) => path.split('/').pop()!.replace('.tsx', ''))

const frame = (code: string) => within(screen.getByRole('figure', { name: new RegExp(`^${code} `) }))
const choose = (code: string, state: string) =>
  fireEvent.click(frame(code).getByRole('button', { name: state, pressed: false }))

it('todo componente do design system e da aplicação está no catálogo', () => {
  open()
  const listed = screen.getAllByRole('heading', { level: 3 }).map((heading) => heading.textContent)
  const views = SCREENS.map((spec) => spec.view)
  const files = [
    ...names(import.meta.glob('../shared/ui/*.tsx')),
    ...names(import.meta.glob('../features/account/ui/*.tsx')),
  ]
  // Icon aparece em Fundamentos
  expect(files.filter((name) => name !== 'Icon' && !listed.includes(name) && !views.includes(name))).toEqual([])
})

it('mostra as telas do EP01 no celular e na web, e todos os ícones', () => {
  open()
  for (const code of ['F01', 'Início', 'F02', 'F03', 'F04', 'F05', 'F06', 'F07', 'F08']) expect(frame(code)).toBeTruthy()
  expect(frame('F02').queryByRole('navigation', { name: 'principal' })).toBeNull()
  fireEvent.click(screen.getByRole('button', { name: 'Web' }))
  expect(frame('F02').getByRole('navigation', { name: 'principal' })).toBeTruthy()
  const icons = screen.getByRole('region', { name: 'Ícones' })
  for (const name of iconNames) expect(within(icons).getByText(name)).toBeTruthy()
})

it('cada estado de cada tela abre sem erro', () => {
  open()
  for (const spec of SCREENS) {
    for (const state of spec.states.slice(1)) {
      choose(spec.code, state)
      const cancel = screen.queryByRole('button', { name: 'cancelar' })
      if (cancel) fireEvent.click(cancel)
    }
  }
})

it('desativar pede confirmação', () => {
  open()
  fireEvent.click(frame('F08').getByRole('button', { name: 'Desativar conta' }))
  expect(screen.getByRole('heading', { name: 'Desativar conta?' })).toBeTruthy()
  fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'desativar' }))
  expect(screen.getByText('Conta desativada')).toBeTruthy()
})

it('o tema vale na hora e fica salvo', () => {
  open()
  fireEvent.click(frame('F05').getByRole('radio', { name: /Claro/ }))
  expect(document.documentElement.dataset.tema).toBe('branco-preto')
  expect(localStorage.getItem('clozzy.tema')).toBe('branco-preto')
  fireEvent.click(frame('F05').getByRole('radio', { name: /Escuro/ }))
  expect(document.documentElement.dataset.tema).toBe('preto')
})

it('o nome digitado vale em F02 e F04', () => {
  open()
  fireEvent.change(frame('F04').getByRole('textbox', { name: 'Nome' }), { target: { value: 'Lara' } })
  expect((frame('F02').getByRole('textbox', { name: 'seu nome' }) as HTMLInputElement).value).toBe('Lara')
})

const editor = () => {
  fireEvent.click(screen.getByRole('button', { name: 'Personalizar marca' }))
  return within(screen.getByRole('complementary', { name: 'Personalizar marca' }))
}
const fields = () => within(screen.getByRole('group', { name: 'Campos da marca' }))
const styleTag = () => document.getElementById('whitelabel')!.textContent

it('trocar o nome troca o logo da marca pelo nome em todas as telas', () => {
  open()
  const panel = editor()
  fireEvent.change(panel.getByRole('textbox', { name: 'Nome da plataforma' }), { target: { value: 'Acme' } })
  expect(screen.queryByRole('img', { name: 'Clozzy' })).toBeNull()
  expect(frame('F01').getByRole('img', { name: 'Acme' })).toBeTruthy()
  expect(document.title).toBe('Acme · Design system')
  fireEvent.change(panel.getByRole('textbox', { name: 'Nome da plataforma' }), { target: { value: 'Clozzy' } })
  expect(getBrand().logo).toEqual(defaultBrand.logo)
})

it('cor e fonte editadas valem na hora, só no tema escolhido', () => {
  open()
  const panel = editor()
  fireEvent.change(panel.getByLabelText('Botão principal'), { target: { value: '#123456' } })
  fireEvent.change(panel.getByRole('combobox', { name: 'Títulos e botões' }), { target: { value: 'Serifa' } })
  expect(styleTag()).toContain("[data-tema='preto'][data-tema='preto']{--color-accent:#123456;}")
  expect(styleTag()).toContain('--cz-fonte-display:Georgia')
  expect(styleTag()).not.toContain('branco-preto')
  fireEvent.click(panel.getByRole('button', { name: 'Restaurar marca padrão' }))
  expect(styleTag()).toBe('')
})

it('a biblioteca de ícones escolhida vale na página inteira, com todos os ícones', () => {
  open()
  const panel = editor()
  for (const id of iconSetIds) {
    fireEvent.change(panel.getByRole('combobox', { name: 'Biblioteca de ícones' }), { target: { value: id } })
    const icons = [...document.querySelectorAll('[data-icon]')]
    expect(icons.every((icon) => icon.getAttribute('data-icon-set') === id && icon.querySelector('svg'))).toBe(true)
    expect(Object.keys(ICON_SETS[id].icons).sort()).toEqual([...iconNames].sort())
  }
})

it('marca importada não injeta CSS nem endereço externo', () => {
  const brand = parseBrand({
    name: 'x',
    logo: { dark: 'https://fora.test/a.png', light: 'javascript:alert(1)' },
    fonts: { display: "a';}body{display:none" },
    colors: { preto: { surface: 'red;}body{}' } },
    iconSet: 'outra',
  })
  expect(brand.logo).toEqual({ dark: undefined, light: undefined })
  expect(brand.fonts.display).toBeUndefined()
  expect(brand.colors.preto).toEqual({})
  expect(brand.iconSet).toBe('padrao')
})

it('o editor mostra a imagem em uso em cada logo e símbolo', () => {
  open()
  const panel = editor()
  const slots = [
    ['Logo · fundo escuro', defaultBrand.logo.dark],
    ['Logo · fundo claro', defaultBrand.logo.light],
    ['Símbolo · fundo escuro', defaultBrand.symbol.dark],
    ['Símbolo · fundo claro', defaultBrand.symbol.light],
  ]
  for (const [label, src] of slots) {
    expect(panel.getByRole('img', { name: `${label} em uso` }).getAttribute('src')).toBe(src)
  }
  fireEvent.click(panel.getByRole('button', { name: 'Só o nome' }))
  expect(fields().queryAllByRole('img')).toEqual([])
  expect(fields().getAllByText('Clozzy')).toHaveLength(2)
})

it('a prévia ao lado do editor acompanha a marca e troca de tela', () => {
  open()
  const panel = editor()
  fireEvent.change(panel.getByRole('textbox', { name: 'Nome da plataforma' }), { target: { value: 'Acme' } })
  expect(within(panel.getByRole('figure', { name: /Prévia F01/ })).getByRole('img', { name: 'Acme' })).toBeTruthy()
  fireEvent.click(within(panel.getByRole('group', { name: 'Tela da prévia' })).getByRole('button', { name: 'F06' }))
  expect(within(panel.getByRole('figure', { name: /Prévia F06/ })).getByText('Acme')).toBeTruthy()
  fireEvent.click(panel.getByRole('button', { name: 'Fechar' }))
  expect(screen.queryByRole('complementary', { name: 'Personalizar marca' })).toBeNull()
})
