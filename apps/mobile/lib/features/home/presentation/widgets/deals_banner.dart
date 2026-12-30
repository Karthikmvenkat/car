import 'package:material_ui/material_ui.dart';
import 'package:primedrive4u/app/theme/theme.dart';

/// The 'Exclusive Deals & Offers' strip from the mockup.
///
/// It names no discount and no percentage. Offers on a new car in India are
/// set per dealer and per city and change month to month; printing a figure
/// the app cannot stand behind would be an invented claim. So it says what
/// is true - that offers exist and vary - and opens the enquiry.
class DealsBanner extends StatelessWidget {
  const DealsBanner({required this.onTap, super.key});

  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final gutter = AppBreakpoints.gutter(AppBreakpoints.of(context));

    return Padding(
      padding: EdgeInsets.symmetric(horizontal: gutter),
      child: Semantics(
        button: true,
        label: 'Exclusive deals and offers. Ask about current offers.',
        excludeSemantics: true,
        child: Material(
          color: AppColors.surfaceAlt,
          borderRadius: BorderRadius.circular(AppRadius.md),
          clipBehavior: Clip.antiAlias,
          child: InkWell(
            onTap: onTap,
            child: Container(
              decoration: BoxDecoration(
                borderRadius: BorderRadius.circular(AppRadius.md),
                border: Border.all(color: AppColors.border),
              ),
              padding: const EdgeInsets.all(AppSpacing.s4),
              child: Row(
                children: [
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        Text(
                          'Exclusive\nDeals & Offers',
                          style: AppTypography.h2.copyWith(height: 1.15),
                          maxLines: 2,
                          overflow: TextOverflow.ellipsis,
                        ),
                        const SizedBox(height: AppSpacing.s2),
                        Text(
                          'Offers change by dealer and city. Ask us what is '
                          'running on the car you want.',
                          style: AppTypography.caption.copyWith(
                            color: AppColors.textSecondary,
                          ),
                          maxLines: 3,
                          overflow: TextOverflow.ellipsis,
                        ),
                      ],
                    ),
                  ),
                  const SizedBox(width: AppSpacing.s3),
                  const Icon(
                    Icons.local_offer_rounded,
                    size: 52,
                    color: AppColors.primary,
                  ),
                ],
              ),
            ),
          ),
        ),
      ),
    );
  }
}
