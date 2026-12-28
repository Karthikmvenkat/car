import 'package:material_ui/material_ui.dart';
import 'package:primedrive4u/core/widgets/widgets.dart';

class LoginScreen extends StatelessWidget {
  const LoginScreen({super.key});

  @override
  Widget build(BuildContext context) {
    return const ScreenScaffold(
      child: StubBody(
        screenId: 'S-11 Login',
        spec: 'doc 01 FR-11, doc 04 S-11',
        note: 'Email/password, Google, and Apple on iOS.',
      ),
    );
  }
}
