import 'package:go_router/go_router.dart';
import 'package:material_ui/material_ui.dart';
import 'package:primedrive4u/app/router/routes.dart';
import 'package:primedrive4u/core/widgets/widgets.dart';

/// My enquiries. Doc 01 FR-11.3.
///
/// There is nothing to list until the enquiry endpoint exists, so this is
/// an honest empty state rather than invented history.
class EnquiriesScreen extends StatelessWidget {
  const EnquiriesScreen({super.key});

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('My Enquiries')),
      body: SafeArea(
        child: EmptyState(
          icon: Icons.mail_outline_rounded,
          title: 'No enquiries yet',
          message:
              'Enquiries you send to dealers will appear here with their '
              'replies.',
          actionLabel: 'Browse cars',
          onAction: () => context.go(Routes.explore),
        ),
      ),
    );
  }
}
