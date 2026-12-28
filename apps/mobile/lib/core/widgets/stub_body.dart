import 'package:material_ui/material_ui.dart';
import 'package:primedrive4u/app/theme/theme.dart';
import 'package:primedrive4u/core/widgets/gap.dart';

/// Placeholder body for a screen that is routed but not yet built.
///
/// Every stub names the screen ID and the document section that specifies
/// it, so the next person knows where to look.
class StubBody extends StatelessWidget {
  const StubBody({
    required this.screenId,
    required this.spec,
    this.note,
    super.key,
  });

  /// Mockup screen identifier, e.g. 'S-03'.
  final String screenId;

  /// Where this screen is specified, e.g. 'doc 01 FR-03, doc 04 S-03'.
  final String spec;

  final String? note;

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: AppSpacing.s9),
      child: Column(
        children: [
          Container(
            width: AppSizes.iconLg * 2,
            height: AppSizes.iconLg * 2,
            decoration: const BoxDecoration(
              color: AppColors.primaryMuted,
              borderRadius: AppRadius.brLg,
            ),
            child: const Icon(
              Icons.construction_rounded,
              color: AppColors.primary,
              size: AppSizes.iconLg,
            ),
          ),
          const Gap(AppSpacing.s4),
          Text(screenId, style: AppTypography.h3),
          const Gap(AppSpacing.s1),
          Text(spec, style: AppTypography.caption, textAlign: TextAlign.center),
          if (note != null) ...[
            const Gap(AppSpacing.s3),
            Text(
              note!,
              style: AppTypography.bodyM.copyWith(
                color: AppColors.textSecondary,
              ),
              textAlign: TextAlign.center,
            ),
          ],
        ],
      ),
    );
  }
}
