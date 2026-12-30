import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:material_ui/material_ui.dart';
import 'package:primedrive4u/app/router/routes.dart';
import 'package:primedrive4u/app/theme/theme.dart';
import 'package:primedrive4u/core/catalog/car.dart';
import 'package:primedrive4u/core/format/price_format.dart';
import 'package:primedrive4u/core/state/catalog_providers.dart';
import 'package:primedrive4u/core/widgets/widgets.dart';

/// S-06 Compare. Doc 01 FR-06.
///
/// Rows are aligned by spec key, not by position, so a car missing a spec
/// shows an em dash rather than shifting every value below it.
class CompareScreen extends ConsumerWidget {
  const CompareScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final cars = ref.watch(compareCarsProvider);

    return Scaffold(
      appBar: AppBar(
        title: const Text('Compare'),
        actions: [
          if (cars.isNotEmpty)
            TextButton(
              onPressed: () => ref.read(compareProvider.notifier).clear(),
              child: const Text('Clear'),
            ),
        ],
      ),
      body: SafeArea(
        top: false,
        child: cars.isEmpty
            ? EmptyState(
                icon: Icons.balance_rounded,
                title: 'Nothing to compare yet',
                message:
                    'Add two or more cars and their specifications line up '
                    'side by side, with the better figure highlighted.',
                actionLabel: 'Add cars',
                onAction: () => context.push(Routes.comparePickerFull),
              )
            : _Matrix(cars: cars),
      ),
      // Hidden once the tray is full. At four it could do nothing, and it
      // sat over the table hiding a row of figures to say so.
      floatingActionButton: cars.isEmpty || cars.length >= 4
          ? null
          : FloatingActionButton.extended(
              onPressed: () => context.push(Routes.comparePickerFull),
              icon: const Icon(Icons.add_rounded),
              label: Text('Add (${cars.length}/4)'),
            ),
    );
  }
}

class _Matrix extends ConsumerWidget {
  const _Matrix({required this.cars});

  final List<Car> cars;

  /// Union of every spec key present, in the order the first car lists them,
  /// then any key only later cars have.
  List<(String groupName, List<String> keys)> _keyPlan() {
    final plan = <String, List<String>>{};
    for (final car in cars) {
      for (final g in car.specGroups) {
        final keys = plan.putIfAbsent(g.name, () => <String>[]);
        for (final r in g.rows) {
          if (!keys.contains(r.key)) keys.add(r.key);
        }
      }
    }
    return plan.entries.map((e) => (e.key, e.value)).toList();
  }

  SpecRow? _rowFor(Car car, String key) {
    for (final g in car.specGroups) {
      for (final r in g.rows) {
        if (r.key == key) return r;
      }
    }
    return null;
  }

  /// Indices of the cars holding the best value for this key, or empty when
  /// the spec is not ranked or every car ties.
  Set<int> _winners(String key) {
    final rows = cars.map((c) => _rowFor(c, key)).toList();
    final first = rows.firstWhere((r) => r != null, orElse: () => null);
    if (first?.higherIsBetter == null) return {};
    final values = rows.map((r) => r?.numeric).toList();
    if (values.any((v) => v == null)) return {};
    final best = first!.higherIsBetter!
        ? values.cast<double>().reduce((a, b) => a > b ? a : b)
        : values.cast<double>().reduce((a, b) => a < b ? a : b);
    final winners = <int>{};
    for (var i = 0; i < values.length; i++) {
      if (values[i] == best) winners.add(i);
    }
    return winners.length == cars.length ? {} : winners;
  }

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final plan = _keyPlan();

    // The table divides the width it is given rather than claiming a fixed
    // one per car and scrolling sideways. Sideways scrolling took the spec
    // labels off the screen with the cars, so a reader comparing four cars
    // could see the figures or see what they were figures for, never both.
    return LayoutBuilder(
      builder: (context, constraints) {
        final total = constraints.maxWidth;
        // The label column gives up width as cars are added, down to a
        // floor: below about 76 the longer labels stop fitting two lines.
        final labelWidth = (total * 0.3).clamp(76.0, 132.0);
        final colWidth = (total - labelWidth) / cars.length;
        // Four cars on a small phone leaves each column near 70. The type
        // steps down there rather than ellipsising every figure.
        final dense = colWidth < 96;

        return ListView(
          padding: const EdgeInsets.only(bottom: 96),
          children: [
            _HeaderRow(
              cars: cars,
              labelWidth: labelWidth,
              colWidth: colWidth,
              dense: dense,
              onRemove: (slug) =>
                  ref.read(compareProvider.notifier).remove(slug),
            ),
            for (final (groupName, keys) in plan) ...[
              Container(
                width: double.infinity,
                color: AppColors.surface,
                padding: const EdgeInsets.symmetric(
                  horizontal: AppSpacing.s3,
                  vertical: AppSpacing.s2,
                ),
                child: Text(groupName, style: AppTypography.overline),
              ),
              for (final key in keys)
                _SpecRowView(
                  cars: cars,
                  specKey: key,
                  label: _labelFor(key),
                  rowFor: _rowFor,
                  winners: _winners(key),
                  labelWidth: labelWidth,
                  colWidth: colWidth,
                  dense: dense,
                ),
            ],
          ],
        );
      },
    );
  }

  String _labelFor(String key) {
    for (final car in cars) {
      final r = _rowFor(car, key);
      if (r != null) return r.label;
    }
    return key;
  }
}

class _HeaderRow extends StatelessWidget {
  const _HeaderRow({
    required this.cars,
    required this.labelWidth,
    required this.colWidth,
    required this.dense,
    required this.onRemove,
  });

  final List<Car> cars;
  final double labelWidth;
  final double colWidth;
  final bool dense;
  final ValueChanged<String> onRemove;

  @override
  Widget build(BuildContext context) {
    return Row(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        SizedBox(width: labelWidth),
        for (final car in cars)
          SizedBox(
            width: colWidth,
            child: Padding(
              padding: const EdgeInsets.all(AppSpacing.s2),
              child: Column(
                children: [
                  Stack(
                    children: [
                      CarPhoto(car: car, height: dense ? 46 : 64),
                      Positioned(
                        top: 0,
                        right: 0,
                        // Material + InkResponse rather than a bare
                        // GestureDetector, so the chip ripples inside its
                        // own circle when tapped.
                        child: Material(
                          color: AppColors.imageScrim,
                          shape: const CircleBorder(),
                          clipBehavior: Clip.antiAlias,
                          child: Semantics(
                            button: true,
                            label: 'Remove ${car.displayName}',
                            excludeSemantics: true,
                            child: InkResponse(
                              onTap: () => onRemove(car.slug),
                              radius: 18,
                              child: const Padding(
                                padding: EdgeInsets.all(6),
                                child: Icon(
                                  Icons.close_rounded,
                                  size: 14,
                                  color: Colors.white,
                                ),
                              ),
                            ),
                          ),
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: AppSpacing.s2),
                  Text(
                    car.displayName,
                    style: dense
                        ? AppTypography.label.copyWith(
                            fontSize: 11,
                            height: 1.2,
                          )
                        : AppTypography.label,
                    textAlign: TextAlign.center,
                    maxLines: 2,
                    overflow: TextOverflow.ellipsis,
                  ),
                  const SizedBox(height: 2),
                  Text(
                    PriceFormat.from(car.priceMinPaise),
                    textAlign: TextAlign.center,
                    style: AppTypography.caption.copyWith(
                      color: AppColors.primary,
                      fontWeight: FontWeight.w600,
                      fontSize: dense ? 10 : null,
                    ),
                  ),
                ],
              ),
            ),
          ),
      ],
    );
  }
}

class _SpecRowView extends StatelessWidget {
  const _SpecRowView({
    required this.cars,
    required this.specKey,
    required this.label,
    required this.rowFor,
    required this.winners,
    required this.labelWidth,
    required this.colWidth,
    required this.dense,
  });

  final List<Car> cars;
  final String specKey;
  final String label;
  final SpecRow? Function(Car, String) rowFor;
  final Set<int> winners;
  final double labelWidth;
  final double colWidth;
  final bool dense;

  @override
  Widget build(BuildContext context) {
    return Container(
      constraints: const BoxConstraints(minHeight: AppSizes.specRow),
      decoration: const BoxDecoration(
        border: Border(bottom: BorderSide(color: AppColors.border)),
      ),
      child: Row(
        children: [
          SizedBox(
            width: labelWidth,
            child: Padding(
              padding: EdgeInsets.symmetric(
                horizontal: dense ? AppSpacing.s2 : AppSpacing.s3,
                vertical: AppSpacing.s2,
              ),
              child: Text(
                label,
                style: AppTypography.caption.copyWith(
                  color: AppColors.textSecondary,
                  fontSize: dense ? 11 : null,
                  height: 1.25,
                ),
              ),
            ),
          ),
          for (final (i, car) in cars.indexed)
            SizedBox(
              width: colWidth,
              child: Container(
                alignment: Alignment.center,
                padding: EdgeInsets.symmetric(
                  horizontal: dense ? 4 : AppSpacing.s2,
                  vertical: AppSpacing.s2,
                ),
                color: winners.contains(i)
                    ? AppColors.primary.withValues(alpha: 0.12)
                    : null,
                child: Builder(
                  builder: (context) {
                    final r = rowFor(car, specKey);
                    final text = r == null
                        ? PriceFormat.absent
                        : (r.unit == null ? r.value : '${r.value} ${r.unit}');
                    return Text(
                      text,
                      textAlign: TextAlign.center,
                      style: AppTypography.specValue.copyWith(
                        color: winners.contains(i)
                            ? AppColors.primary
                            : AppColors.textPrimary,
                        // 11 rather than 12: at four cars a column is near
                        // 70 wide, and "Permanent" at 12 does not fit one,
                        // so Flutter broke the word itself rather than at
                        // the space.
                        fontSize: dense ? 11 : null,
                        height: 1.25,
                      ),
                    );
                  },
                ),
              ),
            ),
        ],
      ),
    );
  }
}
