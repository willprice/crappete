# Crapette

An offline, single-player Android card game inspired by Russian Bank, with a computer opponent.

See the canonical [Game specifications](specs/README.md), [Architecture](ARCH.md) and [Development log](CHANGELOG.md). The draft rules await review before engine changes.

## Design preview

Open the standalone [desktop and tablet table mockup](mockups/table.html) for an interactive layout study.

## Build

Requirements are JDK 21, Android SDK platform 36.1 and Node.js 22+. The repository includes the Gradle wrapper.

```sh
node scripts/build.js
./gradlew :app:assembleDebug
```

The debug APK is written to `app/build/outputs/apk/debug/app-debug.apk`. Set `ANDROID_HOME` to your SDK location or configure `local.properties` locally. Rebuild the bundle after changing JavaScript sources.

## Tests

```sh
node --test test/*.test.js
CHROME_BIN=google-chrome node test/smoke.browser.js
```

The browser smoke test exercises the packaged table, moves, computer play, persistence and new-game flow. With a running Android emulator and the debug APK built, run `bash scripts/android-smoke.sh` to exercise the installed WebView. This installs the debug APK and replaces the app's current game.

GitHub Actions runs the tests, builds the APK and runs the Android smoke test on an emulator.
