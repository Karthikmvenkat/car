import 'package:material_ui/material_ui.dart';
import 'package:primedrive4u/app/theme/theme.dart';

enum BadgeTone { neutral, primary, accent, info }

/// Small status pill, per doc 04 section 6.10.
///
/// [BadgeTone.accent] uses the brand red, which measures 4.4:1 on black and
/// therefore only carries large bold text. The label is 11sp semibold on a
/// tinted surface rather than on black, which clears AA.
class AppBadge extends StatelessWidget {
  const AppBadge(this.label, {this.tone = BadgeTone.neutral, super.key});

  final String label;
  final BadgeTone tone;

  Color get _fg => switch (tone) {
    BadgeTone.neutral => AppColors.textSecondary,
    BadgeTone.primary => AppColors.primary,
    BadgeTone.accent => AppColors.accentText,
    BadgeTone.info => AppColors.info,
  };

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
      decoration: BoxDecoration(
        color: _fg.withValues(alpha: 0.14),
        borderRadius: BorderRadius.circular(AppRadius.full),
      ),
      child: Text(
        label,
        style: AppTypography.caption.copyWith(
          color: _fg,
          fontWeight: FontWeight.w600,
          height: 1.2,
        ),
      ),
    );
  }
}
