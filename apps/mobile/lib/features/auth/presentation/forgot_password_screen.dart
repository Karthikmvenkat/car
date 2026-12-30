import 'package:material_ui/material_ui.dart';
import 'package:primedrive4u/app/theme/theme.dart';
import 'package:primedrive4u/features/auth/presentation/auth_scaffold.dart';

/// S-14 Forgot password. Doc 01 FR-12.4.
class ForgotPasswordScreen extends StatefulWidget {
  const ForgotPasswordScreen({super.key});

  @override
  State<ForgotPasswordScreen> createState() => _ForgotPasswordScreenState();
}

class _ForgotPasswordScreenState extends State<ForgotPasswordScreen> {
  final _formKey = GlobalKey<FormState>();
  final _email = TextEditingController();
  bool _sent = false;

  @override
  void dispose() {
    _email.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    if (_sent) {
      return AuthScaffold(
        title: 'Check your email',
        subtitle:
            'If an account exists for ${_email.text.trim()}, a reset link '
            'is on its way.',
        children: const [AuthNotImplementedNotice()],
      );
    }

    return AuthScaffold(
      title: 'Reset your password',
      subtitle:
          'Enter the email you signed up with and we will send a reset '
          'link.',
      children: [
        Form(
          key: _formKey,
          child: AuthField(
            label: 'Email',
            hint: 'you@example.com',
            controller: _email,
            keyboardType: TextInputType.emailAddress,
            textInputAction: TextInputAction.done,
            validator: AuthValidators.email,
            autofillHints: const [AutofillHints.email],
          ),
        ),
        const SizedBox(height: AppSpacing.s2),
        SizedBox(
          height: AppSizes.buttonForm,
          child: FilledButton(
            onPressed: () {
              if (_formKey.currentState?.validate() ?? false) {
                setState(() => _sent = true);
              }
            },
            child: const Text('Send reset link'),
          ),
        ),
        const SizedBox(height: AppSpacing.s4),
        const AuthNotImplementedNotice(),
      ],
    );
  }
}
