import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:material_ui/material_ui.dart';
import 'package:primedrive4u/app/router/routes.dart';
import 'package:primedrive4u/app/theme/theme.dart';
import 'package:primedrive4u/core/catalog/car.dart';
import 'package:primedrive4u/core/state/catalog_providers.dart';
import 'package:primedrive4u/core/state/filter_state.dart';
import 'package:primedrive4u/core/widgets/widgets.dart';

/// S-02 Explore Cars. Doc 01 FR-02 and FR-03.
class ExploreScreen extends ConsumerStatefulWidget {
  const ExploreScreen({super.key});

  @override
  ConsumerState<ExploreScreen> createState() => _ExploreScreenState();
}

class _ExploreScreenState extends ConsumerState<ExploreScreen> {
  final _controller = TextEditingController();

  @override
  void initState() {
    super.initState();
    _controller.text = ref.read(carFiltersProvider).query;
  }

  @override
  void dispose() {
    _controller.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final filters = ref.watch(carFiltersProvider);
    final cars = ref.watch(filteredCarsProvider);
    final saved = ref.watch(savedCarsProvider);
    final size = AppBreakpoints.of(context);
    final gutter = AppBreakpoints.gutter(size);
    final columns = AppBreakpoints.carGridColumns(size);

    return Scaffold(
      appBar: AppBar(
        title: const Text('Explore Cars'),
        actions: [
          IconButton(
            icon: const Icon(Icons.sort_rounded),
            tooltip: 'Sort',
            onPressed: _showSortSheet,
          ),
        ],
      ),
      body: SafeArea(
        top: false,
        child: ResponsiveBody.wide(
          child: Column(
            children: [
              Padding(
                padding: EdgeInsets.fromLTRB(
                  gutter,
                  AppSpacing.s3,
                  gutter,
                  AppSpacing.s2,
                ),
                child: Row(
                  children: [
                    Expanded(
                      child: AppSearchField(
                        controller: _controller,
                        onChanged: (v) =>
                            ref.read(carFiltersProvider.notifier).setQuery(v),
                      ),
                    ),
                    const SizedBox(width: AppSpacing.s2),
                    _FiltersButton(count: filters.activeCount),
                  ],
                ),
              ),
              _ActiveFilterBar(filters: filters),
              Expanded(
                child: cars.isEmpty
                    ? EmptyState(
                        icon: Icons.search_off_rounded,
                        title: 'No cars match these filters',
                        message:
                            'Try widening the price range or clearing a '
                            'filter to see more results.',
                        actionLabel: 'Clear filters',
                        onAction: () =>
                            ref.read(carFiltersProvider.notifier).clearAll(),
                      )
                    : _ResultList(
                        cars: cars,
                        saved: saved,
                        columns: columns,
                        gutter: gutter,
                      ),
              ),
            ],
          ),
        ),
      ),
    );
  }

  void _showSortSheet() {
    showModalBottomSheet<void>(
      context: context,
      builder: (context) => SafeArea(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            const Padding(
              padding: EdgeInsets.all(AppSpacing.s4),
              child: Text('Sort by', style: AppTypography.h3),
            ),
            Consumer(
              builder: (context, ref, _) => RadioGroup<CarSort>(
                groupValue: ref.watch(carFiltersProvider).sort,
                onChanged: (v) {
                  if (v != null) {
                    ref.read(carFiltersProvider.notifier).setSort(v);
                  }
                  Navigator.of(context).pop();
                },
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    for (final s in CarSort.values)
                      RadioListTile<CarSort>(
                        value: s,
                        title: Text(s.label, style: AppTypography.bodyM),
                      ),
                  ],
                ),
              ),
            ),
            const SizedBox(height: AppSpacing.s2),
          ],
        ),
      ),
    );
  }
}

class _ResultList extends ConsumerWidget {
  const _ResultList({
    required this.cars,
    required this.saved,
    required this.columns,
    required this.gutter,
  });

  final List<Car> cars;
  final Set<String> saved;
  final int columns;
  final double gutter;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final compare = ref.watch(compareProvider);

    Widget rowFor(Car car) => CarListRow(
      car: car,
      isSaved: saved.contains(car.slug),
      onSaveToggle: () => ref.read(savedCarsProvider.notifier).toggle(car.slug),
      onTap: () => context.push(Routes.carDetails(car.slug)),
      trailing: _CompareToggle(car: car, inCompare: compare.contains(car.slug)),
    );

    final padding = EdgeInsets.fromLTRB(
      gutter,
      AppSpacing.s1,
      gutter,
      AppSpacing.s8,
    );

    // One column on a phone; a grid of rows on wider layouts.
    if (columns == 1) {
      return ListView.builder(
        padding: padding,
        itemCount: cars.length,
        itemBuilder: (context, i) => rowFor(cars[i]),
      );
    }
    return GridView.builder(
      padding: padding,
      itemCount: cars.length,
      // Derived from the real available width. A screen-size column count
      // added a column the capped body had no room for, squeezing each row
      // to about 200dp and overflowing it.
      gridDelegate: const SliverGridDelegateWithMaxCrossAxisExtent(
        maxCrossAxisExtent: 460,
        crossAxisSpacing: AppSpacing.s3,
        // 196 - 12 card margin - 24 padding = 160dp for content, which needs
        // 146 at this width. The headroom absorbs a larger text scale.
        mainAxisExtent: 196,
      ),
      itemBuilder: (context, i) => rowFor(cars[i]),
    );
  }
}

class _CompareToggle extends ConsumerWidget {
  const _CompareToggle({required this.car, required this.inCompare});

  final Car car;
  final bool inCompare;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    return InkWell(
      onTap: () {
        final ok = ref.read(compareProvider.notifier).toggle(car.slug);
        if (!ok) {
          ScaffoldMessenger.of(context).showSnackBar(
            const SnackBar(
              content: Text('Compare holds four cars. Remove one first.'),
            ),
          );
        }
      },
      borderRadius: BorderRadius.circular(AppRadius.sm),
      child: Padding(
        padding: const EdgeInsets.symmetric(vertical: 4, horizontal: 2),
        child: Row(
          mainAxisSize: MainAxisSize.min,
          children: [
            Icon(
              inCompare
                  ? Icons.check_circle_rounded
                  : Icons.add_circle_outline_rounded,
              size: 15,
              color: inCompare ? AppColors.primary : AppColors.textTertiary,
            ),
            const SizedBox(width: 4),
            Flexible(
              child: Text(
                inCompare ? 'In compare' : 'Compare',
                style: AppTypography.caption.copyWith(
                  color: inCompare ? AppColors.primary : AppColors.textTertiary,
                ),
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
                softWrap: false,
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class _FiltersButton extends StatelessWidget {
  const _FiltersButton({required this.count});

  final int count;

  @override
  Widget build(BuildContext context) {
    return Semantics(
      button: true,
      label: count == 0 ? 'Filters' : 'Filters, $count active',
      excludeSemantics: true,
      child: SizedBox(
        height: AppSizes.searchField,
        child: OutlinedButton(
          onPressed: () => context.push(Routes.filtersFull),
          style: OutlinedButton.styleFrom(
            padding: const EdgeInsets.symmetric(horizontal: AppSpacing.s3),
          ),
          child: Row(
            mainAxisSize: MainAxisSize.min,
            children: [
              const Icon(Icons.tune_rounded, size: 18),
              if (count > 0) ...[
                const SizedBox(width: 6),
                Container(
                  padding: const EdgeInsets.symmetric(
                    horizontal: 6,
                    vertical: 1,
                  ),
                  decoration: BoxDecoration(
                    color: AppColors.primary,
                    borderRadius: BorderRadius.circular(AppRadius.full),
                  ),
                  child: Text(
                    '$count',
                    style: AppTypography.caption.copyWith(
                      color: AppColors.onPrimary,
                      fontWeight: FontWeight.w700,
                    ),
                  ),
                ),
              ],
            ],
          ),
        ),
      ),
    );
  }
}

/// Chips for the body-type shortcut, which is the one filter users reach for
/// most and so is surfaced outside the sheet.
class _ActiveFilterBar extends ConsumerWidget {
  const _ActiveFilterBar({required this.filters});

  final CarFilters filters;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final notifier = ref.read(carFiltersProvider.notifier);
    return FilterChipRow(
      height: 52,
      children: [
        for (final t in BodyType.values)
          AppFilterChip(
            label: t.label,
            selected: filters.bodyTypes.contains(t),
            onTap: () => notifier.toggleBodyType(t),
          ),
      ],
    );
  }
}
