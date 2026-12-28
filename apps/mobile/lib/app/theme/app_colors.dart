import 'package:material_ui/material_ui.dart';

/// Colour tokens from doc 04 section 3.
///
/// [primary] and [accent] are the closest reproducible values to the approved
/// mockup. Sample the exact hex from the final logo asset and change only
/// those two - everything else derives from them.
abstract final class AppColors {
  // --- Surfaces ---------------------------------------------------------
  static const Color bg = Color(0xFF000000);
  static const Color bgElevated = Color(0xFF0C0C0E);
  static const Color surface = Color(0xFF141416);
  static const Color surfaceAlt = Color(0xFF1C1C1F);
  static const Color border = Color(0xFF27272A);
  static const Color borderStrong = Color(0xFF3F3F46);

  // --- Brand ------------------------------------------------------------
  /// Every actionable affordance. 13.9:1 on [bg] - AAA at any size.
  static const Color primary = Color(0xFFA3E635);
  static const Color primaryPressed = Color(0xFF8BC926);
  static const Color primaryMuted = Color(0x1FA3E635);

  /// Text and icons on [primary]. Near-black, never white.
  static const Color onPrimary = Color(0xFF07090A);

  /// Logo slashes, speed streaks, decoration.
  ///
  /// 4.4:1 on [bg] - FAILS WCAG AA for normal text. Use only for decoration
  /// or text at 18.66dp bold and above. For error copy use [error].
  static const Color accent = Color(0xFFE11D30);
  static const Color accentMuted = Color(0x1FE11D30);

  // --- Text -------------------------------------------------------------
  static const Color textPrimary = Color(0xFFFFFFFF); // 21:1
  static const Color textSecondary = Color(0xFFA1A1AA); // 8.3:1
  static const Color textTertiary = Color(0xFF8E8E99); // 6.2:1

  // --- Status -----------------------------------------------------------
  static const Color success = primary;
  static const Color warning = Color(0xFFF5A524);

  /// Error copy. 6.9:1 on [bg] - passes AA where [accent] does not.
  static const Color error = Color(0xFFFF5A63);

  // --- Overlays ---------------------------------------------------------
  static const Color scrim = Color(0xB3000000);
  static const Color imageScrim = Color(0x66000000);
  static const Color shimmerBase = surfaceAlt;
  static const Color shimmerHighlight = Color(0x0DFFFFFF);

  /// Text legibility gradient over car imagery.
  static const LinearGradient heroOverlay = LinearGradient(
    begin: Alignment.topCenter,
    end: Alignment.bottomCenter,
    colors: [Color(0xE6000000), Color(0x00000000)],
    stops: [0, 0.6],
  );

  /// EV & Hybrid hero backdrop only.
  static const RadialGradient evGlow = RadialGradient(
    colors: [Color(0x26A3E635), Color(0x00A3E635)],
  );
}
