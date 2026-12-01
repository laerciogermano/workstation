import { ListRow } from '@/shared/ui/ListRow'

/** Linhas das Configurações no EP01. */
export function SettingsMenu() {
  return (
    <div>
      <ListRow icon="user" title="Alterar nome" to="/conta/nome" />
      <ListRow icon="camera" title="Foto de perfil" to="/conta/foto" />
      <ListRow icon="theme" title="Tema" to="/conta/tema" />
      <ListRow icon="card" title="Cartão de autenticação" to="/conta/cracha" />
      <ListRow icon="out" title="Sair" to="/conta/sair" />
    </div>
  )
}
