import 'package:go_router/go_router.dart';
import 'package:material_ui/material_ui.dart';
import 'package:primedrive4u/app/router/routes.dart';
import 'package:primedrive4u/app/theme/theme.dart';

/// The S-01 hero, per doc 04 section 7.1.
///
/// "Next Car" is the only coloured run in the headline; it uses a single
/// [TextSpan] rather than two Texts so it wraps as one paragraph at large
/// text scales.
class HomeHero extends StatelessWidget {
  const HomeHero({super.key});

  @override
  Widget build(BuildContext context) {
    final size = AppBreakpoints.of(context);
    final height = AppBreakpoints.heroHeight(size);

    return Padding(
      padding: EdgeInsets.fromLTRB(
        AppBreakpoints.gutter(size),
        AppSpacing.s2,
        AppBreakpoints.gutter(size),
        AppSpacing.s2,
      ),
      child: ClipRRect(
        borderRadius: BorderRadius.circular(AppRadius.xl),
        child: SizedBox(
          height: height,
          child: Stack(
            fit: StackFit.expand,
            children: [
              const DecoratedBox(
                decoration: BoxDecoration(
                  gradient: LinearGradient(
                    begin: Alignment.topLeft,
                    end: Alignment.bottomRight,
                    colors: [AppColors.surface, AppColors.bgElevated],
                  ),
                ),
              ),
              // The diagonal red sweep from the mockup. Decoration only, so
              // the 4.4:1 brand red is fine here.
              Positioned(
                right: -height * 0.35,
                top: -height * 0.2,
                child: Transform.rotate(
                  angle: -0.5,
                  child: Container(
                    width: height * 0.5,
                    height: height * 1.8,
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
                child: Opacity(
                  opacity: 0.9,
                  child: Icon(
                    Icons.directions_car_rounded,
                    size: height * 0.72,
                    color: AppColors.accent.withValues(alpha: 0.85),
                  ),
                ),
              ),
              Padding(
                padding: const EdgeInsets.all(AppSpacing.s5),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  mainAxisAlignment: MainAxisAlignment.center,
                  children: [
                    ConstrainedBox(
                      constraints: const BoxConstraints(maxWidth: 260),
                      child: Text.rich(
                        TextSpan(
                          style: AppTypography.displayL,
                          children: [
                            const TextSpan(text: 'Find, Compare &\n'),
                            const TextSpan(text: 'Discover Your '),
                            TextSpan(
                              text: 'Next Car',
                              style: AppTypography.displayL.copyWith(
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
                      constraints: const BoxConstraints(maxWidth: 240),
                      child: Text(
                        'Explore the latest cars, compare prices and more.',
                        style: AppTypography.bodyM.copyWith(
                          color: AppColors.textSecondary,
                        ),
                      ),
                    ),
                    const SizedBox(height: AppSpacing.s5),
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
