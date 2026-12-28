import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:material_ui/material_ui.dart';
import 'package:primedrive4u/app/router/routes.dart';
import 'package:primedrive4u/app/theme/theme.dart';
import 'package:primedrive4u/core/catalog/car.dart';
import 'package:primedrive4u/core/state/catalog_providers.dart';
import 'package:primedrive4u/core/state/filter_state.dart';
import 'package:primedrive4u/core/widgets/widgets.dart';

/// S-08 Browse by body type. Doc 01 FR-08.
class BodyTypesScreen extends ConsumerWidget {
  const BodyTypesScreen({super.key});

  static const Map<BodyType, (IconData, String)> _meta = {
    BodyType.suv: (
      Icons.directions_car_rounded,
      'High stance, long travel, the default family choice',
    ),
    BodyType.hatchback: (
      Icons.directions_car_filled_rounded,
      'Short, light and cheapest to run in traffic',
    ),
    BodyType.sedan: (
      Icons.time_to_leave_rounded,
      'Separate boot, quieter cabin, best ride at speed',
    ),
    BodyType.muv: (
      Icons.airport_shuttle_rounded,
      'Six or seven seats with a usable third row',
    ),
    BodyType.coupe: (
      Icons.sports_motorsports_rounded,
      'Two doors, low roof, built around the driver',
    ),
    BodyType.convertible: (
      Icons.wb_sunny_rounded,
      'A folding roof, at the cost of boot space',
    ),
  };

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final cars = ref.watch(carsProvider);
    final size = AppBreakpoints.of(context);
    final gutter = AppBreakpoints.gutter(size);

    return Scaffold(
      appBar: AppBar(title: const Text('Browse by Body Type')),
      body: SafeArea(
        child: ResponsiveBody.wide(
          child: GridView.builder(
            padding: EdgeInsets.fromLTRB(
              gutter,
              AppSpacing.s4,
              gutter,
              AppSpacing.s8,
            ),
            itemCount: BodyType.values.length,
            gridDelegate: SliverGridDelegateWithFixedCrossAxisCount(
              crossAxisCount: AppBreakpoints.bodyTypeColumns(size),
              crossAxisSpacing: AppSpacing.s3,
              mainAxisSpacing: AppSpacing.s3,
              mainAxisExtent: 148,
            ),
            itemBuilder: (context, i) {
              final type = BodyType.values[i];
              final (icon, blurb) = _meta[type]!;
              final count = cars.where((c) => c.bodyType == type).length;
              return _BodyTypeCard(
                icon: icon,
                label: type.label,
                blurb: blurb,
                count: count,
                onTap: () {
                  ref.read(carFiltersProvider.notifier)
                    ..clearAll()
                    ..toggleBodyType(type);
                  context.go(Routes.explore);
                },
              );
            },
          ),
        ),
      ),
    );
  }
}

class _BodyTypeCard extends StatelessWidget {
  const _BodyTypeCard({
    required this.icon,
    required this.label,
    required this.blurb,
    required this.count,
    required this.onTap,
  });

  final IconData icon;
  final String label;
  final String blurb;
  final int count;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    return Card(
      margin: EdgeInsets.zero,
      clipBehavior: Clip.antiAlias,
      child: InkWell(
        onTap: onTap,
        child: Padding(
          padding: const EdgeInsets.all(AppSpacing.s4),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Icon(icon, size: 28, color: AppColors.primary),
              const Spacer(),
              Text(label, style: AppTypography.title),
              const SizedBox(height: 2),
              Expanded(
                child: Text(
                  blurb,
                  style: AppTypography.caption.copyWith(
                    color: AppColors.textTertiary,
                  ),
                  maxLines: 2,
                  overflow: TextOverflow.ellipsis,
                ),
              ),
              Text(
                '$count ${count == 1 ? "model" : "models"}',
                style: AppTypography.caption.copyWith(
                  color: AppColors.primary,
                  fontWeight: FontWeight.w600,
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
