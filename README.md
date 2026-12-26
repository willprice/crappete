# Crapette

An offline, single-player Android card game inspired by Russian Bank, with a computer opponent.

See [Architecture](ARCH.md) for the hexagonal design and rules variant.

## Build

Requirements are JDK 17+, Android SDK platform 36, Gradle 9.4.1 and Node.js 18+.

```sh
node scripts/build.js
gradle :app:assembleDebug
```

The debug APK is written to `app/build/outputs/apk/debug/app-debug.apk`. Set `ANDROID_HOME` to your SDK location or configure `local.properties` locally.

## Tests

```sh
node --test test/*.test.js
```

See [CHANGELOG.md](CHANGELOG.md) for development and environment changes.
