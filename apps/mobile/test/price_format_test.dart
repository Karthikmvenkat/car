import 'package:flutter_test/flutter_test.dart';
import 'package:primedrive4u/core/format/price_format.dart';

void main() {
  group('lakh', () {
    test('always shows two decimals', () {
      expect(PriceFormat.lakh(1100000000), '\u20B911.00 Lakh');
      expect(PriceFormat.lakh(815000000), '\u20B98.15 Lakh');
      // 8.1 Lakh must not render as "8.1 Lakh" (doc 04 section 11).
      expect(PriceFormat.lakh(810000000), '\u20B98.10 Lakh');
    });
  });

  group('range', () {
    test('matches the mockup, unit written once', () {
      expect(
        PriceFormat.range(1100000000, 2015000000),
        '\u20B911.00 \u2013 20.15 Lakh',
      );
    });

    test('uses an en dash with spaces, not a hyphen', () {
      expect(PriceFormat.range(1100000000, 2015000000), contains(' \u2013 '));
      expect(PriceFormat.range(1100000000, 2015000000), isNot(contains(' - ')));
    });

    test('collapses when both ends are equal', () {
      expect(PriceFormat.range(1100000000, 1100000000), '\u20B911.00 Lakh');
    });
  });

  group('from', () {
    test('appends a plus for the card form', () {
      expect(PriceFormat.from(1100000000), '\u20B911.00 Lakh+');
    });
  });

  group('compactCount', () {
    test('keeps exact values below one thousand', () {
      expect(PriceFormat.compactCount(0), '0');
      expect(PriceFormat.compactCount(999), '999');
    });

    test('abbreviates thousands as in the mockup', () {
      expect(PriceFormat.compactCount(12684), '12.7K');
      expect(PriceFormat.compactCount(9800), '9.8K');
    });

    test('drops a trailing .0', () {
      expect(PriceFormat.compactCount(12000), '12K');
    });

    test('switches to lakh above one hundred thousand', () {
      expect(PriceFormat.compactCount(250000), '2.5L');
    });
  });

  group('grouped', () {
    test('applies Indian digit grouping', () {
      expect(PriceFormat.grouped(1234567), '12,34,567');
      expect(PriceFormat.grouped(100000), '1,00,000');
      expect(PriceFormat.grouped(12684), '12,684');
      expect(PriceFormat.grouped(999), '999');
    });

    test('handles negatives', () {
      expect(PriceFormat.grouped(-1234567), '-12,34,567');
    });
  });
}
