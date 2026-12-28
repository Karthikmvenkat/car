import 'package:flutter/animation.dart';

/// Motion tokens from doc 04 section 8.
abstract final class AppMotion {
  static const Duration fast = Duration(milliseconds: 120);
  static const Duration base = Duration(milliseconds: 220);
  static const Duration slow = Duration(milliseconds: 320);
  static const Duration shimmer = Duration(milliseconds: 1200);

  static const Curve fastCurve = Curves.easeOut;
  static const Curve baseCurve = Curves.easeOutCubic;
  static const Curve slowCurve = Curves.easeInOutCubic;

  /// Horizontal travel on a page transition.
  static const double pageSlideOffset = 24;
}
