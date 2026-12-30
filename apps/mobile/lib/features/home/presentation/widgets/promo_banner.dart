import 'package:material_ui/material_ui.dart';
import 'package:primedrive4u/app/theme/theme.dart';
import 'package:primedrive4u/core/haptics/app_haptics.dart';

/// The wide banners between Home's rows.
///
/// One widget serves both: the deep-green Demo Cars panel and the
/// photographic EV & Hybrid one. They differ only in whether an image is
/// given, which keeps their type, spacing and tap target identical.
class PromoBanner extends StatelessWidget {
  const PromoBanner({
    required this.lead,
    required this.highlight,
    required this.body,
    required this.cta,
    required this.onTap,
    this.image,
    super.key,
  });

  /// The heading, split so the second half can take the brand lime.
  final String lead;
  final String highlight;

  final String body;
  final String cta;
  final VoidCallback onTap;

  /// Backdrop. Without one the banner falls back to the brand gradient.
  final String? image;

  @override
  Widget build(BuildContext context) {
    final image = this.image;

    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: AppSpacing.homeGutter),
      child: Material(
        borderRadius: BorderRadius.circular(AppRadius.xl),
        clipBehavior: Clip.antiAlias,
        color: AppColors.brandDark,
        child: InkWell(
          onTap: () {
            AppHaptics.selection();
            onTap();
          },
          // The banner takes its height from its own text rather than
          // being told one. A fixed box made the two Flexible children
          // split the slack evenly, so the heading was capped below the
          // two lines it needs and lost its second line. Sizing to the
          // content also means a raised text scale grows the banner
          // instead of clipping it.
          child: ConstrainedBox(
            constraints: const BoxConstraints(minHeight: 112),
            child: Stack(
              children: [
                if (image != null)
                  Positioned.fill(
                    child: Image.asset(
                      image,
                      fit: BoxFit.cover,
                      alignment: Alignment.centerRight,
                      excludeFromSemantics: true,
                      errorBuilder: (_, _, _) => const _BrandWash(),
                    ),
                  )
                else
                  const Positioned.fill(child: _BrandWash()),
                const Positioned.fill(
                  child: DecoratedBox(
                    decoration: BoxDecoration(
                      gradient: LinearGradient(
                        // Clears fully by 70% so the photograph is
                        // actually visible on the right. At 0x1A the wash
                        // never let go and the banner read as flat green.
                        colors: [Color(0xF00B2E1A), Color(0x000B2E1A)],
                        stops: [0.1, 0.7],
                      ),
                    ),
                  ),
                ),
                Padding(
                  padding: const EdgeInsets.all(AppSpacing.s3),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      Text.rich(
                        TextSpan(
                          children: [
                            TextSpan(text: '$lead\n'),
                            TextSpan(
                              text: highlight,
                              style: const TextStyle(color: AppColors.lime),
                            ),
                          ],
                        ),
                        style: AppTypography.h2.copyWith(
                          color: AppColors.textOnDark,
                          fontSize: 19,
                          height: 1.15,
                        ),
                        semanticsLabel: '$lead $highlight',
                      ),
                      const SizedBox(height: AppSpacing.s1),
                      ConstrainedBox(
                        constraints: const BoxConstraints(maxWidth: 170),
                        child: Text(
                          body,
                          style: AppTypography.caption.copyWith(
                            color: AppColors.textOnDarkMuted,
                          ),
                        ),
                      ),
                      const SizedBox(height: AppSpacing.s2),
                      // Not a button: the whole banner is the tap target,
                      // and a real button inside it would give the same
                      // destination two names in the semantics tree.
                      ExcludeSemantics(
                        child: DecoratedBox(
                          decoration: const ShapeDecoration(
                            color: AppColors.primary,
                            shape: StadiumBorder(),
                          ),
                          child: Padding(
                            padding: const EdgeInsets.symmetric(
                              horizontal: AppSpacing.s3,
                              vertical: 6,
                            ),
                            child: Row(
                              mainAxisSize: MainAxisSize.min,
                              children: [
                                Text(
                                  cta,
                                  style: AppTypography.label.copyWith(
                                    color: AppColors.onPrimary,
                                  ),
                                ),
                                const SizedBox(width: AppSpacing.s2),
                                const Icon(
                                  Icons.arrow_forward_rounded,
                                  size: 15,
                                  color: AppColors.onPrimary,
                                ),
                              ],
                            ),
                          ),
                        ),
                      ),
                    ],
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

/// The fallback backdrop: the brand green lifted on the right, where the
/// photograph would otherwise sit.
class _BrandWash extends StatelessWidget {
  const _BrandWash();

  @override
  Widget build(BuildContext context) {
    return const DecoratedBox(
      decoration: BoxDecoration(
        gradient: LinearGradient(
          colors: [AppColors.brandDark, Color(0xFF1C7A3F)],
        ),
      ),
    );
  }
}
