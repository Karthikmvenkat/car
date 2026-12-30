import 'package:material_ui/material_ui.dart';
import 'package:primedrive4u/app/theme/theme.dart';
import 'package:primedrive4u/core/catalog/car.dart';
import 'package:primedrive4u/core/format/price_format.dart';
import 'package:primedrive4u/core/widgets/car_photo.dart';
import 'package:primedrive4u/core/widgets/rating_stars.dart';

/// Full-width list row for Explore and Saved, per doc 04 section 6.6.
class CarListRow extends StatelessWidget {
  const CarListRow({
    required this.car,
    required this.onTap,
    this.onSaveToggle,
    this.isSaved = false,
    this.trailing,
    super.key,
  });

  final Car car;
  final VoidCallback onTap;
  final VoidCallback? onSaveToggle;
  final bool isSaved;
  final Widget? trailing;

  @override
  Widget build(BuildContext context) {
    return Card(
      margin: const EdgeInsets.only(bottom: AppSpacing.s3),
      clipBehavior: Clip.antiAlias,
      child: InkWell(
        onTap: onTap,
        child: Padding(
          padding: const EdgeInsets.all(AppSpacing.s3),
          child: Row(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              SizedBox(
                width: 104,
                child: CarPhoto(
                  car: car,
                  height: 78,
                  borderRadius: BorderRadius.circular(AppRadius.md),
                ),
              ),
              const SizedBox(width: AppSpacing.s3),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Row(
                      children: [
                        Expanded(
                          child: Text(
                            car.displayName,
                            style: AppTypography.title,
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                          ),
                        ),
                        if (onSaveToggle != null)
                          // An IconButton, not a bare GestureDetector: this
                          // used to be the one control in the row that did
                          // not ripple, and its target was 28dp against the
                          // 48dp the rest of the app keeps to.
                          Semantics(
                            toggled: isSaved,
                            label: isSaved
                                ? 'Remove ${car.displayName} from saved'
                                : 'Save ${car.displayName}',
                            excludeSemantics: true,
                            child: IconButton(
                              onPressed: onSaveToggle,
                              iconSize: 20,
                              padding: EdgeInsets.zero,
                              visualDensity: VisualDensity.compact,
                              constraints: const BoxConstraints(
                                minWidth: 40,
                                minHeight: 40,
                              ),
                              icon: Icon(
                                isSaved
                                    ? Icons.favorite_rounded
                                    : Icons.favorite_border_rounded,
                                color: isSaved
                                    ? AppColors.accentText
                                    : AppColors.textTertiary,
                              ),
                            ),
                          ),
                      ],
                    ),
                    const SizedBox(height: 2),
                    Text(
                      PriceFormat.range(car.priceMinPaise, car.priceMaxPaise),
                      style: AppTypography.priceM,
                    ),
                    const SizedBox(height: 6),
                    Text(
                      // Built from what the car actually has: a missing
                      // engine size left a dangling separator and read
                      // as though the line had failed to load.
                      [car.engine, car.fuelLabel, car.transmissionLabel]
                          .where((p) => p.isNotEmpty && p != '-')
                          .join('  \u00B7  '),
                      style: AppTypography.caption.copyWith(
                        color: AppColors.textSecondary,
                      ),
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                    ),
                    const SizedBox(height: 6),
                    RatingStars(rating: car.rating, count: car.ratingCount),
                    if (trailing != null) ...[
                      const SizedBox(height: AppSpacing.s2),
                      // Flexible so the row gives way under a tight height
                      // instead of overflowing it.
                      Flexible(child: trailing!),
                    ],
                  ],
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
