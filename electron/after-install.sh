#!/bin/sh
set -e

APP_DIR="/opt/NT75 Keymap Configurator"
SANDBOX="$APP_DIR/chrome-sandbox"
UDEV_SRC="$APP_DIR/resources/70-nt75.rules"
UDEV_DST="/etc/udev/rules.d/70-nt75.rules"
APPARMOR_PROFILE="/etc/apparmor.d/nt75-webhid"

# 1. Configure SUID chrome-sandbox permissions so Chromium sandbox works on Linux
if [ -f "$SANDBOX" ]; then
  chown root:root "$SANDBOX" 2>/dev/null || true
  chmod 4755 "$SANDBOX" 2>/dev/null || true
fi

# 2. Install Ubuntu 24.04+ AppArmor userns profile if AppArmor 4.0 ABI is present
if [ -d /etc/apparmor.d/abi ] && [ -f /etc/apparmor.d/abi/4.0 ] && command -v apparmor_parser >/dev/null 2>&1; then
  cat > "$APPARMOR_PROFILE" <<'EOF'
abi <abi/4.0>,
include <tunables/global>

profile nt75-webhid "/opt/NT75 Keymap Configurator/nt75-webhid*" flags=(unconfined) {
  userns,

  include if exists <local/nt75-webhid>
}
EOF
  if ! apparmor_parser -r -W "$APPARMOR_PROFILE" >/dev/null 2>&1; then
    rm -f "$APPARMOR_PROFILE" || true
  fi
fi

# 3. Install NT75 USB HID udev rule automatically for instant WebHID access
if [ -f "$UDEV_SRC" ] && [ -d /etc/udev/rules.d ]; then
  cp -f "$UDEV_SRC" "$UDEV_DST" 2>/dev/null || true
  chmod 644 "$UDEV_DST" 2>/dev/null || true
  if command -v udevadm >/dev/null 2>&1; then
    udevadm control --reload-rules >/dev/null 2>&1 || true
    udevadm trigger --subsystem-match=hidraw >/dev/null 2>&1 || true
  fi
fi

# 4. Refresh desktop launcher cache
if command -v update-desktop-database >/dev/null 2>&1; then
  update-desktop-database -q /usr/share/applications 2>/dev/null || true
fi

exit 0
