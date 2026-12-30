import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:material_ui/material_ui.dart';
import 'package:primedrive4u/app/router/routes.dart';
import 'package:primedrive4u/app/theme/theme.dart';
import 'package:primedrive4u/core/state/catalog_providers.dart';
import 'package:primedrive4u/core/widgets/widgets.dart';

/// S-15 Demo cars. Reached from Home's banner and the drawer.
///
/// There is no demo-car inventory to list. Which cars a dealer has on the
/// floor this week is the dealer's own stock, and the app has no feed of
/// it, so inventing a "3 available" line would be a claim nobody could
/// honour. The screen says who arranges a test drive and lets the reader
/// name the car they want one in.
class DemoCarsScreen extends ConsumerWidget {
  const DemoCarsScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    return const _RequestScreen(
      title: 'Demo Cars',
      heading: 'Book a test drive',
      note:
          'Test drives are arranged by the dealer nearest you, and which '
          'cars are on the floor changes week to week. Pick the car you '
          'want to drive and we will come back with where and when.',
      action: 'Request a test drive',
      icon: Icons.directions_car_filled_rounded,
    );
  }
}

/// S-16 Deals and offers. Reached from Home's shortcuts and the drawer.
///
/// Deliberately quotes no figure. New-car offers here are set per dealer
/// and per city and change monthly; a discount printed in the app would be
/// out of date before it was read, and would read as a promise.
class DealsScreen extends ConsumerWidget {
  const DealsScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    return const _RequestScreen(
      title: 'Deals & Offers',
      heading: 'Ask what is running',
      note:
          'Offers on a new car are set by each dealer and change from month '
          'to month, so they are not listed here. Tell us the car you are '
          'looking at and we will find out what is on it in your city.',
      action: 'Ask about offers',
      icon: Icons.local_offer_rounded,
    );
  }
}

/// The shared body: an explanation, then the catalog as a list of things to
/// ask about. Both screens differ only in their words.
class _RequestScreen extends ConsumerWidget {
  const _RequestScreen({
    required this.title,
    required this.heading,
    required this.note,
    required this.action,
    required this.icon,
  });

  final String title;
  final String heading;
  final String note;
  final String action;
  final IconData icon;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final cars = ref.watch(carsProvider);
    final saved = ref.watch(savedCarsProvider);

    return Scaffold(
      appBar: AppBar(title: Text(title)),
      body: SafeArea(
        child: ResponsiveBody(
          child: ListView(
            padding: const EdgeInsets.only(bottom: AppSpacing.s8),
            children: [
              const Gap(AppSpacing.s4),
              _Note(heading: heading, note: note, icon: icon),
              SectionHeader(title: action),
              for (final car in cars)
                CarListRow(
                  car: car,
                  isSaved: saved.contains(car.slug),
                  onSaveToggle: () =>
                      ref.read(savedCarsProvider.notifier).toggle(car.slug),
                  // Carries the car, so the enquiry names the one the
                  // reader picked rather than opening blank.
                  onTap: () => context.push(Routes.enquiryFor(car.slug)),
                  trailing: const Icon(
                    Icons.chat_bubble_outline_rounded,
                    size: 16,
                    color: AppColors.primary,
                  ),
                ),
              const Gap(AppSpacing.s4),
              const _Disclaimer(),
            ],
          ),
        ),
      ),
    );
  }
}

class _Note extends StatelessWidget {
  const _Note({required this.heading, required this.note, required this.icon});

  final String heading;
  final String note;
  final IconData icon;

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: AppSpacing.s4),
      child: DecoratedBox(
        decoration: BoxDecoration(
          color: AppColors.surfaceAlt,
          borderRadius: BorderRadius.circular(AppRadius.lg),
          border: Border.all(color: AppColors.border),
        ),
        child: Padding(
          padding: const EdgeInsets.all(AppSpacing.s4),
          child: Row(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Icon(icon, size: 28, color: AppColors.primary),
              const SizedBox(width: AppSpacing.s3),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(heading, style: AppTypography.title),
                    const SizedBox(height: AppSpacing.s1),
                    Text(
                      note,
                      style: AppTypography.bodyM.copyWith(
                        color: AppColors.textSecondary,
                      ),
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

class _Disclaimer extends StatelessWidget {
  const _Disclaimer();

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: AppSpacing.s4),
      child: Text(
        'Prices shown in the app are ex-showroom and indicative. '
        'On-road price, availability and any offer are confirmed by the '
        'dealer.',
        style: AppTypography.caption.copyWith(color: AppColors.textTertiary),
      ),
    );
  }
}
