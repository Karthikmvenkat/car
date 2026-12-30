import 'package:go_router/go_router.dart';
import 'package:material_ui/material_ui.dart';
import 'package:primedrive4u/app/router/routes.dart';
import 'package:primedrive4u/app/theme/theme.dart';

@immutable
class _Action {
  const _Action(this.icon, this.label, this.route);
  final IconData icon;
  final String label;
  final String route;
}

/// The four entry tiles under the search field, per doc 01 FR-01.3.
///
/// Outlined icons in the brand green on a white card, as the approved
/// mockup draws them - no tinted square behind the glyph.
///
/// Two of these labels promise more than the app has. 'Test Drive' and
/// 'Offers & Deals' both open the enquiry form, because there is no booking
/// or offers feature behind them yet; the labels come from the mockup, and
/// the destinations are the most honest ones available today.
class QuickActions extends StatelessWidget {
  const QuickActions({super.key});

  static const List<_Action> _actions = [
    _Action(Icons.directions_car_outlined, 'Book a Car', Routes.explore),
    _Action(Icons.event_available_outlined, 'Test Drive', Routes.contact),
    _Action(Icons.compare_arrows_rounded, 'Compare Cars', Routes.compare),
    _Action(Icons.local_offer_outlined, 'Offers & Deals', Routes.contact),
  ];

  @override
  Widget build(BuildContext context) {
    final size = AppBreakpoints.of(context);
    final gutter = AppBreakpoints.gutter(size);
    final columns = AppBreakpoints.quickActionColumns(size);

    return Padding(
      padding: EdgeInsets.symmetric(horizontal: gutter),
      child: GridView.builder(
        shrinkWrap: true,
        physics: const NeverScrollableScrollPhysics(),
        padding: EdgeInsets.zero,
        itemCount: _actions.length,
        gridDelegate: SliverGridDelegateWithFixedCrossAxisCount(
          crossAxisCount: columns,
          mainAxisSpacing: AppSpacing.s3,
          crossAxisSpacing: AppSpacing.s3,
          // A fixed extent, not a ratio: the ratio made the tile height
          // depend on the column width, so it fell short at some widths.
          mainAxisExtent: 104,
        ),
        itemBuilder: (context, i) {
          final a = _actions[i];
          return _Tile(action: a, onTap: () => context.go(a.route));
        },
      ),
    );
  }
}

class _Tile extends StatelessWidget {
  const _Tile({required this.action, required this.onTap});

  final _Action action;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    return Semantics(
      button: true,
      label: action.label,
      excludeSemantics: true,
      child: Material(
        color: AppColors.surface,
        borderRadius: BorderRadius.circular(AppRadius.md),
        child: InkWell(
          onTap: onTap,
          borderRadius: BorderRadius.circular(AppRadius.md),
          child: Container(
            decoration: BoxDecoration(
              borderRadius: BorderRadius.circular(AppRadius.md),
              border: Border.all(color: AppColors.border),
            ),
            // Horizontal padding is deliberately tight. At four across on
            // a 360dp phone each tile is about 73dp wide, and 8dp a side
            // left too little for a word like 'Compare', which Flutter
            // then broke mid-word.
            padding: const EdgeInsets.symmetric(
              horizontal: AppSpacing.s1,
              vertical: AppSpacing.s2,
            ),
            child: Column(
              mainAxisAlignment: MainAxisAlignment.center,
              children: [
                Icon(action.icon, size: 26, color: AppColors.primary),
                const SizedBox(height: AppSpacing.s2),
                Flexible(
                  child: Text(
                    action.label,
                    // 11dp, not caption's 12: the longest single word has
                    // to fit the tile on one line at any supported width.
                    style: AppTypography.caption.copyWith(
                      fontSize: 11,
                      height: 14 / 11,
                      color: AppColors.textPrimary,
                      fontWeight: FontWeight.w600,
                    ),
                    textAlign: TextAlign.center,
                    maxLines: 2,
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
