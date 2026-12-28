import 'package:material_ui/material_ui.dart';
import 'package:primedrive4u/app/theme/theme.dart';
import 'package:primedrive4u/core/catalog/car.dart';

/// Stand-in for car photography.
///
/// Doc 01 risk R2: manufacturer imagery is not cleared yet. Rather than ship
/// broken image slots, this paints a car silhouette on the model's accent
/// colour at the exact final geometry, so layout and spacing are real even
/// though the photograph is not.
///
/// When imagery lands this becomes a `CachedNetworkImage` with this widget as
/// the placeholder, and no call site changes.
class CarPhoto extends StatelessWidget {
  const CarPhoto({
    required this.car,
    this.height,
    this.borderRadius,
    this.showGlow = true,
    super.key,
  });

  final Car car;
  final double? height;
  final BorderRadius? borderRadius;

  /// The radial lift behind the car in the mockup's hero and cards.
  final bool showGlow;

  @override
  Widget build(BuildContext context) {
    final radius = borderRadius ?? BorderRadius.circular(AppRadius.lg);
    return ClipRRect(
      borderRadius: radius,
      child: SizedBox(
        height: height,
        width: double.infinity,
        child: ColoredBox(
          color: AppColors.surfaceAlt,
          child: Stack(
            fit: StackFit.expand,
            children: [
              if (showGlow)
                DecoratedBox(
                  decoration: BoxDecoration(
                    gradient: RadialGradient(
                      center: const Alignment(0, 0.35),
                      radius: 0.9,
                      colors: [
                        car.accent.withValues(alpha: 0.28),
                        AppColors.surfaceAlt.withValues(alpha: 0),
                      ],
                    ),
                  ),
                ),
              Center(
                child: Padding(
                  padding: const EdgeInsets.all(AppSpacing.s3),
                  child: FittedBox(
                    child: Icon(
                      car.isElectrified
                          ? Icons.electric_car_rounded
                          : Icons.directions_car_rounded,
                      color: car.accent,
                      size: 64,
                    ),
                  ),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
