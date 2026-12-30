import 'package:material_ui/material_ui.dart';

/// Colour tokens.
///
/// The app is dark, as the approved mockup draws it: a near-black canvas
/// with a green cast, cards a shade above it, and the logo's lime carrying
/// every action and every price.
///
/// The live site at primedrive4u.com is light, and an earlier build of this
/// app followed it. The mockup overrides that; the two palettes share the
/// brand hues and differ only in which end of the scale they sit on, which
/// is why nothing but this file changed to turn the app round.
///
/// Every ratio quoted was computed, not estimated. "on bg" is against [bg],
/// "on card" against [surface].
abstract final class AppColors {
  // --- Surfaces ---------------------------------------------------------
  /// The canvas. Near-black, with enough green in it to sit under the
  /// brand rather than beside it.
  static const Color bg = Color(0xFF0A1411);

  /// Sheets and bars that lift off [bg].
  static const Color bgElevated = Color(0xFF10201A);

  /// Cards. 1.18:1 against [bg] - the separation comes from [border], not
  /// from the fill, which is how the mockup draws it.
  static const Color surface = Color(0xFF132620);

  /// Quiet fills: chips, wells, the shimmer base.
  static const Color surfaceAlt = Color(0xFF1A332A);
  static const Color border = Color(0xFF22402F);
  static const Color borderStrong = Color(0xFF2E5340);

  /// The light panel a car photograph sits on.
  ///
  /// The catalog photographs are studio shots on white. Dropping one
  /// straight onto a dark card leaves a glaring white rectangle, so they
  /// are given a deliberate light well instead - the site's own off-white.
  static const Color photoWell = Color(0xFFF3F8EF);

  // --- Brand ------------------------------------------------------------
  /// The logo's lime. Every action, every price. 14.67:1 on [bg].
  static const Color primary = Color(0xFF9BFD08);
  static const Color primaryPressed = Color(0xFF86DD07);
  static const Color primaryMuted = Color(0x1F9BFD08);

  /// Text and icons on [primary]. Near-black, never white: dark on lime
  /// measures 14.67:1, white on lime would be 1.3:1.
  static const Color onPrimary = Color(0xFF0A1411);

  /// The deep green band behind banners and the drawer header.
  static const Color brandDark = Color(0xFF0B2E1A);

  /// Primary text on [brandDark] or on a photograph.
  static const Color textOnDark = Color(0xFFFFFFFF);

  /// Supporting text on [brandDark]. 11.44:1 there.
  static const Color textOnDarkMuted = Color(0xFFD7E6DC);

  /// Kept as a name of its own because the slash motif and the hero
  /// highlight mean the brand lime specifically, not "whatever primary is".
  static const Color lime = primary;

  /// The logo's third slash, and speed decoration.
  ///
  /// 3.92:1 on [surface] - FAILS WCAG AA for normal text. Decoration only,
  /// or text at 18.66dp bold and above. For error copy use [error].
  static const Color accent = Color(0xFFFD0503);
  static const Color accentMuted = Color(0x1FFD0503);

  // --- Text -------------------------------------------------------------
  static const Color textPrimary = Color(0xFFFFFFFF); // 18.73:1 on bg
  static const Color textSecondary = Color(0xFFB2C2B8); // 10.08:1
  static const Color textTertiary = Color(0xFF8D9A92); // 6.40:1

  // --- Status -----------------------------------------------------------
  static const Color success = primary;
  static const Color warning = Color(0xFFF5A524); // 9.18:1 on bg

  /// Brand red lightened to carry text on the canvas. 6.78:1; the pure
  /// brand [accent] is 4.64:1 on bg and stays decoration-only.
  static const Color accentText = Color(0xFFFF6B73);

  /// Informational blue, used for EV and charging messaging. 8.61:1 on bg.
  static const Color info = Color(0xFF6FB4FF);

  /// Error copy. 6.78:1 on bg.
  static const Color error = Color(0xFFFF6B73);

  // --- Overlays ---------------------------------------------------------
  static const Color scrim = Color(0xB3000000);
  static const Color imageScrim = Color(0x66000000);
  static const Color shimmerBase = surfaceAlt;

  /// The band that sweeps across [shimmerBase]. Lighter than the base, and
  /// opaque, because a translucent highlight in a ShaderMask dims the
  /// placeholder instead of lighting it.
  static const Color shimmerHighlight = Color(0xFF27483A);

  /// Legibility gradient for white text over car photography.
  static const LinearGradient heroOverlay = LinearGradient(
    begin: Alignment.bottomCenter,
    end: Alignment.topCenter,
    colors: [Color(0xF20A1411), Color(0x000A1411)],
    stops: [0, 0.75],
  );

  /// EV & Hybrid hero backdrop only.
  static const RadialGradient evGlow = RadialGradient(
    colors: [Color(0x269BFD08), Color(0x009BFD08)],
  );
}
