# PrimeDrive4U — Flutter App

Car discovery and comparison for Android, iOS and tablets.
Specs live in [`docs/mobile-app/`](../../docs/mobile-app/).

## Status

Scaffold only. Theme tokens, adaptive navigation shell and routing are in
place; all 20 screens are routed stubs that name the spec section they
implement.

- `flutter analyze --fatal-infos` — **clean, 0 issues**
- `dart format` — **clean**
- `flutter test` — **cannot run on this machine** (Smart App Control, see below);
  it runs in CI instead

## Toolchain

Flutter **3.50.4 stable** is installed at `E:\flutter`, added to the user
PATH, with `PUB_CACHE` set to `E:\pub-cache` (C: was low on space).
Native `android/` and `ios/` folders are generated and dependencies resolve.

`flutter doctor`:

| Check | State |
|---|---|
| Flutter 3.50.4 stable | OK |
| Windows 11 26H2 | OK |
| Chrome (web) | OK |
| Android toolchain | **Missing** — Android Studio installed, but no SDK |
| Visual Studio (Windows desktop) | Missing — only needed for Windows builds |

For Android builds: Android Studio → SDK Manager → install the SDK, then
`flutter config --android-sdk <path>`.

## Blocker: Smart App Control blocks `flutter test`

Smart App Control is **ON (enforcement)** on this machine. It blocks
unsigned executables, and four Flutter engine binaries are unsigned:

| Binary | Blocks |
|---|---|
| `flutter_tester.exe` | `flutter test` |
| `gen_snapshot.exe` | release / AOT builds |
| `impellerc.exe` | shader compilation during builds |
| `font-subset.exe` | font tree-shaking during builds |

Smart App Control has **no per-path exclusions** — it is on, evaluation, or
off. Turning it off is **irreversible**: it can only be re-enabled by
reinstalling Windows.

Ways forward, least destructive first:

1. **Run tests in CI.** Doc 02 §11 already specifies GitHub Actions gates;
   hosted runners have no Smart App Control.
2. **Install WSL2** (`wsl --install`) and run `flutter test` against the
   Linux SDK. Not currently installed.
3. **Turn Smart App Control off** — Windows Security → App & browser
   control → Smart App Control → Off. System-wide and permanent.

## Running

```powershell
cd D:\car\apps\mobile; flutter run --dart-define-from-file=config/dev.json
```

## Checks

```powershell
cd D:\car\apps\mobile; flutter analyze
```

```powershell
cd D:\car\apps\mobile; flutter test
```

## Layout

```
lib/
├── app/
│   ├── app.dart              # MaterialApp.router, text-scale clamp
│   ├── router/               # routes.dart, app_router.dart, nav_destination.dart
│   ├── shell/app_shell.dart  # adaptive bottom bar / navigation rail
│   └── theme/                # all design tokens — doc 04
├── core/
│   ├── env/app_env.dart      # --dart-define config
│   └── widgets/              # ScreenScaffold, ResponsiveBody, Gap, StubBody
└── features/<feature>/presentation/
```

Rule: `features/*` may import `core/*`, never another feature's internals.
No raw numbers or colours in widget files — everything comes from
`app/theme/`.

## Material and Cupertino imports

`package:flutter/material.dart` and `package:flutter/cupertino.dart` were
**deprecated after Flutter 3.47**. This project uses their successors:

- `package:material_ui/material_ui.dart`
- `package:cupertino_ui/cupertino_ui.dart`

Do not reintroduce the old imports — the analyzer flags them.

## Responsive behaviour

| Class | Width | Navigation | Body grid | Gutter |
|---|---|---|---|---|
| compact | < 600 dp | Bottom bar | 1 col | 16 dp |
| medium | 600–904 dp | Rail (collapsed) | 2–3 col | 24 dp |
| expanded | ≥ 905 dp | Rail (extended) | 3–4 col | 32 dp |

Content width is capped (640/760 dp prose, 760/1040 dp lists) so text never
runs edge to edge on a tablet. All of this lives in
`lib/app/theme/app_breakpoints.dart` — change it there, not in screens.

## Known dependency debt

These resolve to older majors because the constraints were written against
Flutter 3.24. Worth upgrading deliberately, with the tests running first:

| Package | Resolved | Available |
|---|---|---|
| go_router | 14.8.1 | 18.2.1 |
| flutter_riverpod | 2.6.1 | 3.5.0 |
| very_good_analysis | 6.0.0 | 11.1.0 |
| flutter_secure_storage | 9.2.4 | 11.2.0 |
| cached_network_image | 3.4.1 | 4.1.2 |

## Next steps

1. Decide how tests will run (CI, WSL2, or Smart App Control off).
2. Upgrade the dependency majors above once tests can verify the result.
3. Add Inter to `assets/fonts/`, uncomment the pubspec block, set
   `AppTypography.fontFamily = 'Inter'`.
4. Sample the exact green and red from the final logo; update `AppColors`
   only.
5. Build the design-system components in doc 04 §6 with golden tests.

## CI

[`.github/workflows/mobile.yml`](../../.github/workflows/mobile.yml) runs on
pull requests and on pushes to `main` and `codex/**`, filtered to
`apps/mobile/**`.

| Job | Runner | Does |
|---|---|---|
| `verify` | ubuntu | Version pin check, `pub get`, `dart format --set-exit-if-changed`, `flutter analyze --fatal-infos --fatal-warnings`, `flutter test --coverage` |
| `build-android` | ubuntu | Debug APK, reports size to the job summary, uploads the artifact |
| `build-ios` | macOS | `flutter build ios --no-codesign`. Runs on `main` or via manual dispatch only — macOS minutes bill at a premium |

This is how the tests actually get run, given Smart App Control locally.
Both gates were verified green on this machine before the workflow landed:
formatting applied to 13 files, analyzer at zero issues.

The workflow pins the SDK to `FLUTTER_VERSION` and fails if the runner
resolves anything else — keep it in step with `.fvmrc` and doc 02 §1.

Actions are pinned to commit SHAs, matching the repo's existing workflows.
