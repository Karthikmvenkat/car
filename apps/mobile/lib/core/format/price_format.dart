/// Money and count formatting, per doc 04 section 11.
///
/// Prices travel from the API as integer paise (doc 05 section 2.3) and are
/// only ever turned into Lakh here. Never format money at a call site.
abstract final class PriceFormat {
  /// 1 Lakh = 100,000 rupees = 10,000,000 paise.
  static const int paisePerLakh = 10000000;

  static const String rupee = '\u20B9';

  /// En dash with spaces, per the content rules.
  static const String rangeSeparator = ' \u2013 ';

  /// `1100000000` -> `11.00`. Always two decimals.
  static String _lakhValue(int paise) =>
      (paise / paisePerLakh).toStringAsFixed(2);

  /// `11.00 Lakh` with the rupee sign: `₹11.00 Lakh`.
  static String lakh(int paise) => '$rupee${_lakhValue(paise)} Lakh';

  /// `₹11.00 – 20.15 Lakh`.
  ///
  /// The unit is written once, at the end, as in the mockup. When both ends
  /// are equal the range collapses to a single value.
  static String range(int minPaise, int maxPaise) {
    if (minPaise == maxPaise) return lakh(minPaise);
    return '$rupee${_lakhValue(minPaise)}'
        '$rangeSeparator'
        '${_lakhValue(maxPaise)} Lakh';
  }

  /// `₹8.15 Lakh+` — the "from" form used on compact cards.
  static String from(int paise) => '${lakh(paise)}+';

  /// Counts abbreviate above 1,000 in list rows: `12684` -> `12.6K`.
  ///
  /// Below 1,000 the exact number is kept. Indian grouping is applied by
  /// [grouped] where the full value is wanted.
  static String compactCount(int value) {
    if (value < 1000) return '$value';
    if (value < 100000) {
      final k = (value / 1000).toStringAsFixed(1);
      return '${k.endsWith('.0') ? k.substring(0, k.length - 2) : k}K';
    }
    final l = (value / 100000).toStringAsFixed(1);
    return '${l.endsWith('.0') ? l.substring(0, l.length - 2) : l}L';
  }

  /// Indian digit grouping: `1234567` -> `12,34,567`.
  ///
  /// The last three digits group together, then pairs.
  static String grouped(int value) {
    final negative = value < 0;
    final digits = value.abs().toString();
    if (digits.length <= 3) return negative ? '-$digits' : digits;

    final last3 = digits.substring(digits.length - 3);
    var rest = digits.substring(0, digits.length - 3);
    final parts = <String>[];
    while (rest.length > 2) {
      parts.insert(0, rest.substring(rest.length - 2));
      rest = rest.substring(0, rest.length - 2);
    }
    if (rest.isNotEmpty) parts.insert(0, rest);

    final out = '${parts.join(',')},$last3';
    return negative ? '-$out' : out;
  }

  /// Em dash for an absent value — never "N/A", never blank.
  static const String absent = '\u2014';
}
