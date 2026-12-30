import 'package:flutter/widgets.dart';

/// Layout size classes.
///
/// Phone-first, but every screen must remain usable and well-proportioned
/// on tablets and foldables rather than stretching phone layouts.
enum ScreenSize {
  /// < 600dp - phones. Bottom navigation.
  compact,

  /// 600-904dp - small tablets, large foldables, phone landscape.
  /// Navigation rail (collapsed).
  medium,

  /// >= 905dp - tablets and desktop. Navigation rail (extended).
  expanded;

  bool get isCompact => this == ScreenSize.compact;
  bool get isMedium => this == ScreenSize.medium;
  bool get isExpanded => this == ScreenSize.expanded;

  /// True when navigation should be a side rail rather than a bottom bar.
  bool get usesRail => this != ScreenSize.compact;
}

/// Responsive breakpoints and the values that vary across them.
abstract final class AppBreakpoints {
  static const double medium = 600;
  static const double expanded = 905;

  static ScreenSize of(BuildContext context) =>
      fromWidth(MediaQuery.sizeOf(context).width);

  static ScreenSize fromWidth(double width) {
    if (width >= expanded) return ScreenSize.expanded;
    if (width >= medium) return ScreenSize.medium;
    return ScreenSize.compact;
  }

  /// Screen gutter. Tablets get more breathing room.
  static double gutter(ScreenSize size) => switch (size) {
    ScreenSize.compact => 16,
    ScreenSize.medium => 24,
    ScreenSize.expanded => 32,
  };

  /// Maximum width of a single readable content column.
  ///
  /// Text and forms are capped and centred so lines never run the full
  /// width of a tablet.
  static double contentMaxWidth(ScreenSize size) => switch (size) {
    ScreenSize.compact => double.infinity,
    ScreenSize.medium => 640,
    ScreenSize.expanded => 760,
  };

  /// Maximum width for list-based screens, which tolerate more width
  /// than prose does.
  static double listMaxWidth(ScreenSize size) => switch (size) {
    ScreenSize.compact => double.infinity,
    ScreenSize.medium => 760,
    ScreenSize.expanded => 1040,
  };

  /// Columns for the body-type grid (S-05).
  static int bodyTypeColumns(ScreenSize size) => switch (size) {
    ScreenSize.compact => 2,
    ScreenSize.medium => 3,
    ScreenSize.expanded => 4,
  };

  /// Columns for car result grids. Compact stays a single-column list.
  static int carGridColumns(ScreenSize size) => switch (size) {
    ScreenSize.compact => 1,
    ScreenSize.medium => 2,
    ScreenSize.expanded => 3,
  };

  /// Quick-action tiles on Home (S-01).
  static int quickActionColumns(ScreenSize size) => switch (size) {
    ScreenSize.compact => 4,
    ScreenSize.medium => 4,
    ScreenSize.expanded => 6,
  };

  /// Compare slots visible without horizontal scrolling (S-04).
  ///
  /// The data model allows 4; compact can only show 2 legibly.
  static int compareSlotsVisible(ScreenSize size) => switch (size) {
    ScreenSize.compact => 2,
    ScreenSize.medium => 3,
    ScreenSize.expanded => 4,
  };

  /// Hero image height.
  /// The band itself, not counting the status bar inset the hero adds
  /// on top. It has to hold a two-line headline, a row of ticks and a
  /// button, which is why it is deeper than a plain banner.
  /// Hero card height.
  ///
  /// The hero is a PageView, so it has to be given a height; its text then
  /// wraps differently at each width, and at 390 the three-line headline,
  /// the body and the button came to 15 more than 212 allowed. These are
  /// sized to the worst wrap the maxLines caps permit, which is why they
  /// are larger than the mockup's own 37% of the screen width.
  static double heroHeight(ScreenSize size) => switch (size) {
    ScreenSize.compact => 236,
    ScreenSize.medium => 262,
    ScreenSize.expanded => 288,
  };

  /// Car-details gallery height.
  static double galleryHeight(ScreenSize size) => switch (size) {
    ScreenSize.compact => 280,
    ScreenSize.medium => 360,
    ScreenSize.expanded => 420,
  };

  /// Car-details uses a two-pane layout on tablets: gallery left,
  /// content right.
  static bool detailsTwoPane(ScreenSize size) => size.isExpanded;
}
