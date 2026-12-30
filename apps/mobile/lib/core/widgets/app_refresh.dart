import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:material_ui/material_ui.dart';
import 'package:primedrive4u/app/theme/theme.dart';
import 'package:primedrive4u/core/haptics/app_haptics.dart';
import 'package:primedrive4u/core/state/catalog_providers.dart';

/// Pull-to-refresh, in the app's colours and with one definition of what
/// refreshing means.
///
/// Today that is: throw away every cached photograph so the next paint
/// fetches it again, then rebuild the catalog providers. The first half is
/// real work - it is how a car whose photo failed on a bad connection gets
/// a second chance, which is the main reason to pull on this app at all.
/// The second half re-fetches the catalogue, so a car published a minute
/// ago appears on a pull rather than on a restart.
///
/// It is honest about finishing quickly. There is no artificial delay to
/// make the spinner linger: a refresh that is instant should look instant.
class AppRefresh extends ConsumerWidget {
  const AppRefresh({required this.child, super.key});

  final Widget child;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    return RefreshIndicator(
      onRefresh: () async {
        AppHaptics.selection();
        PaintingBinding.instance.imageCache
          ..clear()
          ..clearLiveImages();
        // Waited on, so the spinner stays until the catalogue has
        // actually come back rather than vanishing the moment the
        // request is sent.
        await ref.read(catalogProvider.notifier).refresh();
      },
      color: AppColors.primary,
      backgroundColor: AppColors.surface,
      child: child,
    );
  }
}
