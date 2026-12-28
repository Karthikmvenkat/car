import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:material_ui/material_ui.dart';
import 'package:primedrive4u/app/theme/theme.dart';
import 'package:primedrive4u/core/catalog/car.dart';
import 'package:primedrive4u/core/format/price_format.dart';
import 'package:primedrive4u/core/state/filter_state.dart';
import 'package:primedrive4u/core/widgets/widgets.dart';

/// S-03 Filters. Doc 01 FR-03.
///
/// Edits apply immediately so the result count in the footer stays live;
/// "Clear all" is the undo.
class FiltersScreen extends ConsumerWidget {
  const FiltersScreen({super.key});

  static const int _maxPriceLakh = 170;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final f = ref.watch(carFiltersProvider);
    final n = ref.read(carFiltersProvider.notifier);
    final results = ref.watch(filteredCarsProvider).length;
    final brands = ref.watch(brandsProvider);
    final gutter = AppBreakpoints.gutter(AppBreakpoints.of(context));

    final min = (f.minPricePaise ?? 0) / PriceFormat.paisePerLakh;
    final max =
        (f.maxPricePaise ?? _maxPriceLakh * PriceFormat.paisePerLakh) /
        PriceFormat.paisePerLakh;

    return Scaffold(
      appBar: AppBar(
        title: const Text('Filters'),
        actions: [
          TextButton(
            onPressed: f.activeCount == 0 ? null : n.clearAll,
            child: const Text('Clear all'),
          ),
        ],
      ),
      body: SafeArea(
        child: ResponsiveBody(
          child: ListView(
            padding: EdgeInsets.fromLTRB(gutter, AppSpacing.s2, gutter, 0),
            children: [
              _Group(
                title: 'Price range',
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      '${PriceFormat.lakh((min * PriceFormat.paisePerLakh).round())}'
                      '  to  '
                      '${PriceFormat.lakh((max * PriceFormat.paisePerLakh).round())}',
                      style: AppTypography.priceM,
                    ),
                    RangeSlider(
                      values: RangeValues(min, max),
                      max: _maxPriceLakh.toDouble(),
                      divisions: _maxPriceLakh,
                      labels: RangeLabels(
                        min.toStringAsFixed(0),
                        max.toStringAsFixed(0),
                      ),
                      onChanged: (v) => n.setPriceRange(
                        (v.start * PriceFormat.paisePerLakh).round(),
                        (v.end * PriceFormat.paisePerLakh).round(),
                      ),
                    ),
                  ],
                ),
              ),
              _Group(
                title: 'Body type',
                child: _Wrap(
                  children: [
                    for (final t in BodyType.values)
                      AppFilterChip(
                        label: t.label,
                        selected: f.bodyTypes.contains(t),
                        onTap: () => n.toggleBodyType(t),
                      ),
                  ],
                ),
              ),
              _Group(
                title: 'Fuel type',
                child: _Wrap(
                  children: [
                    for (final t in FuelType.values)
                      AppFilterChip(
                        label: t.label,
                        selected: f.fuelTypes.contains(t),
                        onTap: () => n.toggleFuel(t),
                      ),
                  ],
                ),
              ),
              _Group(
                title: 'Transmission',
                child: _Wrap(
                  children: [
                    for (final t in TransmissionType.values)
                      AppFilterChip(
                        label: t.label,
                        selected: f.transmissions.contains(t),
                        onTap: () => n.toggleTransmission(t),
                      ),
                  ],
                ),
              ),
              _Group(
                title: 'Seating',
                child: _Wrap(
                  children: [
                    for (final s in [4, 5, 7])
                      AppFilterChip(
                        label: '$s+ seats',
                        selected: f.minSeating == s,
                        onTap: () =>
                            n.setMinSeating(f.minSeating == s ? null : s),
                      ),
                  ],
                ),
              ),
              _Group(
                title: 'Brand',
                child: _Wrap(
                  children: [
                    for (final b in brands)
                      AppFilterChip(
                        label: b,
                        selected: f.brands.contains(b),
                        onTap: () => n.toggleBrand(b),
                      ),
                  ],
                ),
              ),
              const SizedBox(height: AppSpacing.s6),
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
              onPressed: results == 0
                  ? null
                  : () => Navigator.of(context).pop(),
              child: Text(
                results == 0
                    ? 'No cars match'
                    : 'Show $results ${results == 1 ? "car" : "cars"}',
              ),
            ),
          ),
        ),
      ),
    );
  }
}

class _Group extends StatelessWidget {
  const _Group({required this.title, required this.child});

  final String title;
  final Widget child;

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.only(bottom: AppSpacing.s5),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Padding(
            padding: const EdgeInsets.only(
              top: AppSpacing.s3,
              bottom: AppSpacing.s3,
            ),
            child: Text(title, style: AppTypography.title),
          ),
          child,
        ],
      ),
    );
  }
}

class _Wrap extends StatelessWidget {
  const _Wrap({required this.children});

  final List<Widget> children;

  @override
  Widget build(BuildContext context) => Wrap(
    spacing: AppSpacing.s2,
    runSpacing: AppSpacing.s2,
    children: children,
  );
}
