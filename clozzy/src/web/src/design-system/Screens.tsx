import { useState, type ReactNode } from 'react'
import avatar from '../../../../docs/prototipo-hifi/img/selfie-sueter.jpg'
import { MainMenu, type MenuId } from '@/app/MainMenu'
import { AccountLayout } from '@/features/account/ui/AccountLayout'
import type { ConfirmAction, ConfirmState } from '@/features/account/ui/AccountConfirm'
import { AvatarView } from '@/features/account/ui/AvatarView'
import { BadgeSignInView, type ScanMode } from '@/features/account/ui/BadgeSignInView'
import { BadgeView } from '@/features/account/ui/BadgeView'
import { EntryView } from '@/features/account/ui/EntryView'
import { HomeView } from '@/features/account/ui/HomeView'
import { NameView } from '@/features/account/ui/NameView'
import { SettingsView } from '@/features/account/ui/SettingsView'
import { SignOutView } from '@/features/account/ui/SignOutView'
import { ThemeView } from '@/features/account/ui/ThemeView'
import { cardText } from '@/features/account/cardText'
import { toastMessages } from '@/features/account/messages'
import { useTheme } from '@/shared/theme/theme'
import { Button } from '@/shared/ui/Button'
import { Toast } from '@/shared/ui/Toast'
import { sampleQr } from './sampleQr'
import styles from './catalog.module.css'

export type Device = 'celular' | 'web'

type Context = {
  state: string
  setState: (state: string) => void
  notify: (message: string) => void
  device: Device
  name: string
  setName: (name: string) => void
}

type ScreenSpec = {
  code: string
  title: string
  view: string
  /** o primeiro é o estado inicial */
  states: string[]
  /** menu lateral na web */
  nav?: MenuId
  narrow?: boolean
  render: (context: Context) => ReactNode
}

const noop = () => {}
const ACCOUNT_ID = 'a1b2c3d4-0000-4000-8000-0000a1b2c3d4'

/** Os estados que abrem a folha de confirmação voltam ao inicial ao fechar. */
function confirmFor(
  action: ConfirmAction | null,
  { setState, notify }: Context,
  back: string,
  done: string,
): ConfirmState {
  return {
    action,
    onCancel: () => setState(back),
    onConfirm: () => {
      setState(back)
      notify(done)
    },
  }
}

function Theme({ notify }: Pick<Context, 'notify'>) {
  const [theme, setTheme] = useTheme()
  return (
    <ThemeView
      value={theme}
      onValueChange={(next) => {
        setTheme(next)
        notify(toastMessages.themeApplied)
      }}
    />
  )
}

function Photo({ state, notify }: Context) {
  const [file, setFile] = useState<File | null>(null)
  return (
    <AvatarView
      currentUrl={state === 'sem foto' ? null : avatar}
      value={file}
      onValueChange={setFile}
      onInvalid={(code) => notify(code)}
      onSave={() => notify(toastMessages.photoSaved)}
      onRemove={() => notify(toastMessages.photoRemoved)}
      saving={state === 'enviando'}
      loading={state === 'carregando'}
      loadError={state === 'erro' ? 'network_error' : undefined}
      onRetry={noop}
      errorCode={state === 'arquivo grande' ? 'payload_too_large' : undefined}
    />
  )
}

const SCAN_MODES: Record<string, ScanMode> = {
  pronto: 'idle',
  câmera: 'camera',
  reativar: 'idle',
}

function BadgeSignIn(context: Context) {
  const { state, setState, notify } = context
  const [code, setCode] = useState('')
  return (
    <BadgeSignInView
      mode={SCAN_MODES[state] ?? 'code'}
      onUseCamera={() => setState('câmera')}
      onTypeCode={() => setState('digitar')}
      cameraUnavailable={state === 'sem câmera'}
      code={code}
      onCodeChange={setCode}
      onSubmit={() => notify('Entrando…')}
      errorCode={state === 'código inválido' ? 'invalid_badge_code' : undefined}
      confirm={confirmFor(state === 'reativar' ? 'reactivate' : null, context, 'pronto', 'Conta reativada')}
    />
  )
}

export const SCREENS: ScreenSpec[] = [
  {
    code: 'F01',
    title: 'Entrada',
    view: 'EntryView',
    states: ['abrindo', 'saiu', 'erro', 'reativar'],
    render: (context) => {
      const { state, notify } = context
      const confirm = confirmFor(state === 'reativar' ? 'reactivate' : null, context, 'saiu', 'Conta reativada')
      return state === 'saiu' || state === 'reativar' ? (
        <EntryView
          state="signedOut"
          onEnter={() => notify('Entrando…')}
          onBadge={() => notify('Entrar com crachá (F07)')}
          confirm={confirm}
        />
      ) : (
        <EntryView state="opening" errorCode={state === 'erro' ? 'network_error' : undefined} onRetry={noop} />
      )
    },
  },
  {
    code: 'Início',
    title: 'Tela provisória',
    view: 'HomeView',
    states: ['pronto'],
    nav: 'inicio',
    render: ({ notify }) => <HomeView onSettings={() => notify('Configurações (F02)')} />,
  },
  {
    code: 'F02',
    title: 'Configurações',
    view: 'SettingsView',
    states: ['pronto', 'carregando', 'erro'],
    nav: 'configuracoes',
    render: ({ state, device, name, setName, notify }) => (
      <SettingsView
        showBack={device === 'celular'}
        avatarUrl={avatar}
        name={name}
        onNameChange={setName}
        onNameCommit={noop}
        onPhotoPress={() => notify('Foto de perfil (F03)')}
        loading={state === 'carregando'}
        loadError={state === 'erro' ? 'network_error' : undefined}
        onRetry={noop}
      />
    ),
  },
  {
    code: 'F03',
    title: 'Foto de perfil',
    view: 'AvatarView',
    states: ['com foto', 'sem foto', 'enviando', 'arquivo grande', 'carregando', 'erro'],
    render: (context) => <Photo {...context} />,
  },
  {
    code: 'F04',
    title: 'Alterar nome',
    view: 'NameView',
    states: ['pronto', 'salvando', 'carregando', 'erro'],
    render: ({ state, name, setName, notify }) => (
      <NameView
        value={name}
        onValueChange={setName}
        onSave={() => notify(toastMessages.nameSaved)}
        loading={state === 'carregando'}
        saving={state === 'salvando'}
        errorCode={state === 'erro' ? 'validation_error' : undefined}
      />
    ),
  },
  { code: 'F05', title: 'Tema', view: 'ThemeView', states: ['pronto'], render: (context) => <Theme notify={context.notify} /> },
  {
    code: 'F06',
    title: 'Cartão de autenticação',
    view: 'BadgeView',
    states: ['pronto', 'carregando', 'erro'],
    narrow: true,
    render: ({ state, notify }) => (
      <BadgeView
        text={cardText({ id: ACCOUNT_ID, handle: null })}
        canDownload={state === 'pronto'}
        avatarUrl={avatar}
        qr={state === 'pronto' ? sampleQr : undefined}
        loadError={state === 'erro' ? 'network_error' : undefined}
        onRetry={noop}
        onDownload={() => notify(toastMessages.cardSaved)}
      />
    ),
  },
  {
    code: 'F07',
    title: 'Entrar com crachá',
    view: 'BadgeSignInView',
    states: ['pronto', 'câmera', 'digitar', 'sem câmera', 'código inválido', 'reativar'],
    render: (context) => <BadgeSignIn {...context} />,
  },
  {
    code: 'F08',
    title: 'Sair',
    view: 'SignOutView',
    states: ['pronto', 'desativar', 'excluir', 'erro'],
    render: (context) => {
      const { state, setState, notify } = context
      const action = state === 'desativar' ? 'deactivate' : state === 'excluir' ? 'remove' : null
      return (
        <SignOutView
          onSignOut={() => notify(toastMessages.signedOut)}
          onDeactivate={() => setState('desativar')}
          onRemove={() => setState('excluir')}
          errorCode={state === 'erro' ? 'network_error' : undefined}
          confirm={confirmFor(
            action,
            context,
            'pronto',
            action === 'remove' ? toastMessages.deletionRequested : toastMessages.deactivated,
          )}
        />
      )
    },
  },
]

type FrameProps = { spec: ScreenSpec; device: Device; label?: string } & Pick<Context, 'name' | 'setName'>

/** Uma tela com seletor de estado e avisos próprios. */
function Frame({ spec, device, label = `${spec.code} ${spec.title}`, name, setName }: FrameProps) {
  const [state, setState] = useState(spec.states[0]!)
  const [message, setMessage] = useState<string | null>(null)
  const content = spec.render({ state, setState, notify: setMessage, device, name, setName })
  return (
    <figure className={styles.frame} aria-label={label}>
      <figcaption>
        <b>{spec.code}</b> {spec.title} · <code>{spec.view}</code>
      </figcaption>
      {spec.states.length > 1 ? (
        <div className={styles.states} role="group" aria-label={`Estados de ${spec.code}`}>
          {spec.states.map((item) => (
            <button key={item} type="button" aria-pressed={item === state} onClick={() => setState(item)}>
              {item}
            </button>
          ))}
        </div>
      ) : null}
      <div className={device === 'web' ? styles.browser : styles.phone}>
        {device === 'web' ? (
          <AccountLayout menu={spec.nav ? <MainMenu activeId={spec.nav} always /> : null} narrow={spec.narrow}>
            {content}
          </AccountLayout>
        ) : (
          content
        )}
        {message ? <Toast message={message} onDismiss={() => setMessage(null)} /> : null}
      </div>
    </figure>
  )
}

function DevicePicker({ value, onValueChange }: { value: Device; onValueChange: (device: Device) => void }) {
  return (
    <div className={styles.devices}>
      {(['celular', 'web'] as const).map((item) => (
        <Button key={item} size="sm" variant={item === value ? 'primary' : 'sec'} onPress={() => onValueChange(item)}>
          {item === 'web' ? 'Web' : 'Celular'}
        </Button>
      ))}
    </div>
  )
}

/** Uma tela por vez, para ver a marca mudando enquanto edita. */
export function ScreenPreview() {
  const [spec, setSpec] = useState(SCREENS[0]!)
  const [device, setDevice] = useState<Device>('celular')
  const [name, setName] = useState('')
  return (
    <section className={styles.preview} aria-label="Prévia">
      <DevicePicker value={device} onValueChange={setDevice} />
      <div className={styles.states} role="group" aria-label="Tela da prévia">
        {SCREENS.map((item) => (
          <button key={item.code} type="button" aria-pressed={item === spec} onClick={() => setSpec(item)}>
            {item.code}
          </button>
        ))}
      </div>
      <div className={device === 'web' ? styles.previewWeb : styles.previewPhone}>
        <Frame
          key={`${device}-${spec.code}`}
          label={`Prévia ${spec.code} ${spec.title}`}
          spec={spec}
          device={device}
          name={name}
          setName={setName}
        />
      </div>
    </section>
  )
}

export function Screens() {
  const [device, setDevice] = useState<Device>('celular')
  const [name, setName] = useState('')
  return (
    <>
      <DevicePicker value={device} onValueChange={setDevice} />
      <div className={device === 'web' ? styles.webScreens : styles.screens}>
        {SCREENS.map((spec) => (
          <Frame key={`${device}-${spec.code}`} spec={spec} device={device} name={name} setName={setName} />
        ))}
      </div>
    </>
  )
}
