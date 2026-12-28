import 'package:material_ui/material_ui.dart';
import 'package:primedrive4u/core/widgets/widgets.dart';

class ForgotPasswordScreen extends StatelessWidget {
  const ForgotPasswordScreen({super.key});

  @override
  Widget build(BuildContext context) {
    return const ScreenScaffold(
      title: 'Forgot Password',
      child: StubBody(
        screenId: 'S-11 Forgot Password',
        spec: 'doc 01 FR-11.4',
        note: 'Email reset link or OTP.',
      ),
    );
  }
}
