import 'package:go_router/go_router.dart';
import 'package:material_ui/material_ui.dart';
import 'package:primedrive4u/app/theme/theme.dart';
import 'package:primedrive4u/features/auth/presentation/auth_scaffold.dart';

/// S-13 Create account. Doc 01 FR-12.
class RegisterScreen extends StatefulWidget {
  const RegisterScreen({super.key});

  @override
  State<RegisterScreen> createState() => _RegisterScreenState();
}

class _RegisterScreenState extends State<RegisterScreen> {
  final _formKey = GlobalKey<FormState>();
  final _name = TextEditingController();
  final _email = TextEditingController();
  final _password = TextEditingController();
  bool _accepted = false;

  @override
  void dispose() {
    _name.dispose();
    _email.dispose();
    _password.dispose();
    super.dispose();
  }

  void _submit() {
    if (!_accepted) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Please accept the terms to continue.')),
      );
      return;
    }
    if (_formKey.currentState?.validate() ?? false) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(
          content: Text('Registration is not connected to a backend yet.'),
        ),
      );
    }
  }

  @override
  Widget build(BuildContext context) {
    return AuthScaffold(
      title: 'Create your account',
      subtitle: 'Save cars, compare them and track your enquiries.',
      children: [
        Form(
          key: _formKey,
          child: Column(
            children: [
              AuthField(
                label: 'Full name',
                hint: 'Your name',
                controller: _name,
                textInputAction: TextInputAction.next,
                validator: (v) => AuthValidators.required(v, 'name'),
                autofillHints: const [AutofillHints.name],
              ),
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
                hint: 'At least 8 characters',
                controller: _password,
                obscure: true,
                textInputAction: TextInputAction.done,
                validator: AuthValidators.password,
                autofillHints: const [AutofillHints.newPassword],
              ),
            ],
          ),
        ),
        CheckboxListTile(
          value: _accepted,
          onChanged: (v) => setState(() => _accepted = v ?? false),
          controlAffinity: ListTileControlAffinity.leading,
          contentPadding: EdgeInsets.zero,
          title: Text(
            'I agree to the terms of use and the privacy policy.',
            style: AppTypography.caption.copyWith(
              color: AppColors.textSecondary,
            ),
          ),
        ),
        const SizedBox(height: AppSpacing.s4),
        SizedBox(
          height: AppSizes.buttonForm,
          child: FilledButton(
            onPressed: _submit,
            child: const Text('Create account'),
          ),
        ),
        const SizedBox(height: AppSpacing.s4),
        Row(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            Text(
              'Already have an account?',
              style: AppTypography.bodyM.copyWith(
                color: AppColors.textSecondary,
              ),
            ),
            TextButton(
              onPressed: () => context.pop(),
              child: const Text('Sign in'),
            ),
          ],
        ),
        const SizedBox(height: AppSpacing.s4),
        const AuthNotImplementedNotice(),
      ],
    );
  }
}
