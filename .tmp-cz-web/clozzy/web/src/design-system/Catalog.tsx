import { useEffect, useState, type ReactNode } from 'react'
import avatar from '../../../docs/prototipo-hifi/img/selfie-sueter.jpg'
import { AccountConfirm, type ConfirmAction } from '@/features/account/ui/AccountConfirm'
import { IdCard } from '@/features/account/ui/IdCard'
import { LoadError } from '@/features/account/ui/LoadError'
import { ProfileCard } from '@/features/account/ui/ProfileCard'
import { QrCode } from '@/features/account/ui/QrCode'
import { ScanArea } from '@/features/account/ui/ScanArea'
import { SettingsMenu } from '@/features/account/ui/SettingsMenu'
import { useBrand } from '@/shared/brand/brand'
import { useTheme } from '@/shared/theme/theme'
import { Avatar } from '@/shared/ui/Avatar'
import { AvatarEditor } from '@/shared/ui/AvatarEditor'
import { BrandLogo, BrandSymbol } from '@/shared/ui/Brand'
import { Button } from '@/shared/ui/Button'
import { ButtonRow } from '@/shared/ui/ButtonRow'
import { ConfirmSheet } from '@/shared/ui/ConfirmSheet'
import { Hint } from '@/shared/ui/Hint'
import { Icon } from '@/shared/ui/Icon'
import { IconButton } from '@/shared/ui/IconButton'
import { ICON_SETS, iconNames } from '@/shared/ui/icons'
import { Lede } from '@/shared/ui/Lede'
import { ListRow } from '@/shared/ui/ListRow'
import { LoadingStatus } from '@/shared/ui/LoadingStatus'
import { Notice } from '@/shared/ui/Notice'
import { OptionList } from '@/shared/ui/OptionList'
import { Rail } from '@/shared/ui/Rail'
import { Screen } from '@/shared/ui/Screen'
import { Skeleton } from '@/shared/ui/Skeleton'
import { TextField } from '@/shared/ui/TextField'
import { Toast } from '@/shared/ui/Toast'
import { TopBar } from '@/shared/ui/TopBar'
import { BrandEditor } from './BrandEditor'
import { sampleQr } from './sampleQr'
import { Screens } from './Screens'
import styles from './catalog.module.css'

const COLORS = [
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
]
const TYPES = [
  'lede',
  'title-big',
  'card-title',
  'title',
  'name',
  'button',
  'row',
  'label',
  'support',
]
const SPACES = [1, 2, 3, 4, 5, 6]
const RADII = ['sm', 'md', 'lg', 'xl', 'pill']

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className={styles.section} aria-label={title}>
      <h2>{title}</h2>
      {children}
    </section>
  )
}

function Spec({ name, children }: { name: string; children: ReactNode }) {
  return (
    <article className={styles.spec}>
      <h3>{name}</h3>
      {children}
    </article>
  )
}

export function Catalog() {
  const [theme, setTheme] = useTheme()
  const brand = useBrand()
  const [editing, setEditing] = useState(false)
  useEffect(() => {
    document.title = `${brand.name} · Design system`
  }, [brand.name])
  const [sheet, setSheet] = useState(false)
  const [confirm, setConfirm] = useState<ConfirmAction | null>(null)
  const [file, setFile] = useState<File | null>(null)
  const [text, setText] = useState('')
  const [name, setName] = useState('Rafa')
  const [option, setOption] = useState<'a' | 'b'>('a')
  const [toast, setToast] = useState(false)

  return (
    <>
      <div className={styles.page} inert={editing}>
        <header className={styles.masthead}>
          <BrandLogo />
          <h1>Design system · EP01 Conta simplificada · {brand.name}</h1>
          <div>
            <Button size="sm" onPress={() => setEditing(!editing)}>
              Personalizar marca
            </Button>
          </div>
          <div className={styles.themes}>
            <ButtonRow>
              <Button size="sm" variant={theme === 'preto' ? 'primary' : 'sec'} onPress={() => setTheme('preto')}>
                Escuro
              </Button>
              <Button size="sm" variant={theme === 'branco-preto' ? 'primary' : 'sec'} onPress={() => setTheme('branco-preto')}>
                Claro
              </Button>
            </ButtonRow>
          </div>
        </header>

        <Section title="Cores">
          <ul className={styles.swatches}>
            {COLORS.map((name) => (
              <li key={name}>
                <i style={{ background: `var(--color-${name})` }} />
                <code>--color-{name}</code>
              </li>
            ))}
          </ul>
        </Section>

        <Section title="Tipografia">
          {TYPES.map((name) => (
            <p key={name} className={styles.type}>
              <code>--type-{name}</code>
              <span style={{ font: `var(--type-${name})` }}>Você já está dentro.</span>
            </p>
          ))}
        </Section>

        <Section title="Espaço e raio">
          <ul className={styles.swatches}>
            {SPACES.map((n) => (
              <li key={n}>
                <i className={styles.space} style={{ width: `var(--space-${n})` }} />
                <code>--space-{n}</code>
              </li>
            ))}
            {RADII.map((name) => (
              <li key={name}>
                <i className={styles.radius} style={{ borderRadius: `var(--radius-${name})` }} />
                <code>--radius-{name}</code>
              </li>
            ))}
          </ul>
        </Section>

        <Section title="Ícones">
          <p className={styles.origin}>Biblioteca em uso: {ICON_SETS[brand.iconSet].label}</p>
          <ul className={styles.icons}>
            {iconNames.map((name) => (
              <li key={name}>
                <Icon name={name} />
                <code>{name}</code>
              </li>
            ))}
          </ul>
        </Section>

        <Section title="Design system">
          <p className={styles.origin}>
            <code>shared/ui</code> · sem API nem sessão
          </p>
          <div className={styles.specs}>
            <Spec name="Brand">
              <BrandLogo />
              <BrandSymbol />
            </Spec>
            <Spec name="Button">
              <Button icon="download">primary</Button>
              <Button variant="sec">sec</Button>
              <Button variant="ghost">ghost</Button>
              <Button variant="text">text</Button>
              <Button size="sm" loading>
                sm · loading
              </Button>
            </Spec>
            <Spec name="ButtonRow">
              <ButtonRow>
                <Button variant="sec" icon="image">
                  Galeria
                </Button>
                <Button variant="sec" icon="camera">
                  Câmera
                </Button>
              </ButtonRow>
            </Spec>
            <Spec name="IconButton">
              <div className={styles.inline}>
                <IconButton icon="back" label="voltar" />
              </div>
            </Spec>
            <Spec name="TopBar">
              <TopBar title="Com voltar" onBack={() => {}} />
              <TopBar title="Sem voltar" />
            </Spec>
            <Spec name="Screen">
              <div className={styles.mini}>
                <Screen header={<TopBar title="Topo" />} dock={<Button size="sm">ações (dock)</Button>}>
                  <Hint>Corpo rolável.</Hint>
                </Screen>
              </div>
            </Spec>
            <Spec name="Avatar">
              <div className={styles.inline}>
                <Avatar src={avatar} size="sm" alt="sm" />
                <Avatar src={avatar} size="md" alt="md" />
                <Avatar size="md" alt="sem foto" />
                <Avatar src={avatar} size="lg" alt="lg" />
              </div>
            </Spec>
            <Spec name="AvatarEditor">
              <AvatarEditor currentUrl={null} value={file} onValueChange={setFile} onInvalid={() => {}} />
            </Spec>
            <Spec name="ListRow">
              <div>
                <ListRow icon="user" title="Com ícone" to="/conta/nome" />
                <ListRow icon="theme" title="Com apoio" meta="padrão" onPress={() => {}} />
              </div>
            </Spec>
            <Spec name="TextField">
              <TextField label="Nome" value={text} onValueChange={setText} placeholder="Sem nome" />
            </Spec>
            <Spec name="OptionList">
              <OptionList
                label="Exemplo"
                value={option}
                onValueChange={setOption}
                options={[
                  { value: 'a', title: 'Primeira', meta: 'padrão', icon: 'theme' },
                  { value: 'b', title: 'Segunda', icon: 'theme' },
                ]}
              />
            </Spec>
            <Spec name="Lede">
              <Lede title="Você já está dentro.">Sua conta nasce neste aparelho, sem cadastro.</Lede>
            </Spec>
            <Spec name="Hint">
              <Hint>Texto de apoio abaixo de um bloco.</Hint>
              <Hint align="center">Centralizado.</Hint>
            </Spec>
            <Spec name="LoadingStatus">
              <LoadingStatus label="Abrindo o Random Call…" />
            </Spec>
            <Spec name="Skeleton">
              <Skeleton variant="avatar" />
              <Skeleton variant="row" />
              <Skeleton variant="block" />
            </Spec>
            <Spec name="Notice">
              <Notice>Sem acesso à câmera. Digite o código do cartão.</Notice>
              <Notice tone="error" action={{ label: 'tentar de novo', onPress: () => {} }}>
                Não deu para entrar.
              </Notice>
            </Spec>
            <Spec name="Toast">
              <div className={styles.toastBox}>
                {toast ? <Toast message="Foto atualizada" onDismiss={() => setToast(false)} /> : null}
              </div>
              <Button variant="sec" onPress={() => setToast(true)}>
                mostrar aviso
              </Button>
            </Spec>
            <Spec name="ConfirmSheet">
              <Button variant="sec" onPress={() => setSheet(true)}>
                abrir confirmação
              </Button>
              <ConfirmSheet
                open={sheet}
                onOpenChange={setSheet}
                title="Título da ação"
                body="A consequência em uma frase."
                confirmLabel="confirmar"
                onConfirm={() => setSheet(false)}
              />
            </Spec>
            <Spec name="Rail">
              <div className={styles.mini}>
                <Rail
                  always
                  activeId="configuracoes"
                  items={[
                    { id: 'random-call', label: 'Random Call', icon: 'shuffle', to: '/' },
                    { id: 'configuracoes', label: 'Configurações', icon: 'user', to: '/conta' },
                  ]}
                />
              </div>
            </Spec>
          </div>
        </Section>

        <Section title="Componentes de aplicação">
          <p className={styles.origin}>
            <code>features/account/ui</code> · recebem dados por props
          </p>
          <div className={styles.specs}>
            <Spec name="ProfileCard">
              <ProfileCard
                avatarUrl={avatar}
                name={name}
                onNameChange={setName}
                onNameCommit={() => {}}
                onPhotoPress={() => {}}
              />
            </Spec>
            <Spec name="SettingsMenu">
              <SettingsMenu />
            </Spec>
            <Spec name="IdCard">
              <IdCard avatarUrl={avatar} title="@voce" subtitle="conta ativa · a1b2c3d4">
                <QrCode {...sampleQr} />
              </IdCard>
            </Spec>
            <Spec name="QrCode">
              <QrCode {...sampleQr} />
            </Spec>
            <Spec name="ScanArea">
              <ScanArea label="aponte para o QR do crachá" />
            </Spec>
            <Spec name="LoadError">
              <LoadError code="payload_too_large" />
              <LoadError code="network_error" onRetry={() => {}} />
            </Spec>
            <Spec name="AccountConfirm">
              <Button variant="sec" onPress={() => setConfirm('deactivate')}>
                desativar
              </Button>
              <Button variant="sec" onPress={() => setConfirm('remove')}>
                excluir
              </Button>
              <Button variant="sec" onPress={() => setConfirm('reactivate')}>
                reativar
              </Button>
              <AccountConfirm action={confirm} onCancel={() => setConfirm(null)} onConfirm={() => setConfirm(null)} />
            </Spec>
            <Spec name="AccountLayout">
              <Hint>Menu lateral e coluna central: veja as telas em Web.</Hint>
            </Spec>
          </div>
        </Section>

        <Section title="Telas do EP01">
          <Screens />
        </Section>

      </div>
      {editing ? <BrandEditor onClose={() => setEditing(false)} /> : null}
    </>
  )
}
