import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:material_ui/material_ui.dart';
import 'package:primedrive4u/app/router/routes.dart';
import 'package:primedrive4u/app/theme/theme.dart';
import 'package:primedrive4u/core/catalog/car.dart';
import 'package:primedrive4u/core/state/catalog_providers.dart';
import 'package:primedrive4u/core/widgets/widgets.dart';

/// Horizontally scrolling card row, per doc 04 section 7.1.
///
/// Height is fixed so the row does not jump as cards load; the value is the
/// card's intrinsic height plus the card's own bottom margin.
class CarCarousel extends ConsumerWidget {
  const CarCarousel({required this.cars, super.key});

  final List<Car> cars;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final saved = ref.watch(savedCarsProvider);
    final gutter = AppBreakpoints.gutter(AppBreakpoints.of(context));

    return SizedBox(
      height: 234,
      child: ListView.separated(
        scrollDirection: Axis.horizontal,
        padding: EdgeInsets.symmetric(horizontal: gutter),
        itemCount: cars.length,
        separatorBuilder: (_, __) => const SizedBox(width: AppSpacing.s3),
        itemBuilder: (context, i) {
          final car = cars[i];
          return CarCard(
            car: car,
            isSaved: saved.contains(car.slug),
            onSaveToggle: () =>
                ref.read(savedCarsProvider.notifier).toggle(car.slug),
            onTap: () => context.push(Routes.carDetails(car.slug)),
          );
        },
      ),
    );
  }
}
