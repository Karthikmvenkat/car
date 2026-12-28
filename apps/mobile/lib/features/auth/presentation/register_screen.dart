import 'package:material_ui/material_ui.dart';
import 'package:primedrive4u/core/widgets/widgets.dart';

class RegisterScreen extends StatelessWidget {
  const RegisterScreen({super.key});

  @override
  Widget build(BuildContext context) {
    return const ScreenScaffold(
      title: 'Create account',
      child: StubBody(
        screenId: 'S-11 Register',
        spec: 'doc 01 FR-11.5',
        note: 'Name, email, phone, password with strength rules.',
      ),
    );
  }
}
