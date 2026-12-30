import 'package:material_ui/material_ui.dart';
import 'package:primedrive4u/app/theme/theme.dart';
import 'package:primedrive4u/core/catalog/car.dart';
import 'package:primedrive4u/core/format/price_format.dart';
import 'package:primedrive4u/core/widgets/car_photo.dart';

/// The Popular Cars card from the approved mockup: photograph, name, the
/// starting price, and a full-width booking button inside the card.
///
/// The button says 'Book Now' and opens the model, whose own call to action
/// is the enquiry. Nothing here takes a booking, because there is no
/// booking service yet.
class BookingCarCard extends StatelessWidget {
  const BookingCarCard({
    required this.car,
    required this.onTap,
    required this.onBook,
    this.onSaveToggle,
    this.isSaved = false,
    super.key,
  });

  /// The height the grid must give a card for its content to fit.
  static const double extent = 266;

  /// How wide a card may get before the grid adds another column.
  static const double maxWidth = 230;

  final Car car;
  final VoidCallback onTap;
  final VoidCallback onBook;
  final VoidCallback? onSaveToggle;
  final bool isSaved;

  @override
  Widget build(BuildContext context) {
    return Material(
      color: AppColors.surface,
      borderRadius: BorderRadius.circular(AppRadius.md),
      clipBehavior: Clip.antiAlias,
      child: InkWell(
        onTap: onTap,
        child: Container(
          decoration: BoxDecoration(
            borderRadius: BorderRadius.circular(AppRadius.md),
            border: Border.all(color: AppColors.border),
          ),
          padding: const EdgeInsets.all(AppSpacing.s3),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Stack(
                children: [
                  CarPhoto(
                    car: car,
                    height: 104,
                    showGlow: false,
                    borderRadius: BorderRadius.circular(AppRadius.sm),
                  ),
                  if (onSaveToggle != null)
                    Positioned(
                      top: -4,
                      right: -4,
                      child: Semantics(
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
                    ),
                ],
              ),
              const SizedBox(height: AppSpacing.s2),
              Text(
                car.displayName,
                style: AppTypography.title,
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
              ),
              const SizedBox(height: 2),
              Text.rich(
                TextSpan(
                  style: AppTypography.caption.copyWith(
                    color: AppColors.textSecondary,
                  ),
                  children: [
                    const TextSpan(text: 'From '),
                    TextSpan(
                      text: PriceFormat.lakh(car.priceMinPaise),
                      style: AppTypography.priceM.copyWith(
                        fontSize: 15,
                        color: AppColors.primary,
                      ),
                    ),
                    // The asterisk carries the ex-showroom qualifier that
                    // doc 01 section 10 requires wherever a price appears;
                    // the note at the foot of Home spells it out.
                    const TextSpan(text: '*'),
                  ],
                ),
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
              ),
              const Spacer(),
              SizedBox(
                width: double.infinity,
                height: 38,
                child: FilledButton(
                  onPressed: onBook,
                  style: FilledButton.styleFrom(
                    padding: EdgeInsets.zero,
                    textStyle: AppTypography.button.copyWith(fontSize: 13),
                  ),
                  child: const Text('Book Now'),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
