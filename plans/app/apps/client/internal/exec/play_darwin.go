package exec

import (
	"fmt"
	"os"
	osexec "os/exec"
	"path/filepath"
	"strings"
)

// openTerminal abre uma janela do Terminal. "open" não passa pelo AppleScript: não pede permissão de automação.
func openTerminal(s playSession) error {
	file, err := writeScript(s, "play.command")
	if err != nil {
		return err
	}
	if out, err := osexec.Command("/usr/bin/open", "-a", "Terminal", file).CombinedOutput(); err != nil {
		_ = os.RemoveAll(filepath.Dir(file))
		return fmt.Errorf("%w: %s", err, strings.TrimSpace(string(out)))
	}
	return nil
}

// openCursor abre a pasta do projeto no Cursor e o chat com o pedido já colado (deeplink; não executa).
func openCursor(dir, prompt string) error {
	if out, err := osexec.Command("/usr/bin/open", "-a", "Cursor", dir).CombinedOutput(); err != nil {
		return fmt.Errorf("abra o Cursor ou instale o app: %w: %s", err, strings.TrimSpace(string(out)))
	}
	if out, err := osexec.Command("/usr/bin/open", promptDeeplink(prompt)).CombinedOutput(); err != nil {
		return fmt.Errorf("%w: %s", err, strings.TrimSpace(string(out)))
	}
	return nil
}
