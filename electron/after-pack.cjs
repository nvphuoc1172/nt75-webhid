/**
 * electron-builder afterPack hook for Linux:
 * Wraps the Electron binary with a tiny POSIX launcher so AppImage (and any Linux
 * install where Ubuntu 24.04+ AppArmor restricts unprivileged userns without a valid
 * root:4755 chrome-sandbox) starts cleanly instead of aborting with
 * FATAL:setuid_sandbox_host.cc(163).
 */
const fs = require("fs");
const path = require("path");

async function afterPack(context) {
  if (context.electronPlatformName !== "linux") return;

  const execName = context.packager.executableName || "nt75-webhid";
  const binPath = path.join(context.appOutDir, execName);
  const realBinPath = path.join(context.appOutDir, `${execName}.bin`);

  if (!fs.existsSync(binPath) || fs.existsSync(realBinPath)) {
    return;
  }

  fs.renameSync(binPath, realBinPath);

  const wrapper = `#!/bin/sh
DIR=$(dirname "$(readlink -f "$0")")
BIN="$DIR/${execName}.bin"

# Prevent Fcitx5/IBus XIM under Linux Wayland/XWayland from swallowing keydown events
# (NT75 Configurator only captures physical USB HID keycodes, ASCII, and raw hex)
unset GTK_IM_MODULE
unset QT_IM_MODULE
export XMODIFIERS="@im=none"

NEED_NO_SANDBOX=0
if [ -n "$APPIMAGE" ]; then
  NEED_NO_SANDBOX=1
else
  USERNS_RESTRICT=$(cat /proc/sys/kernel/apparmor_restrict_unprivileged_userns 2>/dev/null || echo 0)
  if [ "$USERNS_RESTRICT" = "1" ]; then
    SANDBOX="$DIR/chrome-sandbox"
    if [ ! -f /etc/apparmor.d/nt75-webhid ]; then
      if [ ! -u "$SANDBOX" ] || [ "$(stat -c '%u' "$SANDBOX" 2>/dev/null)" != "0" ]; then
        NEED_NO_SANDBOX=1
      fi
    fi
  fi
fi

if [ "$NEED_NO_SANDBOX" = "1" ]; then
  exec "$BIN" --no-sandbox "$@"
else
  exec "$BIN" "$@"
fi
`;

  fs.writeFileSync(binPath, wrapper, { mode: 0o755 });
  fs.chmodSync(binPath, 0o755);
  fs.chmodSync(realBinPath, 0o755);
}

afterPack.default = afterPack;
module.exports = afterPack;
