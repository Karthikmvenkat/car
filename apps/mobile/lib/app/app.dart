import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:material_ui/material_ui.dart';
import 'package:primedrive4u/app/router/app_router.dart';
import 'package:primedrive4u/app/theme/theme.dart';

/// Router provider so guards can later watch auth state (doc 03 section 3.5).
final routerProvider = Provider<GoRouter>((ref) => createRouter());

class PrimeDrive4UApp extends ConsumerWidget {
  const PrimeDrive4UApp({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final router = ref.watch(routerProvider);

    return AnnotatedRegion<SystemUiOverlayStyle>(
      value: AppTheme.overlayStyle,
      child: MaterialApp.router(
        title: 'PrimeDrive4U',
        debugShowCheckedModeBanner: false,
        theme: AppTheme.light,
        darkTheme: AppTheme.light,
        themeMode: ThemeMode.light,
        routerConfig: router,
        builder: (context, child) {
          // Clamp OS text scaling to 1.0-2.0 (doc 02 A-4).
          final scaler = MediaQuery.textScalerOf(context)
              .clamp(minScaleFactor: 1, maxScaleFactor: 2);
          return MediaQuery(
            data: MediaQuery.of(context).copyWith(textScaler: scaler),
            child: child ?? const SizedBox.shrink(),
          );
        },
      ),
    );
  }
}
