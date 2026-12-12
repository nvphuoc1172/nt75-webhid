#!/bin/sh
set -e

APPARMOR_PROFILE="/etc/apparmor.d/nt75-webhid"
UDEV_DST="/etc/udev/rules.d/70-nt75.rules"

if [ "$1" = "remove" ] || [ "$1" = "purge" ]; then
  if [ -f "$APPARMOR_PROFILE" ]; then
    if command -v apparmor_parser >/dev/null 2>&1; then
      apparmor_parser -R "$APPARMOR_PROFILE" >/dev/null 2>&1 || true
    fi
    rm -f "$APPARMOR_PROFILE" || true
  fi

  if [ -f "$UDEV_DST" ]; then
    rm -f "$UDEV_DST" || true
    if command -v udevadm >/dev/null 2>&1; then
      udevadm control --reload-rules >/dev/null 2>&1 || true
      udevadm trigger --subsystem-match=hidraw >/dev/null 2>&1 || true
    fi
  fi
fi

exit 0
