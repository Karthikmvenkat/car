import 'package:material_ui/material_ui.dart';
import 'package:primedrive4u/core/widgets/widgets.dart';

class NotificationSettingsScreen extends StatelessWidget {
  const NotificationSettingsScreen({super.key});

  @override
  Widget build(BuildContext context) {
    return const ScreenScaffold(
      title: 'Notification Settings',
      child: StubBody(
        screenId: 'Profile sub-route',
        spec: 'doc 03 section 7',
        note: 'Auth required. Contextual permission request.',
      ),
    );
  }
}
