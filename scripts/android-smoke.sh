#!/usr/bin/env bash
set -euo pipefail
adb wait-for-device
adb install -r app/build/outputs/apk/debug/app-debug.apk
adb shell am force-stop com.crapette.game
adb shell am start -W -n com.crapette.game/.MainActivity
for attempt in $(seq 1 30); do
  pid="$(adb shell pidof com.crapette.game | tr -d '\r' || true)"
  if [ -n "$pid" ] && adb forward tcp:9222 "localabstract:webview_devtools_remote_${pid}"; then
    if timeout 20s node test/android.smoke.js; then
      adb forward --remove tcp:9222
      exit 0
    fi
  fi
  sleep 2
done
adb forward --remove tcp:9222 || true
adb logcat -d -s AndroidRuntime:E
exit 1
