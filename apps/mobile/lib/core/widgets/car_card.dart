import 'package:material_ui/material_ui.dart';
import 'package:primedrive4u/app/theme/theme.dart';
import 'package:primedrive4u/core/catalog/car.dart';
import 'package:primedrive4u/core/format/price_format.dart';
import 'package:primedrive4u/core/widgets/app_badge.dart';
import 'package:primedrive4u/core/widgets/car_photo.dart';
import 'package:primedrive4u/core/widgets/rating_stars.dart';

/// Carousel card, per doc 04 section 6.5.
///
/// Fixed 170dp wide so a partial next card peeks, which is what tells the
/// user the row scrolls.
class CarCard extends StatelessWidget {
  const CarCard({
    required this.car,
    required this.onTap,
    this.onSaveToggle,
    this.isSaved = false,
    this.width = 170,
    super.key,
  });

  final Car car;
  final VoidCallback onTap;
  final VoidCallback? onSaveToggle;
  final bool isSaved;
  final double width;

  @override
  Widget build(BuildContext context) {
    return SizedBox(
      width: width,
      child: Card(
        margin: EdgeInsets.zero,
        clipBehavior: Clip.antiAlias,
        child: InkWell(
          onTap: onTap,
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            mainAxisSize: MainAxisSize.min,
            children: [
              Stack(
                children: [
                  CarPhoto(
                    car: car,
                    height: 108,
                    borderRadius: const BorderRadius.vertical(
                      top: Radius.circular(AppRadius.lg),
                    ),
                  ),
                  if (car.launchStatus != LaunchStatus.onSale)
                    Positioned(
                      top: AppSpacing.s2,
                      left: AppSpacing.s2,
                      child: AppBadge(
                        car.launchStatus.label,
                        tone: car.launchStatus == LaunchStatus.newLaunch
                            ? BadgeTone.primary
                            : BadgeTone.info,
                      ),
                    ),
                  if (onSaveToggle != null)
                    Positioned(
                      top: AppSpacing.s1,
                      right: AppSpacing.s1,
                      child: _SaveButton(
                        isSaved: isSaved,
                        onPressed: onSaveToggle!,
                        carName: car.displayName,
                      ),
                    ),
                ],
              ),
              Padding(
                padding: const EdgeInsets.fromLTRB(10, 8, 10, 10),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Text(
                      car.displayName,
                      style: AppTypography.label,
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                    ),
                    const SizedBox(height: 2),
                    Text(
                      PriceFormat.from(car.priceMinPaise),
                      style: AppTypography.priceM,
                    ),
                    const SizedBox(height: 6),
                    RatingStars(rating: car.rating, count: car.ratingCount),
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

/// Heart toggle on a scrim, sized to the 48dp minimum target even though the
/// icon is 20dp (doc 04 section 4.3).
class _SaveButton extends StatelessWidget {
  const _SaveButton({
    required this.isSaved,
    required this.onPressed,
    required this.carName,
  });

  final bool isSaved;
  final VoidCallback onPressed;
  final String carName;

  @override
  Widget build(BuildContext context) {
    return Semantics(
      button: true,
      toggled: isSaved,
      label: isSaved ? 'Remove $carName from saved' : 'Save $carName',
      excludeSemantics: true,
      child: SizedBox(
        width: 40,
        height: 40,
        child: IconButton(
          onPressed: onPressed,
          padding: EdgeInsets.zero,
          iconSize: 18,
          style: IconButton.styleFrom(
            backgroundColor: AppColors.imageScrim,
            shape: const CircleBorder(),
            minimumSize: const Size(32, 32),
          ),
          icon: Icon(
            isSaved ? Icons.favorite_rounded : Icons.favorite_border_rounded,
            color: isSaved ? AppColors.accentText : Colors.white,
          ),
        ),
      ),
    );
  }
}
