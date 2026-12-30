import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:material_ui/material_ui.dart';
import 'package:primedrive4u/app/router/routes.dart';
import 'package:primedrive4u/app/theme/theme.dart';
import 'package:primedrive4u/core/catalog/car.dart';
import 'package:primedrive4u/core/state/catalog_providers.dart';
import 'package:primedrive4u/core/state/filter_state.dart';
import 'package:primedrive4u/core/widgets/widgets.dart';
import 'package:primedrive4u/features/home/presentation/widgets/booking_car_card.dart';
import 'package:primedrive4u/features/home/presentation/widgets/home_hero.dart';
import 'package:primedrive4u/features/home/presentation/widgets/home_top_bar.dart';
import 'package:primedrive4u/features/home/presentation/widgets/promo_banner.dart';
import 'package:primedrive4u/features/home/presentation/widgets/quick_actions.dart';

/// S-01 Home. Doc 01 FR-01.
///
/// Laid out to the approved mockup: bar, hero card, shortcuts, two
/// scrolling rows of cars with a banner between them, and the EV banner to
/// close. There is no search field here; the mockup does not draw one, and
/// Explore - one tap away, and the next item in the navigation bar - opens
/// on its own search.
class HomeScreen extends ConsumerWidget {
  const HomeScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final cars = ref.watch(carsProvider);

    final popular = [...cars]
      ..sort((a, b) => b.popularity.compareTo(a.popularity));
    final fresh = cars
        .where((c) => c.launchStatus != LaunchStatus.onSale)
        .toList();

    void exploreBy(void Function(CarFiltersNotifier) apply) {
      final notifier = ref.read(carFiltersProvider.notifier)..clearAll();
      apply(notifier);
      context.go(Routes.explore);
    }

    // No Scaffold of its own. The shell already provides one, and its is
    // the one holding the drawer; a second Scaffold here would be the
    // nearest ancestor, so the hamburger would ask a Scaffold with no
    // drawer to open one and nothing would happen.
    return SafeArea(
      bottom: false,
      child: AppRefresh(
        child: CatalogGate(
          child: ListView(
            padding: const EdgeInsets.only(bottom: AppSpacing.s8),
            children: [
              const HomeTopBar(),
              const HomeHero(),
              const Gap(AppSpacing.s5),
              QuickActions(
                actions: [
                  QuickAction(
                    label: 'Browse Cars',
                    icon: Icons.directions_car_outlined,
                    onTap: () => context.go(Routes.explore),
                  ),
                  QuickAction(
                    label: 'Compare Cars',
                    icon: Icons.compare_arrows_rounded,
                    onTap: () => context.go(Routes.compare),
                  ),
                  QuickAction(
                    label: 'My Shortlist',
                    icon: Icons.bookmark_border_rounded,
                    onTap: () => context.go(Routes.saved),
                  ),
                  QuickAction(
                    label: 'Deals & Offers',
                    icon: Icons.local_offer_outlined,
                    onTap: () => context.push(Routes.deals),
                  ),
                ],
              ),
              SectionHeader(
                title: 'Popular Cars',
                actionLabel: 'View All',
                onAction: () => exploreBy((n) => n.setSort(CarSort.popularity)),
                padding: const EdgeInsets.fromLTRB(
                  AppSpacing.homeGutter,
                  AppSpacing.s5,
                  AppSpacing.homeGutter,
                  AppSpacing.s2,
                ),
              ),
              _CarRow(cars: popular.take(8).toList()),
              const Gap(AppSpacing.s6),
              PromoBanner(
                lead: 'Demo Cars',
                highlight: 'Book a test drive',
                body: 'See the car in person before you decide.',
                cta: 'View Demo Cars',
                onTap: () => context.push(Routes.demoCars),
              ),
              if (fresh.isNotEmpty) ...[
                // No View All: the row already holds every car that is
                // new or upcoming, and Explore has no sort that expresses
                // launch status, so the link would land somewhere else.
                const SectionHeader(
                  title: 'New & Upcoming',
                  padding: EdgeInsets.fromLTRB(
                    AppSpacing.homeGutter,
                    AppSpacing.s5,
                    AppSpacing.homeGutter,
                    AppSpacing.s2,
                  ),
                ),
                _CarRow(cars: fresh),
              ],
              const Gap(AppSpacing.s6),
              PromoBanner(
                lead: 'Explore',
                highlight: 'EV & Hybrid Cars',
                body: 'A cleaner, smarter and more efficient drive.',
                cta: 'Explore Now',
                image: 'assets/brand/electric.webp',
                onTap: () => context.push(Routes.evHybrid),
              ),
              const Gap(AppSpacing.s5),
              const _PriceDisclaimer(),
            ],
          ),
        ),
      ),
    );
  }
}

/// A scrolling row of cards.
///
/// The height is stated rather than measured: a horizontal list gives its
/// children unbounded width and no height, so the row has to say how tall a
/// card is, and [BookingCarCard] owns both numbers.
class _CarRow extends StatelessWidget {
  const _CarRow({required this.cars});

  final List<Car> cars;

  @override
  Widget build(BuildContext context) {
    return SizedBox(
      height: BookingCarCard.extent,
      child: ListView.separated(
        scrollDirection: Axis.horizontal,
        padding: const EdgeInsets.symmetric(horizontal: AppSpacing.homeGutter),
        itemCount: cars.length,
        separatorBuilder: (_, _) => const SizedBox(width: AppSpacing.s2),
        itemBuilder: (context, i) => BookingCarCard(
          car: cars[i],
          onOpen: () => context.push(Routes.carDetails(cars[i].slug)),
        ),
      ),
    );
  }
}

/// Doc 01 section 10: every price in the app is ex-showroom, and the screen
/// that shows prices has to say so.
class _PriceDisclaimer extends StatelessWidget {
  const _PriceDisclaimer();

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: AppSpacing.homeGutter),
      child: Text(
        'Prices are ex-showroom, indicative, and vary by city and variant. '
        'The dealer confirms the on-road price.',
        style: AppTypography.caption.copyWith(color: AppColors.textTertiary),
      ),
    );
  }
}
