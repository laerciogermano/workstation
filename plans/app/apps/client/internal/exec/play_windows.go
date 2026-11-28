package exec

import (
	"errors"
	"fmt"
	"os/exec"
	"syscall"
)

func openTerminal(playSession) error {
	return errors.New("abrir a IA num terminal ainda não é suportado no Windows")
}

// openCursor tenta o deeplink do prompt; a pasta do projeto fica a cargo da janela já aberta do Cursor.
func openCursor(dir, prompt string) error {
	if bin, err := exec.LookPath("cursor"); err == nil {
		cmd := exec.Command(bin, "--reuse-window", dir)
		cmd.SysProcAttr = &syscall.SysProcAttr{CreationFlags: 0x00000008} // DETACHED_PROCESS
		if err := cmd.Start(); err != nil {
			return err
		}
		_ = cmd.Process.Release()
	}
	cmd := exec.Command("cmd", "/c", "start", "", promptDeeplink(prompt))
	if out, err := cmd.CombinedOutput(); err != nil {
		return fmt.Errorf("%w: %s", err, string(out))
	}
	return nil
}
