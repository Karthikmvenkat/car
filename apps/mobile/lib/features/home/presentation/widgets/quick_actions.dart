import 'package:material_ui/material_ui.dart';
import 'package:primedrive4u/app/theme/theme.dart';
import 'package:primedrive4u/core/haptics/app_haptics.dart';

/// The four shortcuts under the hero.
///
/// A scrolling row of pills, as the mockup draws them, rather than a grid.
/// The fourth deliberately shows a sliver of itself at the right edge on a
/// phone: that overhang is the only honest signal that the row moves.
class QuickActions extends StatelessWidget {
  const QuickActions({required this.actions, super.key});

  final List<QuickAction> actions;

  @override
  Widget build(BuildContext context) {
    return SizedBox(
      height: 62,
      child: ListView.separated(
        scrollDirection: Axis.horizontal,
        padding: const EdgeInsets.symmetric(horizontal: AppSpacing.s4),
        itemCount: actions.length,
        separatorBuilder: (_, _) => const SizedBox(width: AppSpacing.s3),
        itemBuilder: (context, i) => _Pill(action: actions[i]),
      ),
    );
  }
}

/// One shortcut.
class QuickAction {
  const QuickAction({
    required this.label,
    required this.icon,
    required this.onTap,
  });

  /// Shown on two lines, as the mockup sets it.
  final String label;
  final IconData icon;
  final VoidCallback onTap;
}

class _Pill extends StatelessWidget {
  const _Pill({required this.action});

  final QuickAction action;

  @override
  Widget build(BuildContext context) {
    return Material(
      color: AppColors.surface,
      borderRadius: BorderRadius.circular(AppRadius.lg),
      clipBehavior: Clip.antiAlias,
      child: InkWell(
        onTap: () {
          AppHaptics.selection();
          action.onTap();
        },
        child: Ink(
          decoration: BoxDecoration(
            borderRadius: BorderRadius.circular(AppRadius.lg),
            border: Border.all(color: AppColors.border),
          ),
          child: Padding(
            padding: const EdgeInsets.symmetric(
              horizontal: AppSpacing.s4,
              vertical: AppSpacing.s2,
            ),
            child: Row(
              mainAxisSize: MainAxisSize.min,
              children: [
                Icon(action.icon, size: 26, color: AppColors.primary),
                const SizedBox(width: AppSpacing.s3),
                ConstrainedBox(
                  // Two words stack; one long word still gets a line of its
                  // own rather than squeezing the icon.
                  constraints: const BoxConstraints(maxWidth: 76),
                  child: Text(
                    action.label,
                    style: AppTypography.label.copyWith(
                      color: AppColors.textPrimary,
                      height: 1.2,
                    ),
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
