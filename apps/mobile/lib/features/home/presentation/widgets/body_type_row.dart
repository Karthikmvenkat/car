import 'package:material_ui/material_ui.dart';
import 'package:primedrive4u/app/theme/theme.dart';
import 'package:primedrive4u/core/catalog/car.dart';
import 'package:primedrive4u/core/widgets/car_photo.dart';

/// 'Browse by Body Type': a scrolling row of shapes, each one a real car
/// from the catalog rather than a drawn silhouette.
///
/// The mockup shows one card outlined in green. That outline means a
/// selection, and there is nothing on Home for a selection to persist in -
/// tapping leaves for Explore with the filter applied. So every card is
/// drawn the same and the only highlight is the ripple under a finger.
class BodyTypeRow extends StatelessWidget {
  const BodyTypeRow({required this.cars, required this.onSelect, super.key});

  final List<Car> cars;
  final void Function(BodyType) onSelect;

  @override
  Widget build(BuildContext context) {
    final gutter = AppBreakpoints.gutter(AppBreakpoints.of(context));

    // Only the types the catalog can actually show a car for.
    final types = <BodyType, Car>{};
    for (final car in cars) {
      types.putIfAbsent(car.bodyType, () => car);
    }
    if (types.isEmpty) return const SizedBox.shrink();

    final entries = types.entries.toList();

    return SizedBox(
      height: 112,
      child: ListView.separated(
        scrollDirection: Axis.horizontal,
        padding: EdgeInsets.symmetric(horizontal: gutter),
        itemCount: entries.length,
        separatorBuilder: (_, _) => const SizedBox(width: AppSpacing.s3),
        itemBuilder: (context, i) {
          final entry = entries[i];
          return _BodyTypeCard(
            type: entry.key,
            example: entry.value,
            onTap: () => onSelect(entry.key),
          );
        },
      ),
    );
  }
}

class _BodyTypeCard extends StatelessWidget {
  const _BodyTypeCard({
    required this.type,
    required this.example,
    required this.onTap,
  });

  final BodyType type;
  final Car example;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    return Semantics(
      button: true,
      label: '${type.label}, for example the ${example.displayName}',
      excludeSemantics: true,
      child: Material(
        color: AppColors.surface,
        borderRadius: BorderRadius.circular(AppRadius.md),
        clipBehavior: Clip.antiAlias,
        child: InkWell(
          onTap: onTap,
          child: Container(
            width: 112,
            decoration: BoxDecoration(
              borderRadius: BorderRadius.circular(AppRadius.md),
              border: Border.all(color: AppColors.border),
            ),
            padding: const EdgeInsets.all(AppSpacing.s2),
            child: Column(
              children: [
                CarPhoto(
                  car: example,
                  height: 58,
                  showGlow: false,
                  borderRadius: BorderRadius.circular(AppRadius.xs),
                ),
                const SizedBox(height: AppSpacing.s2),
                Flexible(
                  child: Text(
                    type.label,
                    style: AppTypography.label.copyWith(
                      color: AppColors.textPrimary,
                      fontWeight: FontWeight.w600,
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
    );
  }
}
