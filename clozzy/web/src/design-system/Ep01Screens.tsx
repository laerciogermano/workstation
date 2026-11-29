import { useState, type ReactNode } from 'react'
import avatar from '../../../docs/prototipo-hifi/img/selfie-sueter.jpg'
import { Avatar } from '@/shared/ui/Avatar'
import { BrandSymbol } from '@/shared/ui/Brand'
import { Button } from '@/shared/ui/Button'
import { ButtonRow } from '@/shared/ui/ButtonRow'
import { Hint } from '@/shared/ui/Hint'
import { IdCard } from '@/shared/ui/IdCard'
import { Lede } from '@/shared/ui/Lede'
import { ListRow } from '@/shared/ui/ListRow'
import { LoadingStatus } from '@/shared/ui/LoadingStatus'
import { Notice } from '@/shared/ui/Notice'
import { OptionList } from '@/shared/ui/OptionList'
import { ProfileCard } from '@/shared/ui/ProfileCard'
import { QrCode } from '@/shared/ui/QrCode'
import { ScanArea } from '@/shared/ui/ScanArea'
import { Screen } from '@/shared/ui/Screen'
import { Rail, type NavItem } from '@/shared/ui/TabBar'
import { TextField } from '@/shared/ui/TextField'
import { useTheme } from '@/shared/ui/theme'
import { Toast } from '@/shared/ui/Toast'
import { TopBar } from '@/shared/ui/TopBar'
import styles from './catalog.module.css'

/** Menu do EP01 no hi-fi. */
export const ep01Nav: NavItem[] = [
  { id: 'random-call', label: 'Random Call', icon: 'shuffle', to: '/random' },
  { id: 'config', label: 'Configurações', icon: 'user', to: '/conta' },
]

export { avatar }

type ScreenProps = {
  name: string
  onNameChange: (name: string) => void
  notify: (message: string) => void
}

const back = () => {}

function Entry() {
  return (
    <Screen center>
      <BrandSymbol />
      <Lede title="Você já está dentro." align="center">
        Sua conta nasce neste aparelho, sem cadastro.
      </Lede>
      <LoadingStatus label="Abrindo o Random Call…" />
    </Screen>
  )
}

function Settings({ name, onNameChange, notify, web }: ScreenProps & { web?: boolean }) {
  return (
    <Screen header={<TopBar title="Configurações" onBack={web ? undefined : back} />}>
      <ProfileCard
        avatarUrl={avatar}
        name={name}
        onNameChange={onNameChange}
        city="Curitiba"
        onPhotoPress={() => notify('Foto de perfil (F03)')}
      />
      <div>
        {(
          [
            ['user', 'Alterar nome'],
            ['camera', 'Foto de perfil'],
            ['theme', 'Tema'],
            ['card', 'Cartão de autenticação'],
            ['out', 'Sair'],
          ] as const
        ).map(([icon, title]) => (
          <ListRow key={title} icon={icon} title={title} onPress={() => notify(title)} />
        ))}
      </div>
    </Screen>
  )
}

function Photo({ notify }: ScreenProps) {
  return (
    <Screen
      center
      header={<TopBar title="Foto de perfil" onBack={back} />}
      dock={
        <>
          <Button onPress={() => notify('Foto atualizada')}>Salvar foto</Button>
          <Button variant="text" onPress={() => notify('Foto removida')}>
            Remover foto
          </Button>
        </>
      }
    >
      <Avatar src={avatar} size="xl" alt="foto de perfil" />
      <Hint align="center">É ela que aparece para quem você puxa assunto.</Hint>
      <ButtonRow>
        <Button variant="sec" icon="image" onPress={() => notify('Galeria aberta')}>
          Galeria
        </Button>
        <Button variant="sec" icon="camera" onPress={() => notify('Câmera aberta')}>
          Câmera
        </Button>
      </ButtonRow>
    </Screen>
  )
}

function Rename({ name, onNameChange, notify }: ScreenProps) {
  return (
    <Screen
      header={<TopBar title="Alterar nome" onBack={back} />}
      dock={<Button onPress={() => notify('Nome atualizado')}>Salvar nome</Button>}
    >
      <TextField label="Nome" value={name} onValueChange={onNameChange} placeholder="Sem nome" maxLength={30} />
      <Hint>É o nome que aparece para quem você puxa assunto. Sem um nome, fica “Sem nome”.</Hint>
    </Screen>
  )
}

function ThemeChoice() {
  const [theme, setTheme] = useTheme()
  return (
    <Screen header={<TopBar title="Tema" onBack={back} />}>
      <OptionList
        label="Tema"
        value={theme}
        onValueChange={setTheme}
        options={[
          { value: 'preto', title: 'Escuro', meta: 'padrão', icon: 'theme' },
          { value: 'claro', title: 'Claro', meta: 'fundo branco', icon: 'theme' },
        ]}
      />
      <Hint>Vale neste aparelho. A chamada fica sempre escura.</Hint>
    </Screen>
  )
}

function AuthCard({ notify }: ScreenProps) {
  return (
    <Screen
      center
      header={<TopBar title="Cartão de autenticação" onBack={back} />}
      dock={
        <Button icon="download" onPress={() => notify('Cartão salvo nas fotos')}>
          Baixar cartão
        </Button>
      }
    >
      <IdCard
        avatarUrl={avatar}
        title="@voce"
        subtitle="conta ativa · a1b2c3d4"
        footnote="mostre para entrar com sua conta"
      >
        <QrCode seed={11} size="sm" />
      </IdCard>
    </Screen>
  )
}

function ScanCard({ notify }: ScreenProps) {
  return (
    <Screen
      header={<TopBar title="Entrar com crachá" onBack={back} />}
      dock={
        <>
          <Button icon="camera" onPress={() => notify('Câmera aberta')}>
            Usar câmera
          </Button>
          <Button variant="ghost" onPress={() => notify('Digite o código do crachá')}>
            Digitar código
          </Button>
        </>
      }
    >
      <ScanArea label="aponte para o QR do crachá" />
      <Hint align="center">a sessão fica vinculada ao uuid desta conta</Hint>
    </Screen>
  )
}

function SignOut({ notify }: ScreenProps) {
  return (
    <Screen
      header={<TopBar title="Sair" onBack={back} />}
      dock={
        <>
          <Button onPress={() => notify('Você saiu')}>Sair deste aparelho</Button>
          <Button variant="ghost" onPress={() => notify('Conta desativada')}>
            Desativar conta
          </Button>
          <Button variant="text" onPress={() => notify('Pedido de exclusão enviado')}>
            Excluir conta
          </Button>
        </>
      }
    >
      <Lede title="Vai sair deste aparelho?">
        Sem e-mail vinculado, uma conta nova pode ser criada na próxima abertura.
      </Lede>
      <Notice icon="mail">Vincule um e-mail antes e não perca nada.</Notice>
    </Screen>
  )
}

/** Frame com estado próprio de toast, para os avisos aparecerem dentro da tela. */
function Frame({
  code,
  title,
  web,
  children,
}: {
  code: string
  title: string
  web?: boolean
  children: (notify: (message: string) => void) => ReactNode
}) {
  const [message, setMessage] = useState<string | null>(null)
  return (
    <figure className={styles.frame}>
      <div className={web ? styles.browser : styles.phone}>
        {children(setMessage)}
        {message ? <Toast message={message} onDismiss={() => setMessage(null)} /> : null}
      </div>
      <figcaption>
        <b>{code}</b> {title}
      </figcaption>
    </figure>
  )
}

export function Ep01Screens() {
  const [name, setName] = useState('')
  const shared = { name, onNameChange: setName }
  const screens = [
    ['F01', 'Sessão UUID', () => <Entry />],
    ['F02', 'Configurações', (notify) => <Settings {...shared} notify={notify} />],
    ['F03', 'Foto de perfil', (notify) => <Photo {...shared} notify={notify} />],
    ['F04', 'Alterar nome', (notify) => <Rename {...shared} notify={notify} />],
    ['F05', 'Tema', () => <ThemeChoice />],
    ['F06', 'Cartão de autenticação', (notify) => <AuthCard {...shared} notify={notify} />],
    ['F07', 'Entrar com crachá', (notify) => <ScanCard {...shared} notify={notify} />],
    ['F08', 'Sair', (notify) => <SignOut {...shared} notify={notify} />],
  ] satisfies [string, string, (notify: (message: string) => void) => ReactNode][]

  return (
    <>
      <div className={styles.screens}>
        {screens.map(([code, title, render]) => (
          <Frame key={code} code={code} title={title}>
            {render}
          </Frame>
        ))}
      </div>
      <Frame code="F02" title="Configurações · web (menu lateral)" web>
        {(notify) => (
          <>
            <Rail items={ep01Nav} activeId="config" always />
            <div className={styles.column}>
              <Settings {...shared} notify={notify} web />
            </div>
          </>
        )}
      </Frame>
    </>
  )
}
