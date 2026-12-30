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
import 'package:primedrive4u/features/home/presentation/widgets/car_carousel.dart';
import 'package:primedrive4u/features/home/presentation/widgets/home_hero.dart';
import 'package:primedrive4u/features/home/presentation/widgets/quick_actions.dart';

/// S-01 Home.
///
/// Implements doc 01 FR-01 and the spacing in doc 04 section 7.1.
class HomeScreen extends ConsumerWidget {
  const HomeScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final cars = ref.watch(carsProvider);
    final gutter = AppBreakpoints.gutter(AppBreakpoints.of(context));

    final popular = [...cars]
      ..sort((a, b) => b.popularity.compareTo(a.popularity));
    final electrified = cars.where((c) => c.isElectrified).toList();
    final newLaunches = cars
        .where((c) => c.launchStatus != LaunchStatus.onSale)
        .toList();

    return Scaffold(
      appBar: AppBar(
        title: const _HomeTitle(),
        actions: [
          IconButton(
            icon: const Icon(Icons.notifications_none_rounded),
            tooltip: 'Notifications',
            onPressed: () => context.push(Routes.notifications),
          ),
          const SizedBox(width: AppSpacing.s1),
        ],
      ),
      drawer: const AppDrawer(),
      body: SafeArea(
        top: false,
        child: ResponsiveBody(
          child: AppRefresh(
            child: ListView(
              padding: const EdgeInsets.only(bottom: AppSpacing.s8),
              children: [
                Padding(
                  padding: EdgeInsets.fromLTRB(
                    gutter,
                    AppSpacing.s3,
                    gutter,
                    AppSpacing.s1,
                  ),
                  child: AppSearchField(
                    readOnly: true,
                    onTap: () => context.go(Routes.explore),
                  ),
                ),
                const HomeHero(),
                const SizedBox(height: AppSpacing.s4),
                const QuickActions(),
                SectionHeader(
                  title: 'Popular Cars',
                  actionLabel: 'View All',
                  onAction: () {
                    ref.read(carFiltersProvider.notifier)
                      ..clearAll()
                      ..setSort(CarSort.popularity);
                    context.go(Routes.explore);
                  },
                ),
                CarCarousel(cars: popular.take(8).toList()),
                if (newLaunches.isNotEmpty) ...[
                  SectionHeader(
                    title: 'New & Upcoming',
                    actionLabel: 'View All',
                    onAction: () => context.go(Routes.explore),
                  ),
                  CarCarousel(cars: newLaunches),
                ],
                SectionHeader(
                  title: 'EV & Hybrid',
                  actionLabel: 'View All',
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
        ),
      ),
    );
  }
}

/// Wordmark in the app bar: the site's own logo, in the dark-on-light
/// version the site header uses.
///
/// If the asset ever fails to load the styled text stands in, so the app bar
/// is never blank.
class _HomeTitle extends StatelessWidget {
  const _HomeTitle();

  @override
  Widget build(BuildContext context) {
    return Semantics(
      header: true,
      label: 'PrimeDrive4U',
      excludeSemantics: true,
      child: Image.asset(
        'assets/brand/primedrive-logo-dark.png',
        height: 22,
        fit: BoxFit.contain,
        alignment: Alignment.centerLeft,
        errorBuilder: (context, _, _) => const _HomeTitleText(),
      ),
    );
  }
}

/// Fallback wordmark: two weights in one line, as in the mockup.
class _HomeTitleText extends StatelessWidget {
  const _HomeTitleText();

  @override
  Widget build(BuildContext context) {
    return Text.rich(
      TextSpan(
        style: AppTypography.h3.copyWith(letterSpacing: -0.2),
        children: [
          const TextSpan(text: 'PrimeDrive'),
          TextSpan(
            text: '4U',
            style: AppTypography.h3.copyWith(
              color: AppColors.primary,
              letterSpacing: -0.2,
            ),
          ),
        ],
      ),
      semanticsLabel: 'PrimeDrive4U',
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
      'Prices shown are indicative ex-showroom figures and exclude '
      'registration, insurance and local levies. Confirm with a dealer '
      'before purchase.',
      style: AppTypography.caption.copyWith(color: AppColors.textTertiary),
    );
  }
}
