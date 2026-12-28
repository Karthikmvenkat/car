import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:material_ui/material_ui.dart';
import 'package:primedrive4u/app/router/routes.dart';
import 'package:primedrive4u/app/theme/theme.dart';
import 'package:primedrive4u/core/catalog/car.dart';
import 'package:primedrive4u/core/state/catalog_providers.dart';
import 'package:primedrive4u/core/widgets/widgets.dart';

/// S-09 EV and hybrid. Doc 01 FR-09.
///
/// Electric and hybrid are separated because the buying question differs:
/// range and charging for one, efficiency for the other.
class EvHybridScreen extends ConsumerWidget {
  const EvHybridScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final cars = ref.watch(carsProvider);
    final saved = ref.watch(savedCarsProvider);
    final gutter = AppBreakpoints.gutter(AppBreakpoints.of(context));

    final electric = cars
        .where((c) => c.fuelTypes.contains(FuelType.electric))
        .toList();
    final hybrid = cars
        .where((c) => c.fuelTypes.contains(FuelType.hybrid))
        .toList();

    Widget list(List<Car> items) => Column(
      children: [
        for (final car in items)
          CarListRow(
            car: car,
            isSaved: saved.contains(car.slug),
            onSaveToggle: () =>
                ref.read(savedCarsProvider.notifier).toggle(car.slug),
            onTap: () => context.push(Routes.carDetails(car.slug)),
            trailing: car.rangeKm == null
                ? null
                : Row(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      const Icon(
                        Icons.battery_charging_full_rounded,
                        size: 14,
                        color: AppColors.info,
                      ),
                      const SizedBox(width: 4),
                      Flexible(
                        child: Text(
                          '${car.rangeKm} km range'
                          '${car.batteryKwh == null ? "" : " \u00B7 "
                                    "${car.batteryKwh} kWh"}',
                          style: AppTypography.caption.copyWith(
                            color: AppColors.info,
                          ),
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                        ),
                      ),
                    ],
                  ),
          ),
      ],
    );

    return Scaffold(
      appBar: AppBar(title: const Text('EV & Hybrid')),
      body: SafeArea(
        child: ResponsiveBody.wide(
          child: ListView(
            padding: const EdgeInsets.only(bottom: AppSpacing.s8),
            children: [
              Padding(
                padding: EdgeInsets.fromLTRB(gutter, AppSpacing.s4, gutter, 0),
                child: const _Explainer(),
              ),
              const SectionHeader(title: 'Fully electric'),
              Padding(
                padding: EdgeInsets.symmetric(horizontal: gutter),
                child: electric.isEmpty
                    ? const _NoneYet(label: 'electric')
                    : list(electric),
              ),
              const SectionHeader(title: 'Hybrid'),
              Padding(
                padding: EdgeInsets.symmetric(horizontal: gutter),
                child: hybrid.isEmpty
                    ? const _NoneYet(label: 'hybrid')
                    : list(hybrid),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _Explainer extends StatelessWidget {
  const _Explainer();

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(AppSpacing.s4),
      decoration: BoxDecoration(
        color: AppColors.info.withValues(alpha: 0.10),
        borderRadius: BorderRadius.circular(AppRadius.md),
        border: Border.all(color: AppColors.info.withValues(alpha: 0.25)),
      ),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          const Icon(
            Icons.info_outline_rounded,
            size: 18,
            color: AppColors.info,
          ),
          const SizedBox(width: AppSpacing.s3),
          Expanded(
            child: Text(
              'Quoted range is the manufacturer figure. Real-world range is '
              'typically 20 to 30 percent lower, and depends on speed, '
              'climate control and load.',
              style: AppTypography.caption.copyWith(
                color: AppColors.textSecondary,
              ),
            ),
          ),
        ],
      ),
    );
  }
}

class _NoneYet extends StatelessWidget {
  const _NoneYet({required this.label});

  final String label;

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: AppSpacing.s4),
      child: Text(
        'No $label models in the catalogue yet.',
        style: AppTypography.bodyM.copyWith(color: AppColors.textTertiary),
      ),
    );
  }
}
