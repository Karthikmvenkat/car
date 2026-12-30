import 'package:material_ui/material_ui.dart';
import 'package:primedrive4u/app/theme/theme.dart';

/// Section title with an optional trailing action, per doc 04 section 6.4.
///
/// The three leading slashes are the logo's own mark. They carry no
/// meaning, so they are hidden from assistive technology rather than read
/// out before every heading.
class SectionHeader extends StatelessWidget {
  const SectionHeader({
    required this.title,
    this.actionLabel,
    this.onAction,
    this.showMark = true,
    this.padding = const EdgeInsets.fromLTRB(
      AppSpacing.s4,
      AppSpacing.s6,
      AppSpacing.s4,
      AppSpacing.s3,
    ),
    super.key,
  });

  final String title;
  final String? actionLabel;
  final VoidCallback? onAction;

  /// Draw the brand slashes before the title.
  final bool showMark;
  final EdgeInsets padding;

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: padding,
      child: Row(
        children: [
          if (showMark) ...[
            const _SlashMark(),
            const SizedBox(width: AppSpacing.s3),
          ],
          Expanded(
            child: Text(title, style: AppTypography.h2, semanticsLabel: title),
          ),
          if (actionLabel != null && onAction != null)
            // A 44dp-tall tap target without letting the chrome grow the row.
            InkWell(
              onTap: onAction,
              borderRadius: BorderRadius.circular(AppRadius.sm),
              child: Padding(
                padding: const EdgeInsets.symmetric(
                  horizontal: AppSpacing.s2,
                  vertical: AppSpacing.s2,
                ),
                child: Row(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Text(
                      actionLabel!,
                      style: AppTypography.label.copyWith(
                        color: AppColors.primary,
                      ),
                    ),
                    const SizedBox(width: 2),
                    const Icon(
                      Icons.arrow_forward_rounded,
                      size: 14,
                      color: AppColors.primary,
                    ),
                  ],
                ),
              ),
            ),
        ],
      ),
    );
  }
}

/// The logo's three slashes, drawn rather than imported so they take the
/// theme's lime and scale with the heading instead of being a fixed bitmap.
class _SlashMark extends StatelessWidget {
  const _SlashMark();

  @override
  Widget build(BuildContext context) {
    return ExcludeSemantics(
      child: Transform(
        transform: Matrix4.skewX(-0.38),
        alignment: Alignment.center,
        child: Row(
          mainAxisSize: MainAxisSize.min,
          children: [
            for (var i = 0; i < 3; i++) ...[
              if (i > 0) const SizedBox(width: 3),
              Container(
                width: 4,
                height: 20,
                decoration: BoxDecoration(
                  color: AppColors.lime,
                  borderRadius: BorderRadius.circular(1),
                ),
              ),
            ],
          ],
        ),
      ),
    );
  }
}
