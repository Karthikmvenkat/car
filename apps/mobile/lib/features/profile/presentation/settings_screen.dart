import 'package:material_ui/material_ui.dart';
import 'package:primedrive4u/core/widgets/widgets.dart';

class SettingsScreen extends StatelessWidget {
  const SettingsScreen({super.key});

  @override
  Widget build(BuildContext context) {
    return const ScreenScaffold(
      title: 'App Settings',
      child: StubBody(
        screenId: 'Profile sub-route',
        spec: 'doc 03 section 2',
        note: 'Theme, cache, about, legal links.',
      ),
    );
  }
}
