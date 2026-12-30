import 'package:material_ui/material_ui.dart';
import 'package:primedrive4u/app/theme/theme.dart';
import 'package:primedrive4u/core/catalog/car.dart';
import 'package:primedrive4u/core/widgets/shimmer.dart';

/// A car photograph, with the painted stand-in as its fallback.
///
/// Most models in the sample catalog now have real photography (see
/// `car_media.dart`). Where a model has none, or the fetch fails, or the
/// image is still in flight, this paints the silhouette the app used to show
/// everywhere, at the exact same geometry - so a missing photo never changes
/// the layout.
///
/// [image] overrides the car's hero shot; the gallery passes the frame the
/// user has swiped to.
class CarPhoto extends StatelessWidget {
  const CarPhoto({
    required this.car,
    this.image,
    this.height,
    this.borderRadius,
    this.showGlow = true,
    super.key,
  });

  final Car car;

  /// The frame to show. Defaults to [Car.heroImage].
  final CarImage? image;

  final double? height;
  final BorderRadius? borderRadius;

  /// The radial lift behind the painted stand-in. Ignored once there is a
  /// photograph, which brings its own background.
  final bool showGlow;

  @override
  Widget build(BuildContext context) {
    final radius = borderRadius ?? BorderRadius.circular(AppRadius.lg);
    final shot = image ?? car.heroImage;

    return ClipRRect(
      borderRadius: radius,
      child: SizedBox(
        height: height,
        width: double.infinity,
        child: ColoredBox(
          // A photograph gets the light well: the catalog shots are studio
          // images on white, and on a dark card an untreated one reads as a
          // torn-out rectangle. The stand-in is drawn for the dark palette
          // and sits on the card fill instead.
          color: shot == null ? AppColors.surfaceAlt : AppColors.photoWell,
          child: shot == null
              ? _Placeholder(car: car, showGlow: showGlow)
              : Image.network(
                  shot.url,
                  fit: BoxFit.cover,
                  // The photograph is the model; the name is already beside
                  // it on every call site, so this is not read out twice.
                  excludeFromSemantics: true,
                  // Fade in rather than popping: a hard cut between the
                  // stand-in and the photo reads as a glitch.
                  frameBuilder: (context, child, frame, wasSynchronous) {
                    if (wasSynchronous) return child;
                    return AnimatedOpacity(
                      opacity: frame == null ? 0 : 1,
                      duration: AppMotion.base,
                      curve: AppMotion.baseCurve,
                      child: child,
                    );
                  },
                  // A shimmer while the bytes are in flight, the painted
                  // silhouette when there will never be a photograph. The
                  // two mean different things and must not look alike: one
                  // says wait, the other says there is none.
                  loadingBuilder: (context, child, progress) => progress == null
                      ? child
                      : const Shimmer(child: SkeletonBox()),
                  errorBuilder: (context, _, _) =>
                      _Placeholder(car: car, showGlow: showGlow),
                ),
        ),
      ),
    );
  }
}

/// The painted stand-in: a silhouette on the model's accent colour.
class _Placeholder extends StatelessWidget {
  const _Placeholder({required this.car, required this.showGlow});

  final Car car;
  final bool showGlow;

  @override
  Widget build(BuildContext context) {
    return Stack(
      fit: StackFit.expand,
      children: [
        const ColoredBox(color: AppColors.surfaceAlt),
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
                color: AppColors.textTertiary,
                size: 64,
              ),
            ),
          ),
        ),
      ],
    );
  }
}
