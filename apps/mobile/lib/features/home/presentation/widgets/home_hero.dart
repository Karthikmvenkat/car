import 'package:go_router/go_router.dart';
import 'package:material_ui/material_ui.dart';
import 'package:primedrive4u/app/router/routes.dart';
import 'package:primedrive4u/app/theme/theme.dart';

/// The S-01 hero, per doc 04 section 7.1.
///
/// The banner height is a floor, not a fixed size: the content column is the
/// Stack's only unpositioned child, so the banner grows if the headline wraps
/// further at a large text scale. A fixed height overflowed at the default
/// scale, which failed every widget test that pumped Home.
///
/// "Next Car" is the only coloured run in the headline, written as one
/// TextSpan so it wraps as a single paragraph.
class HomeHero extends StatelessWidget {
  const HomeHero({super.key});

  @override
  Widget build(BuildContext context) {
    final size = AppBreakpoints.of(context);
    final minHeight = AppBreakpoints.heroHeight(size);
    final headlineSize = size.isCompact ? 26.0 : 32.0;

    return Padding(
      padding: EdgeInsets.symmetric(
        horizontal: AppBreakpoints.gutter(size),
        vertical: AppSpacing.s2,
      ),
      child: ClipRRect(
        borderRadius: BorderRadius.circular(AppRadius.xl),
        child: ConstrainedBox(
          constraints: BoxConstraints(minHeight: minHeight),
          child: Stack(
            children: [
              const Positioned.fill(
                child: DecoratedBox(
                  decoration: BoxDecoration(
                    gradient: LinearGradient(
                      begin: Alignment.topLeft,
                      end: Alignment.bottomRight,
                      colors: [AppColors.surface, AppColors.bgElevated],
                    ),
                  ),
                ),
              ),
              // Diagonal sweep and car silhouette from the mockup. Decoration
              // only, so the 4.4:1 brand red is acceptable here.
              Positioned(
                right: -minHeight * 0.35,
                top: -minHeight * 0.2,
                child: Transform.rotate(
                  angle: -0.5,
                  child: Container(
                    width: minHeight * 0.5,
                    height: minHeight * 1.8,
                    decoration: BoxDecoration(
                      gradient: LinearGradient(
                        begin: Alignment.topCenter,
                        end: Alignment.bottomCenter,
                        colors: [
                          AppColors.accent.withValues(alpha: 0.55),
                          AppColors.accent.withValues(alpha: 0.05),
                        ],
                      ),
                    ),
                  ),
                ),
              ),
              Positioned(
                right: -16,
                bottom: -8,
                child: Icon(
                  Icons.directions_car_rounded,
                  size: minHeight * 0.66,
                  color: AppColors.accent.withValues(alpha: 0.85),
                ),
              ),
              Padding(
                padding: const EdgeInsets.all(AppSpacing.s5),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  mainAxisAlignment: MainAxisAlignment.center,
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    ConstrainedBox(
                      constraints: const BoxConstraints(maxWidth: 250),
                      child: Text.rich(
                        TextSpan(
                          style: AppTypography.displayL.copyWith(
                            fontSize: headlineSize,
                            height: 1.18,
                          ),
                          children: [
                            const TextSpan(text: 'Find, Compare &\n'),
                            const TextSpan(text: 'Discover Your '),
                            TextSpan(
                              text: 'Next Car',
                              style: AppTypography.displayL.copyWith(
                                fontSize: headlineSize,
                                height: 1.18,
                                color: AppColors.primary,
                              ),
                            ),
                          ],
                        ),
                        semanticsLabel:
                            'Find, compare and discover your next car',
                      ),
                    ),
                    const SizedBox(height: AppSpacing.s2),
                    ConstrainedBox(
                      constraints: const BoxConstraints(maxWidth: 230),
                      child: Text(
                        'Explore the latest cars and compare prices.',
                        style: AppTypography.bodyM.copyWith(
                          color: AppColors.textSecondary,
                        ),
                        maxLines: 2,
                        overflow: TextOverflow.ellipsis,
                      ),
                    ),
                    const SizedBox(height: AppSpacing.s4),
                    FilledButton(
                      onPressed: () => context.go(Routes.explore),
                      child: const Row(
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          Text('Explore Cars'),
                          SizedBox(width: 6),
                          Icon(Icons.arrow_forward_rounded, size: 16),
                        ],
                      ),
                    ),
                  ],
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
