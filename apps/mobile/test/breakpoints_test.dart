import 'package:flutter_test/flutter_test.dart';
import 'package:primedrive4u/app/theme/theme.dart';

void main() {
  group('AppBreakpoints', () {
    test('classifies widths into size classes', () {
      expect(AppBreakpoints.fromWidth(360), ScreenSize.compact);
      expect(AppBreakpoints.fromWidth(430), ScreenSize.compact);
      expect(AppBreakpoints.fromWidth(599), ScreenSize.compact);
      expect(AppBreakpoints.fromWidth(600), ScreenSize.medium);
      expect(AppBreakpoints.fromWidth(834), ScreenSize.medium);
      expect(AppBreakpoints.fromWidth(905), ScreenSize.expanded);
      expect(AppBreakpoints.fromWidth(1280), ScreenSize.expanded);
    });

    test('only compact uses the bottom bar', () {
      expect(ScreenSize.compact.usesRail, isFalse);
      expect(ScreenSize.medium.usesRail, isTrue);
      expect(ScreenSize.expanded.usesRail, isTrue);
    });

    test('gutter and columns grow with width', () {
      expect(
        AppBreakpoints.gutter(ScreenSize.compact),
        lessThan(AppBreakpoints.gutter(ScreenSize.expanded)),
      );
      expect(AppBreakpoints.bodyTypeColumns(ScreenSize.compact), 2);
      expect(AppBreakpoints.bodyTypeColumns(ScreenSize.medium), 3);
      expect(AppBreakpoints.bodyTypeColumns(ScreenSize.expanded), 4);
    });

    test('compare slots never exceed the documented maximum of four', () {
      for (final size in ScreenSize.values) {
        expect(
          AppBreakpoints.compareSlotsVisible(size),
          inInclusiveRange(2, 4),
        );
      }
    });
  });
}
