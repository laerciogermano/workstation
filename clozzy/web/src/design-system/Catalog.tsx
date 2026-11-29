import { useState, type ReactNode } from 'react'
import { Avatar } from '@/shared/ui/Avatar'
import { AvatarEditor } from '@/shared/ui/AvatarEditor'
import { BrandLogo, BrandSymbol } from '@/shared/ui/Brand'
import { Button } from '@/shared/ui/Button'
import { ButtonRow } from '@/shared/ui/ButtonRow'
import { ConfirmSheet } from '@/shared/ui/ConfirmSheet'
import { Hint } from '@/shared/ui/Hint'
import { Icon, iconNames } from '@/shared/ui/Icon'
import { IconButton } from '@/shared/ui/IconButton'
import { IdCard } from '@/shared/ui/IdCard'
import { Lede } from '@/shared/ui/Lede'
import { ListRow } from '@/shared/ui/ListRow'
import { LoadingStatus } from '@/shared/ui/LoadingStatus'
import { LocationTag } from '@/shared/ui/LocationTag'
import { Notice } from '@/shared/ui/Notice'
import { OptionList } from '@/shared/ui/OptionList'
import { ProfileCard } from '@/shared/ui/ProfileCard'
import { QrCode } from '@/shared/ui/QrCode'
import { ScanArea } from '@/shared/ui/ScanArea'
import { Skeleton } from '@/shared/ui/Skeleton'
import { TabBar } from '@/shared/ui/TabBar'
import { Text } from '@/shared/ui/Text'
import { TextField } from '@/shared/ui/TextField'
import { useTheme } from '@/shared/ui/theme'
import { Toast } from '@/shared/ui/Toast'
import { TopBar } from '@/shared/ui/TopBar'
import { UuidLabel } from '@/shared/ui/UuidLabel'
import { avatar, ep01Nav, Ep01Screens } from './Ep01Screens'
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
  'tag',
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
  const [sheet, setSheet] = useState(false)
  const [file, setFile] = useState<File | null>(null)
  const [text, setText] = useState('')
  const [option, setOption] = useState<'a' | 'b'>('a')
  const [toast, setToast] = useState(false)

  return (
    <div className={styles.page}>
      <header className={styles.masthead}>
        <BrandLogo />
        <h1>Design system · EP01 Conta simplificada</h1>
        <div className={styles.themes}>
          <ButtonRow>
            <Button size="sm" variant={theme === 'preto' ? 'primary' : 'sec'} onPress={() => setTheme('preto')}>
              Escuro
            </Button>
            <Button size="sm" variant={theme === 'claro' ? 'primary' : 'sec'} onPress={() => setTheme('claro')}>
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
        <ul className={styles.icons}>
          {iconNames.map((name) => (
            <li key={name}>
              <Icon name={name} />
              <code>{name}</code>
            </li>
          ))}
        </ul>
      </Section>

      <Section title="Componentes">
        <div className={styles.specs}>
          <Spec name="Brand">
            <BrandLogo />
            <BrandSymbol />
          </Spec>
          <Spec name="Button">
            <Button icon="download">primary</Button>
            <Button variant="sec" icon="share">
              sec
            </Button>
            <Button variant="ghost">ghost</Button>
            <Button variant="text">text</Button>
            <Button size="sm" loading>
              sm · loading
            </Button>
          </Spec>
          <Spec name="IconButton">
            <div className={styles.inline}>
              <IconButton icon="back" label="voltar" />
              <IconButton icon="bell" label="notificações" dot />
              <IconButton icon="plus" label="anexar" variant="solid" />
              <IconButton icon="check" label="confirmar" variant="primary" />
            </div>
          </Spec>
          <Spec name="TopBar">
            <TopBar title="Com voltar" onBack={() => {}} trailing={<IconButton icon="bell" label="avisos" dot />} />
            <TopBar title="Tela raiz" />
          </Spec>
          <Spec name="Avatar">
            <div className={styles.inline}>
              <Avatar src={avatar} size="sm" alt="sm" />
              <Avatar src={avatar} size="md" alt="md" ring />
              <Avatar size="md" alt="sem foto" />
              <Avatar src={avatar} size="lg" alt="lg" />
            </div>
          </Spec>
          <Spec name="ListRow">
            <div>
              <ListRow icon="user" title="Com ícone" onPress={() => {}} />
              <ListRow icon="edit" title="Com apoio" meta="recupere a conta em outro aparelho" to="/conta" />
              <ListRow icon="bell" title="Desabilitada" meta="em breve" disabled />
            </div>
          </Spec>
          <Spec name="LocationTag · UuidLabel · Hint · Text">
            <div className={styles.inline}>
              <LocationTag city="Curitiba" />
              <UuidLabel value="a1b2c3d4-0000-4000-8000-00000000abcd" />
            </div>
            <Hint>Texto de apoio abaixo de um bloco.</Hint>
            <Text>Texto de corpo.</Text>
            <Text tone="muted" weight="strong">
              Texto forte e apagado.
            </Text>
          </Spec>
          <Spec name="Notice">
            <Notice icon="mail">Vincule um e-mail antes e não perca nada.</Notice>
            <Notice tone="error" action={{ label: 'tentar de novo', onPress: () => {} }}>
              Não deu para carregar.
            </Notice>
          </Spec>
          <Spec name="Skeleton">
            <Skeleton variant="avatar" />
            <Skeleton variant="row" />
            <Skeleton variant="block" />
          </Spec>
          <Spec name="AvatarEditor">
            <AvatarEditor currentUrl={null} value={file} onValueChange={setFile} onInvalid={() => {}} />
          </Spec>
          <Spec name="ConfirmSheet">
            <Button variant="sec" onPress={() => setSheet(true)}>
              abrir confirmação
            </Button>
            <ConfirmSheet
              open={sheet}
              onOpenChange={setSheet}
              title="Excluir conta?"
              body="Não tem volta. Foto, nome e usuário são apagados."
              confirmLabel="excluir"
              onConfirm={() => setSheet(false)}
            />
          </Spec>
          <Spec name="Lede · LoadingStatus">
            <Lede title="Você já está dentro.">Sua conta nasce neste aparelho, sem cadastro.</Lede>
            <LoadingStatus label="Carregando…" />
          </Spec>
          <Spec name="TextField">
            <TextField label="Apelido" value={text} onValueChange={setText} placeholder="Sem apelido" />
          </Spec>
          <Spec name="OptionList">
            <OptionList
              label="Exemplo"
              value={option}
              onValueChange={setOption}
              options={[
                { value: 'a', title: 'Primeira', meta: 'padrão', icon: 'theme' },
                { value: 'b', title: 'Segunda' },
              ]}
            />
          </Spec>
          <Spec name="ProfileCard">
            <ProfileCard avatarUrl={avatar} name="Rafa" city="Curitiba" onPhotoPress={() => {}} />
          </Spec>
          <Spec name="IdCard · QrCode">
            <IdCard title="@voce" subtitle="conta ativa">
              <QrCode seed={11} size="sm" />
            </IdCard>
          </Spec>
          <Spec name="ScanArea">
            <ScanArea label="aponte para o QR do crachá" />
          </Spec>
          <Spec name="Toast">
            <div className={styles.toastBox}>
              {toast ? <Toast message="Foto atualizada" onDismiss={() => setToast(false)} /> : null}
            </div>
            <Button variant="sec" onPress={() => setToast(true)}>
              mostrar aviso
            </Button>
          </Spec>
          <Spec name="TabBar">
            <TabBar items={ep01Nav} activeId="config" always />
            <TabBar activeId="conta" always />
          </Spec>
        </div>
      </Section>

      <Section title="Telas do EP01">
        <Ep01Screens />
      </Section>
    </div>
  )
}
