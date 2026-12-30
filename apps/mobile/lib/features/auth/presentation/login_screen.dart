import 'package:go_router/go_router.dart';
import 'package:material_ui/material_ui.dart';
import 'package:primedrive4u/app/router/routes.dart';
import 'package:primedrive4u/app/theme/theme.dart';
import 'package:primedrive4u/features/auth/presentation/auth_scaffold.dart';

/// S-12 Sign in. Doc 01 FR-12.
class LoginScreen extends StatefulWidget {
  const LoginScreen({super.key});

  @override
  State<LoginScreen> createState() => _LoginScreenState();
}

class _LoginScreenState extends State<LoginScreen> {
  final _formKey = GlobalKey<FormState>();
  final _email = TextEditingController();
  final _password = TextEditingController();

  @override
  void dispose() {
    _email.dispose();
    _password.dispose();
    super.dispose();
  }

  void _submit() {
    if (_formKey.currentState?.validate() ?? false) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(
          content: Text('Sign-in is not connected to a backend yet.'),
        ),
      );
    }
  }

  void _google() {
    ScaffoldMessenger.of(context).showSnackBar(
      const SnackBar(content: Text('Google sign-in is not connected yet.')),
    );
  }

  @override
  Widget build(BuildContext context) {
    return AuthScaffold(
      title: 'Welcome back',
      subtitle: 'Sign in to keep your saved cars across devices.',
      children: [
        Form(
          key: _formKey,
          child: Column(
            children: [
              AuthField(
                label: 'Email',
                hint: 'you@example.com',
                controller: _email,
                keyboardType: TextInputType.emailAddress,
                textInputAction: TextInputAction.next,
                validator: AuthValidators.email,
                autofillHints: const [AutofillHints.email],
              ),
              AuthField(
                label: 'Password',
                hint: 'Your password',
                controller: _password,
                obscure: true,
                textInputAction: TextInputAction.done,
                validator: AuthValidators.password,
                autofillHints: const [AutofillHints.password],
              ),
            ],
          ),
        ),
        Align(
          alignment: Alignment.centerRight,
          child: TextButton(
            onPressed: () => context.push(Routes.forgotPassword),
            child: const Text('Forgot password?'),
          ),
        ),
        const SizedBox(height: AppSpacing.s4),
        SizedBox(
          height: AppSizes.buttonForm,
          child: FilledButton(onPressed: _submit, child: const Text('Sign in')),
        ),
        const SizedBox(height: AppSpacing.s5),
        const _Or(),
        const SizedBox(height: AppSpacing.s5),
        SizedBox(
          height: AppSizes.buttonForm,
          child: OutlinedButton.icon(
            onPressed: _google,
            // A neutral mark, not a drawn imitation of Google's own. The
            // official asset goes here when the sign-in is wired up;
            // their brand guidelines do not allow a lookalike.
            icon: const Icon(Icons.account_circle_outlined, size: 20),
            label: const Text('Continue with Google'),
          ),
        ),
        const SizedBox(height: AppSpacing.s4),
        Row(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            Text(
              'New here?',
              style: AppTypography.bodyM.copyWith(
                color: AppColors.textSecondary,
              ),
            ),
            TextButton(
              onPressed: () => context.push(Routes.register),
              child: const Text('Create an account'),
            ),
          ],
        ),
        const SizedBox(height: AppSpacing.s4),
        const AuthNotImplementedNotice(),
      ],
    );
  }
}

/// A rule with 'or' set into it, between the two ways in.
class _Or extends StatelessWidget {
  const _Or();

  @override
  Widget build(BuildContext context) {
    return Row(
      children: [
        const Expanded(child: Divider(color: AppColors.border)),
        Padding(
          padding: const EdgeInsets.symmetric(horizontal: AppSpacing.s3),
          child: Text(
            'or',
            style: AppTypography.caption.copyWith(
              color: AppColors.textTertiary,
            ),
          ),
        ),
        const Expanded(child: Divider(color: AppColors.border)),
      ],
    );
  }
}
