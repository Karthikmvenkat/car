import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:material_ui/material_ui.dart';
import 'package:primedrive4u/app/router/routes.dart';
import 'package:primedrive4u/app/shell/app_drawer.dart';
import 'package:primedrive4u/app/theme/theme.dart';
import 'package:primedrive4u/core/catalog/car.dart';
import 'package:primedrive4u/core/state/catalog_providers.dart';
import 'package:primedrive4u/core/state/filter_state.dart';
import 'package:primedrive4u/core/widgets/widgets.dart';
import 'package:primedrive4u/features/home/presentation/widgets/body_type_row.dart';
import 'package:primedrive4u/features/home/presentation/widgets/booking_car_card.dart';
import 'package:primedrive4u/features/home/presentation/widgets/car_carousel.dart';
import 'package:primedrive4u/features/home/presentation/widgets/deals_banner.dart';
import 'package:primedrive4u/features/home/presentation/widgets/home_hero.dart';
import 'package:primedrive4u/features/home/presentation/widgets/quick_actions.dart';

/// S-01 Home.
///
/// Implements doc 01 FR-01, laid out as the approved mockup draws it: a
/// full-bleed hero carousel with the app bar on it, then a sheet of
/// sections tucked under its curve. There is no Scaffold appBar - the hero
/// owns the top of the screen, including the status bar area.
class HomeScreen extends ConsumerWidget {
  const HomeScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final cars = ref.watch(carsProvider);
    final saved = ref.watch(savedCarsProvider);
    final gutter = AppBreakpoints.gutter(AppBreakpoints.of(context));

    final popular = [...cars]
      ..sort((a, b) => b.popularity.compareTo(a.popularity));
    final electrified = cars.where((c) => c.isElectrified).toList();
    final newLaunches = cars
        .where((c) => c.launchStatus != LaunchStatus.onSale)
        .toList();

    void exploreBy(void Function(CarFiltersNotifier) apply) {
      final notifier = ref.read(carFiltersProvider.notifier)..clearAll();
      apply(notifier);
      context.go(Routes.explore);
    }

    return AnnotatedRegion<SystemUiOverlayStyle>(
      // The hero is dark under the status bar, so Home alone wants light
      // status-bar icons; every other screen keeps the dark ones.
      value: AppTheme.overlayStyleOnDark,
      child: Scaffold(
        drawer: const AppDrawer(),
        body: AppRefresh(
          child: ListView(
            padding: const EdgeInsets.only(bottom: AppSpacing.s8),
            children: [
              const HomeHero(),
              ResponsiveBody.wide(
                applyGutter: false,
                child: Column(
                  children: [
                    Padding(
                      padding: EdgeInsets.fromLTRB(
                        gutter,
                        AppSpacing.s4,
                        gutter,
                        AppSpacing.s4,
                      ),
                      child: _HomeSearchBar(
                        onSearch: () => context.go(Routes.explore),
                        onFilters: () => context.go(Routes.filtersFull),
                      ),
                    ),
                    const QuickActions(),
                    SectionHeader(
                      title: 'Popular Cars',
                      actionLabel: 'View All',
                      padding: EdgeInsets.fromLTRB(
                        gutter,
                        AppSpacing.s6,
                        gutter,
                        AppSpacing.s3,
                      ),
                      onAction: () =>
                          exploreBy((n) => n.setSort(CarSort.popularity)),
                    ),
                    _PopularGrid(
                      cars: popular.take(6).toList(),
                      saved: saved,
                      onToggleSave: (slug) =>
                          ref.read(savedCarsProvider.notifier).toggle(slug),
                    ),
                    SectionHeader(
                      title: 'Browse by Body Type',
                      actionLabel: 'View All',
                      padding: EdgeInsets.fromLTRB(
                        gutter,
                        AppSpacing.s6,
                        gutter,
                        AppSpacing.s3,
                      ),
                      onAction: () => context.push(Routes.bodyTypes),
                    ),
                    BodyTypeRow(
                      cars: cars,
                      onSelect: (type) =>
                          exploreBy((n) => n.toggleBodyType(type)),
                    ),
                    const SizedBox(height: AppSpacing.s6),
                    DealsBanner(onTap: () => context.push(Routes.contact)),
                    if (newLaunches.isNotEmpty) ...[
                      SectionHeader(
                        title: 'New & Upcoming',
                        actionLabel: 'View All',
                        padding: EdgeInsets.fromLTRB(
                          gutter,
                          AppSpacing.s6,
                          gutter,
                          AppSpacing.s3,
                        ),
                        onAction: () => context.go(Routes.explore),
                      ),
                      CarCarousel(cars: newLaunches),
                    ],
                    SectionHeader(
                      title: 'EV & Hybrid',
                      actionLabel: 'View All',
                      padding: EdgeInsets.fromLTRB(
                        gutter,
                        AppSpacing.s6,
                        gutter,
                        AppSpacing.s3,
                      ),
                      onAction: () => context.push(Routes.evHybrid),
                    ),
                    CarCarousel(cars: electrified),
                    const SizedBox(height: AppSpacing.s4),
                    Padding(
                      padding: EdgeInsets.symmetric(horizontal: gutter),
                      child: const _PriceDisclaimer(),
                    ),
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

/// Popular Cars as a grid of booking cards, two across on a phone.
///
/// A max-extent delegate rather than a column count: the number of columns
/// then follows the width the grid is actually given, which on a tablet is
/// the body beside the navigation rail, not the window.
class _PopularGrid extends StatelessWidget {
  const _PopularGrid({
    required this.cars,
    required this.saved,
    required this.onToggleSave,
  });

  final List<Car> cars;
  final Set<String> saved;
  final void Function(String slug) onToggleSave;

  @override
  Widget build(BuildContext context) {
    final gutter = AppBreakpoints.gutter(AppBreakpoints.of(context));

    return GridView.builder(
      shrinkWrap: true,
      physics: const NeverScrollableScrollPhysics(),
      padding: EdgeInsets.symmetric(horizontal: gutter),
      itemCount: cars.length,
      gridDelegate: const SliverGridDelegateWithMaxCrossAxisExtent(
        maxCrossAxisExtent: BookingCarCard.maxWidth,
        mainAxisSpacing: AppSpacing.s3,
        crossAxisSpacing: AppSpacing.s3,
        mainAxisExtent: BookingCarCard.extent,
      ),
      itemBuilder: (context, i) {
        final car = cars[i];
        return BookingCarCard(
          car: car,
          isSaved: saved.contains(car.slug),
          onSaveToggle: () => onToggleSave(car.slug),
          onTap: () => context.push(Routes.carDetails(car.slug)),
          onBook: () => context.push(Routes.carDetails(car.slug)),
        );
      },
    );
  }
}

/// The search pill and the filter button beside it, as the mockup draws
/// them. Both are shortcuts into Explore; neither searches in place.
class _HomeSearchBar extends StatelessWidget {
  const _HomeSearchBar({required this.onSearch, required this.onFilters});

  final VoidCallback onSearch;
  final VoidCallback onFilters;

  @override
  Widget build(BuildContext context) {
    return Row(
      children: [
        Expanded(
          child: Semantics(
            button: true,
            label: 'Search cars, brands or models',
            excludeSemantics: true,
            child: Material(
              color: AppColors.surface,
              borderRadius: BorderRadius.circular(AppRadius.full),
              child: InkWell(
                onTap: onSearch,
                borderRadius: BorderRadius.circular(AppRadius.full),
                child: Container(
                  height: AppSizes.buttonForm,
                  padding: const EdgeInsets.symmetric(
                    horizontal: AppSpacing.s4,
                  ),
                  decoration: BoxDecoration(
                    borderRadius: BorderRadius.circular(AppRadius.full),
                    border: Border.all(color: AppColors.border),
                  ),
                  child: Row(
                    children: [
                      const Icon(
                        Icons.search_rounded,
                        size: 20,
                        color: AppColors.textTertiary,
                      ),
                      const SizedBox(width: AppSpacing.s3),
                      Expanded(
                        child: Text(
                          'Search cars, brands or model...',
                          style: AppTypography.bodyM.copyWith(
                            color: AppColors.textTertiary,
                          ),
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                        ),
                      ),
                    ],
                  ),
                ),
              ),
            ),
          ),
        ),
        const SizedBox(width: AppSpacing.s3),
        Semantics(
          button: true,
          label: 'Filters',
          excludeSemantics: true,
          child: Material(
            color: AppColors.surfaceAlt,
            borderRadius: BorderRadius.circular(AppRadius.md),
            child: InkWell(
              onTap: onFilters,
              borderRadius: BorderRadius.circular(AppRadius.md),
              child: Container(
                width: AppSizes.buttonForm,
                height: AppSizes.buttonForm,
                decoration: BoxDecoration(
                  borderRadius: BorderRadius.circular(AppRadius.md),
                  border: Border.all(color: AppColors.border),
                ),
                child: const Icon(
                  Icons.tune_rounded,
                  size: 20,
                  color: AppColors.primary,
                ),
              ),
            ),
          ),
        ),
      ],
    );
  }
}

/// Doc 01 section 10 requires the ex-showroom qualifier wherever prices are
/// listed, not only on the details screen.
class _PriceDisclaimer extends StatelessWidget {
  const _PriceDisclaimer();

  @override
  Widget build(BuildContext context) {
    return Text(
      '*Prices shown are indicative ex-showroom figures and exclude '
      'registration, insurance and local levies. Confirm with a dealer '
      'before purchase.',
      style: AppTypography.caption.copyWith(color: AppColors.textTertiary),
    );
  }
}
