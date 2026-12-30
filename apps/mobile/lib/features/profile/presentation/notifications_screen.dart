import 'package:material_ui/material_ui.dart';
import 'package:primedrive4u/core/widgets/widgets.dart';

/// Notifications. Doc 01 FR-11.4.
class NotificationsScreen extends StatelessWidget {
  const NotificationsScreen({super.key});

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Notifications')),
      body: const SafeArea(
        child: EmptyState(
          icon: Icons.notifications_none_rounded,
          title: 'Nothing new',
          message:
              'Price changes and launches for cars you save will show up '
              'here once notifications are switched on.',
        ),
      ),
    );
  }
}
