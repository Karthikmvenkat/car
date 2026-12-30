import 'package:go_router/go_router.dart';
import 'package:material_ui/material_ui.dart';
import 'package:primedrive4u/app/router/routes.dart';
import 'package:primedrive4u/app/shell/app_shell.dart';
import 'package:primedrive4u/features/auth/presentation/forgot_password_screen.dart';
import 'package:primedrive4u/features/auth/presentation/login_screen.dart';
import 'package:primedrive4u/features/auth/presentation/register_screen.dart';
import 'package:primedrive4u/features/body_type/presentation/body_types_screen.dart';
import 'package:primedrive4u/features/car_details/presentation/car_details_screen.dart';
import 'package:primedrive4u/features/compare/presentation/compare_picker_screen.dart';
import 'package:primedrive4u/features/compare/presentation/compare_screen.dart';
import 'package:primedrive4u/features/content/presentation/about_screen.dart';
import 'package:primedrive4u/features/content/presentation/contact_screen.dart';
import 'package:primedrive4u/features/content/presentation/faqs_screen.dart';
import 'package:primedrive4u/features/content/presentation/how_it_works_screen.dart';
import 'package:primedrive4u/features/ev_hybrid/presentation/ev_hybrid_screen.dart';
import 'package:primedrive4u/features/explore/presentation/explore_screen.dart';
import 'package:primedrive4u/features/explore/presentation/filters_screen.dart';
import 'package:primedrive4u/features/home/presentation/home_screen.dart';
import 'package:primedrive4u/features/profile/presentation/enquiries_screen.dart';
import 'package:primedrive4u/features/profile/presentation/notifications_screen.dart';
import 'package:primedrive4u/features/profile/presentation/profile_screen.dart';
import 'package:primedrive4u/features/profile/presentation/settings_screen.dart';
import 'package:primedrive4u/features/requests/presentation/request_screens.dart';
import 'package:primedrive4u/features/saved/presentation/saved_screen.dart';

final _rootKey = GlobalKey<NavigatorState>(debugLabel: 'root');

/// Application router (doc 03 section 2).
///
/// Five shell branches, each with its own stack preserved across tab
/// switches. Auth is a fullscreen modal on the root navigator so it sits
/// above the shell and hides the navigation bar.
GoRouter createRouter({String initialLocation = Routes.home}) {
  return GoRouter(
    navigatorKey: _rootKey,
    initialLocation: initialLocation,
    debugLogDiagnostics: true,
    errorBuilder: (context, state) => const _RouteNotFound(),
    routes: [
      StatefulShellRoute.indexedStack(
        builder: (context, state, navigationShell) =>
            AppShell(navigationShell: navigationShell),
        branches: [
          // --- Home ------------------------------------------------------
          StatefulShellBranch(
            routes: [
              GoRoute(
                path: Routes.home,
                builder: (context, state) => const HomeScreen(),
                routes: [
                  GoRoute(
                    path: 'body-types',
                    builder: (context, state) => const BodyTypesScreen(),
                  ),
                  GoRoute(
                    path: 'ev-hybrid',
                    builder: (context, state) => const EvHybridScreen(),
                  ),
                  GoRoute(
                    path: 'demo-cars',
                    builder: (context, state) => const DemoCarsScreen(),
                  ),
                  GoRoute(
                    path: 'deals',
                    builder: (context, state) => const DealsScreen(),
                  ),
                  GoRoute(
                    path: 'about',
                    builder: (context, state) => const AboutScreen(),
                  ),
                  GoRoute(
                    path: 'contact',
                    builder: (context, state) => const ContactScreen(),
                  ),
                  GoRoute(
                    path: 'faqs',
                    builder: (context, state) => const FaqsScreen(),
                  ),
                  GoRoute(
                    path: 'how-it-works',
                    builder: (context, state) => const HowItWorksScreen(),
                  ),
                ],
              ),
            ],
          ),

          // --- Explore ---------------------------------------------------
          StatefulShellBranch(
            routes: [
              GoRoute(
                path: Routes.explore,
                builder: (context, state) => const ExploreScreen(),
                routes: [
                  GoRoute(
                    path: Routes.filters,
                    pageBuilder: (context, state) => const MaterialPage(
                      fullscreenDialog: true,
                      child: FiltersScreen(),
                    ),
                  ),
                ],
              ),
            ],
          ),

          // --- Compare ---------------------------------------------------
          StatefulShellBranch(
            routes: [
              GoRoute(
                path: Routes.compare,
                builder: (context, state) => const CompareScreen(),
                routes: [
                  GoRoute(
                    path: Routes.comparePicker,
                    pageBuilder: (context, state) => const MaterialPage(
                      fullscreenDialog: true,
                      child: ComparePickerScreen(),
                    ),
                  ),
                ],
              ),
            ],
          ),

          // --- Saved -----------------------------------------------------
          StatefulShellBranch(
            routes: [
              GoRoute(
                path: Routes.saved,
                builder: (context, state) => const SavedScreen(),
              ),
            ],
          ),

          // --- Profile ---------------------------------------------------
          StatefulShellBranch(
            routes: [
              GoRoute(
                path: Routes.profile,
                builder: (context, state) => const ProfileScreen(),
                routes: [
                  GoRoute(
                    path: 'enquiries',
                    builder: (context, state) => const EnquiriesScreen(),
                  ),
                  GoRoute(
                    path: 'settings',
                    builder: (context, state) => const SettingsScreen(),
                  ),
                  GoRoute(
                    path: 'notifications',
                    builder: (context, state) => const NotificationsScreen(),
                  ),
                ],
              ),
            ],
          ),
        ],
      ),

      // --- Enquiry: pushed above the shell, so a car stays underneath --
      GoRoute(
        path: Routes.enquiry,
        parentNavigatorKey: _rootKey,
        builder: (context, state) =>
            ContactScreen(carSlug: state.uri.queryParameters['car']),
      ),

      // --- Car details: pushed above the shell -------------------------
      GoRoute(
        path: Routes.carPattern,
        parentNavigatorKey: _rootKey,
        builder: (context, state) =>
            CarDetailsScreen(slug: state.pathParameters['slug']!),
      ),

      // --- Auth: fullscreen modal above the shell ----------------------
      GoRoute(
        path: Routes.login,
        parentNavigatorKey: _rootKey,
        pageBuilder: (context, state) =>
            const MaterialPage(fullscreenDialog: true, child: LoginScreen()),
      ),
      GoRoute(
        path: Routes.register,
        parentNavigatorKey: _rootKey,
        builder: (context, state) => const RegisterScreen(),
      ),
      GoRoute(
        path: Routes.forgotPassword,
        parentNavigatorKey: _rootKey,
        builder: (context, state) => const ForgotPasswordScreen(),
      ),
    ],
  );
}

/// Unknown or malformed links fall back rather than erroring
/// (doc 03 section 6).
class _RouteNotFound extends StatelessWidget {
  const _RouteNotFound();

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: Center(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            const Text("We couldn't find that page"),
            const SizedBox(height: 16),
            FilledButton(
              onPressed: () => context.go(Routes.home),
              child: const Text('Go home'),
            ),
          ],
        ),
      ),
    );
  }
}
