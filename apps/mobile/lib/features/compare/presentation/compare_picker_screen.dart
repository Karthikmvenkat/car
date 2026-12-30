import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:material_ui/material_ui.dart';
import 'package:primedrive4u/app/theme/theme.dart';
import 'package:primedrive4u/core/state/catalog_providers.dart';
import 'package:primedrive4u/core/widgets/widgets.dart';

/// S-07 Compare picker. Doc 01 FR-06.2.
class ComparePickerScreen extends ConsumerStatefulWidget {
  const ComparePickerScreen({super.key});

  @override
  ConsumerState<ComparePickerScreen> createState() => _PickerState();
}

class _PickerState extends ConsumerState<ComparePickerScreen> {
  final _controller = TextEditingController();
  String _query = '';

  @override
  void dispose() {
    _controller.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final all = ref.watch(carsProvider);
    final selected = ref.watch(compareProvider);
    final gutter = AppBreakpoints.gutter(AppBreakpoints.of(context));
    final q = _query.trim().toLowerCase();
    final cars = q.isEmpty
        ? all
        : all.where((c) => c.displayName.toLowerCase().contains(q)).toList();

    return Scaffold(
      appBar: AppBar(title: Text('Add to compare (${selected.length}/4)')),
      body: SafeArea(
        child: ResponsiveBody(
          child: Column(
            children: [
              Padding(
                padding: EdgeInsets.fromLTRB(
                  gutter,
                  AppSpacing.s3,
                  gutter,
                  AppSpacing.s2,
                ),
                child: AppSearchField(
                  controller: _controller,
                  hintText: 'Search cars',
                  onChanged: (v) => setState(() => _query = v),
                ),
              ),
              Expanded(
                child: cars.isEmpty
                    ? const EmptyState(
                        icon: Icons.search_off_rounded,
                        title: 'No cars found',
                        message: 'Try a different brand or model name.',
                      )
                    : ListView.builder(
                        padding: EdgeInsets.fromLTRB(
                          gutter,
                          0,
                          gutter,
                          AppSpacing.s8,
                        ),
                        itemCount: cars.length,
                        itemBuilder: (context, i) {
                          final car = cars[i];
                          final isIn = selected.contains(car.slug);
                          return CarListRow(
                            car: car,
                            onTap: () {
                              final ok = ref
                                  .read(compareProvider.notifier)
                                  .toggle(car.slug);
                              if (!ok) {
                                ScaffoldMessenger.of(context).showSnackBar(
                                  const SnackBar(
                                    content: Text(
                                      'Compare holds four cars. '
                                      'Remove one first.',
                                    ),
                                  ),
                                );
                              }
                            },
                            trailing: Row(
                              mainAxisSize: MainAxisSize.min,
                              children: [
                                Icon(
                                  isIn
                                      ? Icons.check_circle_rounded
                                      : Icons.add_circle_outline_rounded,
                                  size: 15,
                                  color: isIn
                                      ? AppColors.primary
                                      : AppColors.textTertiary,
                                ),
                                const SizedBox(width: 4),
                                Text(
                                  isIn ? 'Added' : 'Add',
                                  style: AppTypography.caption.copyWith(
                                    color: isIn
                                        ? AppColors.primary
                                        : AppColors.textTertiary,
                                  ),
                                ),
                              ],
                            ),
                          );
                        },
                      ),
              ),
            ],
          ),
        ),
      ),
      bottomNavigationBar: SafeArea(
        child: Padding(
          padding: const EdgeInsets.all(AppSpacing.s4),
          child: SizedBox(
            height: AppSizes.buttonForm,
            child: FilledButton(
              onPressed: selected.length < 2
                  ? null
                  : () => Navigator.of(context).pop(),
              child: Text(
                selected.length < 2
                    ? 'Pick at least two cars'
                    : 'Compare ${selected.length} cars',
              ),
            ),
          ),
        ),
      ),
    );
  }
}
