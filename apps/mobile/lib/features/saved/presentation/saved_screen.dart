import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:material_ui/material_ui.dart';
import 'package:primedrive4u/app/router/routes.dart';
import 'package:primedrive4u/app/theme/theme.dart';
import 'package:primedrive4u/core/state/catalog_providers.dart';
import 'package:primedrive4u/core/widgets/widgets.dart';

/// S-10 Saved cars. Doc 01 FR-10.
class SavedScreen extends ConsumerWidget {
  const SavedScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final slugs = ref.watch(savedCarsProvider);
    final all = ref.watch(carsProvider);
    final cars = all.where((c) => slugs.contains(c.slug)).toList();
    final gutter = AppBreakpoints.gutter(AppBreakpoints.of(context));

    return Scaffold(
      appBar: AppBar(
        title: Text(cars.isEmpty ? 'Saved' : 'Saved (${cars.length})'),
      ),
      body: SafeArea(
        top: false,
        child: ResponsiveBody.wide(
          child: cars.isEmpty
              ? EmptyState(
                  icon: Icons.favorite_border_rounded,
                  title: 'No saved cars yet',
                  message:
                      'Tap the heart on any car and it is kept here, ready '
                      'to compare or revisit.',
                  actionLabel: 'Explore cars',
                  onAction: () => context.go(Routes.explore),
                )
              : AppRefresh(
                  child: ListView.builder(
                    padding: EdgeInsets.fromLTRB(
                      gutter,
                      AppSpacing.s4,
                      gutter,
                      AppSpacing.s8,
                    ),
                    itemCount: cars.length,
                    itemBuilder: (context, i) {
                      final car = cars[i];
                      return Dismissible(
                        key: ValueKey(car.slug),
                        direction: DismissDirection.endToStart,
                        background: Container(
                          alignment: Alignment.centerRight,
                          margin: const EdgeInsets.only(bottom: AppSpacing.s3),
                          padding: const EdgeInsets.only(right: AppSpacing.s5),
                          decoration: BoxDecoration(
                            color: AppColors.accentText.withValues(alpha: 0.18),
                            borderRadius: BorderRadius.circular(AppRadius.lg),
                          ),
                          child: const Icon(
                            Icons.delete_outline_rounded,
                            color: AppColors.accentText,
                          ),
                        ),
                        onDismissed: (_) {
                          ref.read(savedCarsProvider.notifier).toggle(car.slug);
                          ScaffoldMessenger.of(context).showSnackBar(
                            SnackBar(
                              content: Text('${car.displayName} removed'),
                              action: SnackBarAction(
                                label: 'Undo',
                                onPressed: () => ref
                                    .read(savedCarsProvider.notifier)
                                    .toggle(car.slug),
                              ),
                            ),
                          );
                        },
                        child: CarListRow(
                          car: car,
                          isSaved: true,
                          onSaveToggle: () => ref
                              .read(savedCarsProvider.notifier)
                              .toggle(car.slug),
                          onTap: () =>
                              context.push(Routes.carDetails(car.slug)),
                        ),
                      );
                    },
                  ),
                ),
        ),
      ),
    );
  }
}
