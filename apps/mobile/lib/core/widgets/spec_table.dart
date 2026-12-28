import 'package:material_ui/material_ui.dart';
import 'package:primedrive4u/app/theme/theme.dart';
import 'package:primedrive4u/core/catalog/car.dart';

/// Label/value specification list, per doc 04 section 6.12.
///
/// Rows alternate surface tint so the eye tracks across a wide gap between
/// label and value without needing rules.
class SpecTable extends StatelessWidget {
  const SpecTable({required this.group, super.key});

  final SpecGroup group;

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        for (final (i, row) in group.rows.indexed)
          Container(
            constraints: const BoxConstraints(minHeight: AppSizes.specRow),
            padding: const EdgeInsets.symmetric(
              horizontal: AppSpacing.s3,
              vertical: AppSpacing.s2,
            ),
            color: i.isEven ? AppColors.surface : Colors.transparent,
            child: Row(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Expanded(
                  flex: 5,
                  child: Text(
                    row.label,
                    style: AppTypography.bodyM.copyWith(
                      color: AppColors.textSecondary,
                    ),
                  ),
                ),
                const SizedBox(width: AppSpacing.s3),
                Expanded(
                  flex: 4,
                  child: Text(
                    row.unit == null ? row.value : '${row.value} ${row.unit}',
                    style: AppTypography.specValue,
                    textAlign: TextAlign.right,
                  ),
                ),
              ],
            ),
          ),
      ],
    );
  }
}

/// Collapsible spec group, per doc 04 section 6.13.
class SpecAccordion extends StatefulWidget {
  const SpecAccordion({
    required this.group,
    this.initiallyExpanded = false,
    super.key,
  });

  final SpecGroup group;
  final bool initiallyExpanded;

  @override
  State<SpecAccordion> createState() => _SpecAccordionState();
}

class _SpecAccordionState extends State<SpecAccordion> {
  late bool _open = widget.initiallyExpanded;

  @override
  Widget build(BuildContext context) {
    return Card(
      margin: const EdgeInsets.only(bottom: AppSpacing.s3),
      clipBehavior: Clip.antiAlias,
      child: Column(
        children: [
          Semantics(
            button: true,
            expanded: _open,
            label: widget.group.name,
            excludeSemantics: true,
            child: InkWell(
              onTap: () => setState(() => _open = !_open),
              child: Container(
                height: AppSizes.accordionHeader,
                padding: const EdgeInsets.symmetric(horizontal: AppSpacing.s4),
                child: Row(
                  children: [
                    Expanded(
                      child: Text(
                        widget.group.name,
                        style: AppTypography.title,
                      ),
                    ),
                    AnimatedRotation(
                      turns: _open ? 0.5 : 0,
                      duration: AppMotion.fast,
                      child: const Icon(
                        Icons.keyboard_arrow_down_rounded,
                        color: AppColors.textSecondary,
                      ),
                    ),
                  ],
                ),
              ),
            ),
          ),
          AnimatedCrossFade(
            firstChild: const SizedBox(width: double.infinity),
            secondChild: Padding(
              padding: const EdgeInsets.only(bottom: AppSpacing.s2),
              child: SpecTable(group: widget.group),
            ),
            crossFadeState: _open
                ? CrossFadeState.showSecond
                : CrossFadeState.showFirst,
            duration: AppMotion.base,
            sizeCurve: AppMotion.baseCurve,
          ),
        ],
      ),
    );
  }
}
