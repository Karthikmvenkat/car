/// Spacing scale from doc 04 section 5.1. 4dp base rhythm.
///
/// Never write a raw number in a widget file - every gap comes from here.
abstract final class AppSpacing {
  static const double s0 = 0;
  static const double s1 = 4;
  static const double s2 = 8;
  static const double s3 = 12;
  static const double s4 = 16;
  static const double s5 = 20;
  static const double s6 = 24;
  static const double s7 = 32;
  static const double s8 = 40;
  static const double s9 = 48;
  static const double s10 = 64;

  // --- Semantic aliases (doc 04 section 2) ------------------------------
  /// Left/right gutter on every screen.
  static const double screenPaddingH = s4;

  /// Home's own gutter. The mockup sets its cards about 1.8% of the width
  /// in from each edge, which is tighter than the 16 the rest of the app
  /// uses, and that tightness is a large part of how the screen reads.
  static const double homeGutter = s3;

  /// Between major sections.
  static const double sectionGap = s7;

  /// Between related blocks inside a section.
  static const double blockGap = s6;

  /// Between list rows and cards.
  static const double itemGap = s3;

  /// Icon to label, chip to chip.
  static const double inlineGap = s2;

  /// Content is centred beyond this width.
  static const double maxContentWidth = 480;
}

/// Icon and target sizes from doc 04 section 5.3.
abstract final class AppSizes {
  static const double iconXs = 16;
  static const double iconSm = 20;
  static const double iconMd = 24;
  static const double iconLg = 32;

  /// Minimum interactive target. No exceptions.
  static const double touchMin = 48;

  static const double hairline = 1;
  static const double focusRing = 1.5;

  // --- Component heights ------------------------------------------------
  static const double appBarHeight = 56;
  static const double bottomNavHeight = 64;
  static const double buttonHero = 48;
  static const double buttonForm = 52;
  static const double buttonSecondary = 48;
  static const double buttonGhost = 44;
  static const double searchField = 48;
  static const double formField = 52;
  static const double formFieldMultiline = 104;
  static const double filterChip = 32;
  static const double carListRow = 88;
  static const double specRow = 44;
  static const double specHeaderRow = 40;
  static const double accordionHeader = 52;
  static const double menuRow = 56;
  static const double badge = 24;
}
