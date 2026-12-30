import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:material_ui/material_ui.dart';
import 'package:primedrive4u/app/router/routes.dart';
import 'package:primedrive4u/app/theme/theme.dart';
import 'package:primedrive4u/core/catalog/car.dart';
import 'package:primedrive4u/core/format/price_format.dart';
import 'package:primedrive4u/core/haptics/app_haptics.dart';
import 'package:primedrive4u/core/state/catalog_providers.dart';
import 'package:primedrive4u/core/widgets/widgets.dart';

/// S-05 Car Details. Doc 01 FR-05.
class CarDetailsScreen extends ConsumerWidget {
  const CarDetailsScreen({required this.slug, super.key});

  final String slug;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final car = ref.watch(carBySlugProvider(slug));
    if (car == null) {
      // The catalogue is still arriving, could not be reached, or no
      // longer lists this car. A shared link can outlive a listing, so
      // the three are told apart rather than all showing as empty.
      return _CarUnavailable(state: ref.watch(catalogProvider));
    }
    final saved = ref.watch(savedCarsProvider).contains(slug);
    final inCompare = ref.watch(compareProvider).contains(slug);
    final size = AppBreakpoints.of(context);

    return Scaffold(
      body: SafeArea(
        bottom: false,
        child: NestedScrollView(
          headerSliverBuilder: (context, _) => [
            SliverAppBar(
              pinned: true,
              expandedHeight: AppBreakpoints.galleryHeight(size),
              title: Text(car.displayName),
              actions: [
                IconButton(
                  tooltip: saved ? 'Remove from saved' : 'Save',
                  onPressed: () =>
                      ref.read(savedCarsProvider.notifier).toggle(slug),
                  icon: Icon(
                    saved
                        ? Icons.favorite_rounded
                        : Icons.favorite_border_rounded,
                    color: saved ? AppColors.accentText : null,
                  ),
                ),
                IconButton(
                  tooltip: inCompare ? 'In compare' : 'Add to compare',
                  onPressed: () {
                    final ok = ref.read(compareProvider.notifier).toggle(slug);
                    if (!ok) {
                      ScaffoldMessenger.of(context).showSnackBar(
                        const SnackBar(
                          content: Text(
                            'Compare holds four cars. Remove one first.',
                          ),
                        ),
                      );
                    }
                  },
                  icon: Icon(
                    inCompare
                        ? Icons.check_circle_rounded
                        : Icons.balance_rounded,
                    color: inCompare ? AppColors.primary : null,
                  ),
                ),
              ],
              flexibleSpace: FlexibleSpaceBar(
                background: CarPhoto(car: car, borderRadius: BorderRadius.zero),
              ),
            ),
          ],
          body: _Body(car: car),
        ),
      ),
      bottomNavigationBar: _EnquiryBar(car: car),
    );
  }
}

class _Body extends StatelessWidget {
  const _Body({required this.car});

  final Car car;

  @override
  Widget build(BuildContext context) {
    final gutter = AppBreakpoints.gutter(AppBreakpoints.of(context));
    return ListView(
      padding: EdgeInsets.fromLTRB(gutter, AppSpacing.s4, gutter, 120),
      children: [
        Row(
          children: [
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(car.displayName, style: AppTypography.h1),
                  const SizedBox(height: AppSpacing.s1),
                  Text(
                    PriceFormat.range(car.priceMinPaise, car.priceMaxPaise),
                    style: AppTypography.priceL,
                  ),
                  const SizedBox(height: 2),
                  Text(
                    'Ex-showroom, indicative',
                    style: AppTypography.caption.copyWith(
                      color: AppColors.textTertiary,
                    ),
                  ),
                ],
              ),
            ),
            RatingStars(rating: car.rating, count: car.ratingCount, size: 16),
          ],
        ),
        const SizedBox(height: AppSpacing.s4),
        _KeyFacts(car: car),
        const SizedBox(height: AppSpacing.s5),
        if (car.description.isNotEmpty) ...[
          Text(car.description, style: AppTypography.bodyM),
          const SizedBox(height: AppSpacing.s5),
        ],
        const Text('Variants', style: AppTypography.h2),
        const SizedBox(height: AppSpacing.s3),
        for (final v in car.variants) _VariantRow(variant: v),
        const SizedBox(height: AppSpacing.s5),
        const Text('Specifications', style: AppTypography.h2),
        const SizedBox(height: AppSpacing.s3),
        for (final (i, g) in car.specGroups.indexed)
          SpecAccordion(group: g, initiallyExpanded: i == 0),
      ],
    );
  }
}

/// The six headline figures, per doc 04 section 7.5.
class _KeyFacts extends StatelessWidget {
  const _KeyFacts({required this.car});

  final Car car;

  @override
  Widget build(BuildContext context) {
    final facts = <(IconData, String, String)>[
      (Icons.local_gas_station_rounded, 'Fuel', car.fuelLabel),
      (Icons.settings_rounded, 'Transmission', car.transmissionLabel),
      (
        car.isElectrified
            ? Icons.battery_charging_full_rounded
            : Icons.speed_rounded,
        car.isElectrified ? 'Range' : 'Mileage',
        // The unit belongs to the figure, so an absent figure takes no
        // unit with it: "- km/l" reads as a measurement, not a gap.
        car.isElectrified
            ? '${car.rangeKm} km'
            : car.mileage.isEmpty
            ? PriceFormat.absent
            : '${car.mileage} km/l',
      ),
      (Icons.airline_seat_recline_normal_rounded, 'Seating', '${car.seating}'),
      (Icons.shield_rounded, 'Safety', '${car.safetyRating} star'),
      (Icons.bolt_rounded, 'Power', '${car.powerPs} PS'),
    ];

    return GridView.builder(
      shrinkWrap: true,
      physics: const NeverScrollableScrollPhysics(),
      padding: EdgeInsets.zero,
      itemCount: facts.length,
      gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(
        crossAxisCount: 3,
        crossAxisSpacing: AppSpacing.s2,
        mainAxisSpacing: AppSpacing.s2,
        mainAxisExtent: 80,
      ),
      itemBuilder: (context, i) {
        final (icon, label, value) = facts[i];
        return Container(
          padding: const EdgeInsets.all(AppSpacing.s2),
          decoration: BoxDecoration(
            color: AppColors.surface,
            borderRadius: BorderRadius.circular(AppRadius.md),
            border: Border.all(color: AppColors.border),
          ),
          child: Column(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              Icon(icon, size: 16, color: AppColors.textTertiary),
              const SizedBox(height: 4),
              Text(
                value,
                style: AppTypography.specValue,
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
              ),
              Text(
                label,
                style: AppTypography.caption.copyWith(
                  color: AppColors.textTertiary,
                ),
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
              ),
            ],
          ),
        );
      },
    );
  }
}

class _VariantRow extends StatelessWidget {
  const _VariantRow({required this.variant});

  final CarVariant variant;

  @override
  Widget build(BuildContext context) {
    return Card(
      margin: const EdgeInsets.only(bottom: AppSpacing.s2),
      child: Padding(
        padding: const EdgeInsets.all(AppSpacing.s3),
        child: Row(
          children: [
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(variant.name, style: AppTypography.label),
                  if (variant.highlight != null) ...[
                    const SizedBox(height: 2),
                    Text(
                      variant.highlight!,
                      style: AppTypography.caption.copyWith(
                        color: AppColors.textTertiary,
                      ),
                    ),
                  ],
                ],
              ),
            ),
            const SizedBox(width: AppSpacing.s3),
            Text(
              PriceFormat.lakh(variant.pricePaise),
              style: AppTypography.priceM,
            ),
          ],
        ),
      ),
    );
  }
}

/// Persistent enquiry bar, per doc 01 FR-05.7.
class _EnquiryBar extends ConsumerWidget {
  const _EnquiryBar({required this.car});

  final Car car;

  /// Puts this car in the tray, then opens Compare.
  ///
  /// Going there without adding it left the reader on an empty Compare
  /// screen, having just pressed Compare on a particular car - which is
  /// indistinguishable from the button doing nothing.
  ///
  /// go, not push: Compare is a shell branch and this screen sits above
  /// the shell, so pushing it laid the whole shell over the car with
  /// nothing to go back to.
  void _compare(BuildContext context, WidgetRef ref) {
    AppHaptics.selection();
    if (!ref.read(compareProvider).contains(car.slug) &&
        !ref.read(compareProvider.notifier).add(car.slug)) {
      // The tray is full and this car is not in it. Say so and stay:
      // leaving for Compare would look like the car had been added.
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(
          content: Text('Compare holds four cars. Remove one first.'),
        ),
      );
      return;
    }
    context.go(Routes.compare);
  }

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    return SafeArea(
      child: Container(
        padding: const EdgeInsets.all(AppSpacing.s4),
        decoration: const BoxDecoration(
          color: AppColors.bgElevated,
          border: Border(top: BorderSide(color: AppColors.border)),
        ),
        child: Row(
          children: [
            Expanded(
              child: SizedBox(
                height: AppSizes.buttonForm,
                child: OutlinedButton(
                  onPressed: () => _compare(context, ref),
                  child: const Text('Compare'),
                ),
              ),
            ),
            const SizedBox(width: AppSpacing.s3),
            Expanded(
              flex: 2,
              child: SizedBox(
                height: AppSizes.buttonForm,
                child: FilledButton(
                  onPressed: () {
                    // Sending an enquiry is a commitment, so it is the one
                    // button on this screen with a weightier haptic.
                    AppHaptics.commit();
                    // Carries the car, so the form opens naming it rather
                    // than as a blank enquiry about nothing.
                    context.push(Routes.enquiryFor(car.slug));
                  },
                  child: const Text('Request a quote'),
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }
}

/// Shown in place of a car that is not there to show.
class _CarUnavailable extends ConsumerWidget {
  const _CarUnavailable({required this.state});

  final AsyncValue<List<Car>> state;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    return Scaffold(
      appBar: AppBar(),
      body: Center(
        child: Padding(
          padding: const EdgeInsets.all(AppSpacing.s6),
          child: switch (state) {
            AsyncLoading() => const CircularProgressIndicator(),
            AsyncError() => _Message(
              icon: Icons.cloud_off_rounded,
              title: 'Could not reach the catalogue',
              body: 'Check your connection and try again.',
              action: FilledButton(
                onPressed: () => ref.read(catalogProvider.notifier).refresh(),
                child: const Text('Try again'),
              ),
            ),
            _ => const _Message(
              icon: Icons.search_off_rounded,
              title: 'This car is no longer listed',
              body: 'It may have been withdrawn since this link was shared.',
            ),
          },
        ),
      ),
    );
  }
}

class _Message extends StatelessWidget {
  const _Message({
    required this.icon,
    required this.title,
    required this.body,
    this.action,
  });

  final IconData icon;
  final String title;
  final String body;
  final Widget? action;

  @override
  Widget build(BuildContext context) {
    return Column(
      mainAxisSize: MainAxisSize.min,
      children: [
        Icon(icon, size: 44, color: AppColors.textTertiary),
        const SizedBox(height: AppSpacing.s4),
        Text(title, style: AppTypography.h2, textAlign: TextAlign.center),
        const SizedBox(height: AppSpacing.s2),
        Text(
          body,
          style: AppTypography.bodyM.copyWith(color: AppColors.textSecondary),
          textAlign: TextAlign.center,
        ),
        if (action != null) ...[const SizedBox(height: AppSpacing.s5), action!],
      ],
    );
  }
}
