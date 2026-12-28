import 'package:material_ui/material_ui.dart';
import 'package:primedrive4u/core/widgets/widgets.dart';

class ProfileScreen extends StatelessWidget {
  const ProfileScreen({super.key});

  @override
  Widget build(BuildContext context) {
    return const ScreenScaffold(
      title: 'My Profile',
      child: StubBody(
        screenId: 'S-12 Profile',
        spec: 'doc 01 FR-12, doc 04 S-12',
        note: 'Avatar header, menu rows, logout in error red.',
      ),
    );
  }
}
