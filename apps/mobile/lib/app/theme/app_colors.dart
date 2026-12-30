import 'package:material_ui/material_ui.dart';

/// Colour tokens, taken from the live site at primedrive4u.com.
///
/// The hexes below are the site's own CSS custom properties, read from
/// `:root` on 2026-12-30, plus the two logo colours sampled from
/// `/branding/primedrive-icon.svg`:
///
///   --color-primary-bg      #f3f8ef   ->  [bg]
///   --color-primary-surface #eaf5e3   ->  [surfaceAlt]
///   --color-primary-border  #dcebd5   ->  [border]
///   --color-primary-accent  #1f6b3a   ->  [primary]
///   --color-primary-dark    #0b2e1a   ->  [brandDark]
///   --color-primary-text    #151b17   ->  [textPrimary]
///   --color-primary-muted   #68716a   ->  [textTertiary]
///   logo slashes            #9bfd08   ->  [lime]
///   logo slash, third bar   #fd0503   ->  [accent]
///
/// This replaces the dark palette built from the mockup. The app is light,
/// as the site is, with dark green bands for the hero and section headers -
/// which is where [brandDark], [textOnDark] and [lime] are for.
///
/// Every ratio quoted was computed, not estimated. "on bg" is against [bg],
/// "on card" against [surface], "on dark" against [brandDark].
abstract final class AppColors {
  // --- Surfaces ---------------------------------------------------------
  /// The page. A green-tinted off-white, not pure white.
  static const Color bg = Color(0xFFF3F8EF);

  /// Cards and sheets lifted off [bg]. White, as the site's cards are.
  static const Color bgElevated = Color(0xFFFFFFFF);
  static const Color surface = Color(0xFFFFFFFF);

  /// Quiet fills: image wells, chips, the shimmer base.
  static const Color surfaceAlt = Color(0xFFEAF5E3);
  static const Color border = Color(0xFFDCEBD5);
  static const Color borderStrong = Color(0xFFC2DCB6);

  // --- Brand ------------------------------------------------------------
  /// Every actionable affordance. 6.05:1 on [bg], 6.52:1 on [surface] - AA
  /// at any size, AAA at 18.66dp bold and above.
  static const Color primary = Color(0xFF1F6B3A);
  static const Color primaryPressed = Color(0xFF17522C);
  static const Color primaryMuted = Color(0x1F1F6B3A);

  /// Text and icons on [primary]. White measures 6.52:1 there.
  static const Color onPrimary = Color(0xFFFFFFFF);

  /// The dark green band behind the hero and section headers, straight from
  /// the site. White on it measures 14.79:1.
  static const Color brandDark = Color(0xFF0B2E1A);

  /// Primary text on [brandDark].
  static const Color textOnDark = Color(0xFFFFFFFF);

  /// Supporting text on [brandDark]. 11.44:1.
  static const Color textOnDarkMuted = Color(0xFFD7E6DC);

  /// The logo's lime slashes. 11.58:1 on [brandDark], so it carries text
  /// there - but only 1.18:1 on [bg], so it is invisible on the page and
  /// must never be used on a light surface.
  static const Color lime = Color(0xFF9BFD08);

  /// The logo's third slash, and speed decoration.
  ///
  /// 4.04:1 on [surface] - FAILS WCAG AA for normal text. Decoration only,
  /// or text at 18.66dp bold and above. For error copy use [error].
  static const Color accent = Color(0xFFFD0503);
  static const Color accentMuted = Color(0x1FFD0503);

  // --- Text -------------------------------------------------------------
  static const Color textPrimary = Color(0xFF151B17); // 16.22:1 on bg
  static const Color textSecondary = Color(0xFF5A635C); // 5.77:1 on bg
  static const Color textTertiary = Color(0xFF68716A); // 4.69:1 on bg

  // --- Status -----------------------------------------------------------
  static const Color success = primary;

  /// 5.93:1 on [bg]. Amber is unreadable on a light page, so this is the
  /// darkened form.
  static const Color warning = Color(0xFF8A5200);

  /// Brand red darkened to carry text on a light page. 5.87:1 on [bg]; the
  /// pure brand [accent] is 4.04:1 and stays decoration-only.
  static const Color accentText = Color(0xFFC01008);

  /// Informational blue, used for EV and charging messaging. 6.38:1 on [bg].
  static const Color info = Color(0xFF1456B8);

  /// Error copy. 5.87:1 on [bg].
  static const Color error = Color(0xFFC01008);

  // --- Overlays ---------------------------------------------------------
  static const Color scrim = Color(0xB3000000);
  static const Color imageScrim = Color(0x66000000);
  static const Color shimmerBase = surfaceAlt;

  /// The band that sweeps across [shimmerBase]. The site's own
  /// --color-primary-sand: lighter than the base, and opaque, because a
  /// translucent highlight in a ShaderMask dims the placeholder instead of
  /// lighting it.
  static const Color shimmerHighlight = Color(0xFFF7FBF4);

  /// Legibility gradient for white text over car photography, as the site's
  /// hero does it: dark green at the foot, clear at the top.
  static const LinearGradient heroOverlay = LinearGradient(
    begin: Alignment.bottomCenter,
    end: Alignment.topCenter,
    colors: [Color(0xF20B2E1A), Color(0x000B2E1A)],
    stops: [0, 0.75],
  );

  /// EV & Hybrid hero backdrop only.
  static const RadialGradient evGlow = RadialGradient(
    colors: [Color(0x269BFD08), Color(0x009BFD08)],
  );
}
