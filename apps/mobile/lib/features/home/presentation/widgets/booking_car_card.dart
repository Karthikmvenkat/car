import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:material_ui/material_ui.dart';
import 'package:primedrive4u/app/theme/theme.dart';
import 'package:primedrive4u/core/catalog/car.dart';
import 'package:primedrive4u/core/format/price_format.dart';
import 'package:primedrive4u/core/state/catalog_providers.dart';
import 'package:primedrive4u/core/widgets/car_photo.dart';

/// The car card used by Home's scrolling rows.
///
/// Name, price, rating and a round arrow, as the mockup draws it. The badge
/// comes from [Car.launchStatus] and is omitted for a car on sale, so it
/// marks what is genuinely new rather than decorating every card.
class BookingCarCard extends ConsumerWidget {
  const BookingCarCard({required this.car, required this.onOpen, super.key});

  /// Fixed width. A horizontal row cannot measure its children, so the
  /// width is stated once here and the row simply honours it.
  ///
  /// 134 puts three cards across a 408dp phone with the third just
  /// reaching the edge, which is the mockup's own arrangement: it sets a
  /// card at 32% of the screen width.
  static const double width = 134;

  /// Fixed height, sized to the content with no slack. The texts inside are
  /// Flexible so a raised text scale shrinks them rather than overflowing.
  static const double extent = 152;

  static const double _photoHeight = 68;

  final Car car;
  final VoidCallback onOpen;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final saved = ref.watch(savedCarsProvider).contains(car.slug);

    return SizedBox(
      width: width,
      height: extent,
      child: Material(
        color: AppColors.surface,
        borderRadius: BorderRadius.circular(AppRadius.lg),
        clipBehavior: Clip.antiAlias,
        child: InkWell(
          onTap: onOpen,
          child: Ink(
            decoration: BoxDecoration(
              borderRadius: BorderRadius.circular(AppRadius.lg),
              border: Border.all(color: AppColors.border),
            ),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Stack(
                  children: [
                    CarPhoto(
                      car: car,
                      height: _photoHeight,
                      borderRadius: BorderRadius.zero,
                    ),
                    if (car.launchStatus != LaunchStatus.onSale)
                      Positioned(
                        top: AppSpacing.s1,
                        left: AppSpacing.s1,
                        child: _Badge(label: car.launchStatus.label),
                      ),
                    Positioned(
                      top: 0,
                      right: 0,
                      child: _SaveButton(slug: car.slug, saved: saved),
                    ),
                  ],
                ),
                Expanded(
                  child: Padding(
                    padding: const EdgeInsets.fromLTRB(
                      AppSpacing.s2,
                      AppSpacing.s1,
                      AppSpacing.s1,
                      AppSpacing.s1,
                    ),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Flexible(
                          child: Text(
                            car.displayName,
                            style: AppTypography.title.copyWith(fontSize: 13),
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                          ),
                        ),
                        Flexible(
                          child: Text(
                            // The asterisk-free "+" form: doc 01 section 10
                            // wants the ex-showroom qualifier wherever a
                            // price shows, and the note at the foot of Home
                            // carries it for every price on the screen.
                            PriceFormat.from(car.priceMinPaise),
                            style: AppTypography.priceM.copyWith(
                              fontSize: 13,
                              color: AppColors.primary,
                            ),
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                          ),
                        ),
                        const Spacer(),
                        Row(
                          children: [
                            Expanded(child: _Rating(car: car)),
                            _OpenButton(onOpen: onOpen, car: car),
                          ],
                        ),
                      ],
                    ),
                  ),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}

class _Rating extends StatelessWidget {
  const _Rating({required this.car});

  final Car car;

  @override
  Widget build(BuildContext context) {
    // No ratings, nothing to say. A "0.0 (0)" on every card reads as a
    // catalogue of badly reviewed cars rather than one without reviews.
    if (car.ratingCount == 0) return const SizedBox.shrink();

    final count = PriceFormat.compactCount(car.ratingCount);
    return Semantics(
      label: '${car.rating} out of 5, $count ratings',
      excludeSemantics: true,
      child: Row(
        children: [
          const Icon(Icons.star_rounded, size: 13, color: AppColors.warning),
          const SizedBox(width: 2),
          Flexible(
            child: Text(
              '${car.rating} ($count)',
              style: AppTypography.caption.copyWith(
                color: AppColors.textSecondary,
                fontSize: 11,
              ),
              maxLines: 1,
              overflow: TextOverflow.ellipsis,
            ),
          ),
        ],
      ),
    );
  }
}

/// The round arrow. It repeats the card's own tap rather than adding a
/// second destination, so it is hidden from assistive technology: a screen
/// reader already has the card itself.
class _OpenButton extends StatelessWidget {
  const _OpenButton({required this.onOpen, required this.car});

  final VoidCallback onOpen;
  final Car car;

  @override
  Widget build(BuildContext context) {
    return ExcludeSemantics(
      child: Material(
        // A pale disc with a dark arrow, as the mockup draws it, not a
        // tinted lime one. Sampled at #B4C7B0; the arrow reads 10.47:1.
        color: AppColors.arrowWell,
        shape: const CircleBorder(),
        clipBehavior: Clip.antiAlias,
        child: InkResponse(
          onTap: onOpen,
          radius: 18,
          child: const Padding(
            padding: EdgeInsets.all(4),
            child: Icon(
              Icons.arrow_forward_rounded,
              size: 15,
              color: AppColors.onPrimary,
            ),
          ),
        ),
      ),
    );
  }
}

class _Badge extends StatelessWidget {
  const _Badge({required this.label});

  final String label;

  @override
  Widget build(BuildContext context) {
    return DecoratedBox(
      decoration: BoxDecoration(
        // Pale green, not the full lime: the mockup keeps the lime for
        // actions and prices so the badge does not compete with them.
        color: AppColors.badgeFill,
        borderRadius: BorderRadius.circular(AppRadius.sm),
      ),
      child: Padding(
        padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
        child: Text(
          label,
          style: AppTypography.caption.copyWith(
            color: AppColors.onPrimary,
            fontWeight: FontWeight.w700,
            fontSize: 10,
          ),
        ),
      ),
    );
  }
}

class _SaveButton extends ConsumerWidget {
  const _SaveButton({required this.slug, required this.saved});

  final String slug;
  final bool saved;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    return Semantics(
      toggled: saved,
      child: IconButton(
        onPressed: () => ref.read(savedCarsProvider.notifier).toggle(slug),
        iconSize: 17,
        padding: EdgeInsets.zero,
        visualDensity: VisualDensity.compact,
        constraints: const BoxConstraints(minWidth: 34, minHeight: 34),
        tooltip: saved ? 'Remove from shortlist' : 'Add to shortlist',
        icon: Icon(
          saved ? Icons.favorite_rounded : Icons.favorite_border_rounded,
          // The heart sits on the light photo well, so it takes a dark
          // outline there rather than the card's white.
          color: saved ? AppColors.accentText : AppColors.brandDark,
        ),
      ),
    );
  }
}
