import 'dart:math' as math;

import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';
import 'package:primedrive4u/app/theme/theme.dart';

/// Relative luminance per WCAG 2.1.
double _luminance(Color c) {
  // Color.r/.g/.b are normalised 0-1 doubles.
  double channel(double s) =>
      s <= 0.03928 ? s / 12.92 : math.pow((s + 0.055) / 1.055, 2.4).toDouble();

  return 0.2126 * channel(c.r) + 0.7152 * channel(c.g) + 0.0722 * channel(c.b);
}

/// WCAG contrast ratio between two opaque colours.
double contrastRatio(Color a, Color b) {
  final la = _luminance(a);
  final lb = _luminance(b);
  final lighter = math.max(la, lb);
  final darker = math.min(la, lb);
  return (lighter + 0.05) / (darker + 0.05);
}

void main() {
  group('contrast audit (doc 04 section 3.4)', () {
    test('primary lime passes AAA on the canvas', () {
      expect(
        contrastRatio(AppColors.primary, AppColors.bg),
        greaterThanOrEqualTo(7.0),
      );
    });

    test('onPrimary passes AAA on primary', () {
      expect(
        contrastRatio(AppColors.onPrimary, AppColors.primary),
        greaterThanOrEqualTo(7.0),
      );
    });

    test('text on the dark green band passes AA', () {
      expect(
        contrastRatio(AppColors.textOnDark, AppColors.brandDark),
        greaterThanOrEqualTo(4.5),
      );
      expect(
        contrastRatio(AppColors.textOnDarkMuted, AppColors.brandDark),
        greaterThanOrEqualTo(4.5),
      );
    });

    test('lime reads on the canvas and on the deep green band', () {
      expect(
        contrastRatio(AppColors.lime, AppColors.bg),
        greaterThanOrEqualTo(4.5),
      );
      expect(
        contrastRatio(AppColors.lime, AppColors.brandDark),
        greaterThanOrEqualTo(4.5),
      );
    });

    test('body text colours pass AA on the canvas', () {
      expect(
        contrastRatio(AppColors.textPrimary, AppColors.bg),
        greaterThanOrEqualTo(4.5),
      );
      expect(
        contrastRatio(AppColors.textSecondary, AppColors.bg),
        greaterThanOrEqualTo(4.5),
      );
      expect(
        contrastRatio(AppColors.textTertiary, AppColors.bg),
        greaterThanOrEqualTo(4.5),
      );
    });

    test('error passes AA; accent is decorative only and does not', () {
      expect(
        contrastRatio(AppColors.error, AppColors.bg),
        greaterThanOrEqualTo(4.5),
      );
      // Guards the rule in doc 04: accent must never be used for body
      // text. It measures 4.64:1 on the canvas but only 3.92:1 on a card,
      // which is where it would actually appear.
      expect(contrastRatio(AppColors.accent, AppColors.surface), lessThan(4.5));
    });
  });

  group('theme wiring', () {
    test('theme uses the token palette', () {
      final theme = AppTheme.dark;
      expect(theme.colorScheme.primary, AppColors.primary);
      expect(theme.colorScheme.onPrimary, AppColors.onPrimary);
      expect(theme.scaffoldBackgroundColor, AppColors.bg);
      expect(theme.brightness, Brightness.dark);
    });

    test('typography keeps tabular figures on price and spec styles', () {
      for (final style in [
        AppTypography.priceL,
        AppTypography.priceM,
        AppTypography.specValue,
      ]) {
        expect(
          style.fontFeatures,
          contains(const FontFeature.tabularFigures()),
        );
      }
    });
  });
}
