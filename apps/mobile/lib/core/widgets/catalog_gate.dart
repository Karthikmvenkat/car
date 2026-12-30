import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:material_ui/material_ui.dart';
import 'package:primedrive4u/app/theme/theme.dart';
import 'package:primedrive4u/core/state/catalog_providers.dart';

/// Shows [child] once the catalogue has arrived, and says what is happening
/// until then.
///
/// Screens read the catalogue as a plain list, which is empty both while it
/// loads and when the fetch fails. Without this the two look identical to
/// the reader, and both look like a shop with no cars in it.
///
/// Once there are cars on screen it steps out of the way: a failed refresh
/// should not throw away a catalogue the reader is already looking at.
class CatalogGate extends ConsumerWidget {
  const CatalogGate({required this.child, super.key});

  final Widget child;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final state = ref.watch(catalogProvider);
    final hasCars = (state.valueOrNull ?? const []).isNotEmpty;
    if (hasCars) return child;

    return switch (state) {
      AsyncLoading() => const _Centred(child: CircularProgressIndicator()),
      AsyncError() => _Centred(
        child: _Panel(
          icon: Icons.cloud_off_rounded,
          title: 'Could not reach the catalogue',
          body:
              'The cars are loaded from primedrive4u.com. Check your '
              'connection and try again.',
          onRetry: () => ref.read(catalogProvider.notifier).refresh(),
        ),
      ),
      _ => const _Centred(
        child: _Panel(
          icon: Icons.directions_car_outlined,
          title: 'No cars listed yet',
          body: 'Nothing has been published to the catalogue so far.',
        ),
      ),
    };
  }
}

class _Centred extends StatelessWidget {
  const _Centred({required this.child});

  final Widget child;

  @override
  Widget build(BuildContext context) {
    return Center(
      child: Padding(
        padding: const EdgeInsets.all(AppSpacing.s6),
        child: child,
      ),
    );
  }
}

class _Panel extends StatelessWidget {
  const _Panel({
    required this.icon,
    required this.title,
    required this.body,
    this.onRetry,
  });

  final IconData icon;
  final String title;
  final String body;
  final VoidCallback? onRetry;

  @override
  Widget build(BuildContext context) {
    return Column(
      mainAxisSize: MainAxisSize.min,
      children: [
        Icon(icon, size: 44, color: AppColors.textTertiary),
        const SizedBox(height: AppSpacing.s4),
        Text(title, style: AppTypography.h2, textAlign: TextAlign.center),
        const SizedBox(height: AppSpacing.s2),
        Text(
          body,
          style: AppTypography.bodyM.copyWith(color: AppColors.textSecondary),
          textAlign: TextAlign.center,
        ),
        if (onRetry != null) ...[
          const SizedBox(height: AppSpacing.s5),
          FilledButton(onPressed: onRetry, child: const Text('Try again')),
        ],
      ],
    );
  }
}
