import 'package:material_ui/material_ui.dart';
import 'package:primedrive4u/app/theme/theme.dart';
import 'package:primedrive4u/core/format/price_format.dart';

/// Star rating with an optional count, per doc 04 section 6.9.
///
/// The row is collapsed into one semantics node so a screen reader announces
/// "rated 4.5 out of 5 from 12.7 thousand ratings", not five separate stars.
class RatingStars extends StatelessWidget {
  const RatingStars({
    required this.rating,
    this.count,
    this.size = 14,
    this.showValue = true,
    super.key,
  });

  final double rating;
  final int? count;
  final double size;
  final bool showValue;

  @override
  Widget build(BuildContext context) {
    // Nothing to show rather than a hollow "0.0 (0)". The catalogue
    // carries no owner ratings yet, and a zero reads as a bad car.
    if (rating <= 0 && (count == null || count == 0)) {
      return const SizedBox.shrink();
    }

    final label = StringBuffer('rated $rating out of 5');
    if (count != null) label.write(', from $count ratings');

    return Semantics(
      label: label.toString(),
      excludeSemantics: true,
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          Icon(Icons.star_rounded, size: size + 2, color: AppColors.warning),
          const SizedBox(width: 3),
          if (showValue)
            Text(
              rating.toStringAsFixed(1),
              style: AppTypography.caption.copyWith(
                color: AppColors.textPrimary,
                fontWeight: FontWeight.w600,
              ),
            ),
          if (count != null) ...[
            const SizedBox(width: 3),
            // Flexible, so a narrow column drops the count to an ellipsis
            // instead of overflowing the row.
            Flexible(
              child: Text(
                '(${PriceFormat.compactCount(count!)})',
                style: AppTypography.caption.copyWith(
                  color: AppColors.textTertiary,
                ),
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
                softWrap: false,
              ),
            ),
          ],
        ],
      ),
    );
  }
}
