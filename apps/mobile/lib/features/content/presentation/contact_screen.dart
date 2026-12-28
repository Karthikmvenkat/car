import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:material_ui/material_ui.dart';
import 'package:primedrive4u/app/theme/theme.dart';
import 'package:primedrive4u/core/state/catalog_providers.dart';
import 'package:primedrive4u/features/auth/presentation/auth_scaffold.dart';

/// Contact and enquiry form. Doc 01 FR-14.
///
/// When cars are in the comparison tray the enquiry offers to attach them,
/// which is the open question raised in the docs README; the attach is
/// opt-in and visible rather than implicit.
class ContactScreen extends ConsumerStatefulWidget {
  const ContactScreen({super.key});

  @override
  ConsumerState<ContactScreen> createState() => _ContactScreenState();
}

class _ContactScreenState extends ConsumerState<ContactScreen> {
  final _formKey = GlobalKey<FormState>();
  final _name = TextEditingController();
  final _email = TextEditingController();
  final _phone = TextEditingController();
  final _message = TextEditingController();
  bool _attachShortlist = true;
  bool _submitted = false;

  @override
  void dispose() {
    _name.dispose();
    _email.dispose();
    _phone.dispose();
    _message.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final shortlist = ref.watch(compareCarsProvider);

    if (_submitted) {
      return Scaffold(
        appBar: AppBar(title: const Text('Contact Us')),
        body: SafeArea(
          child: Center(
            child: Padding(
              padding: const EdgeInsets.all(AppSpacing.s6),
              child: Column(
                mainAxisSize: MainAxisSize.min,
                children: [
                  const Icon(
                    Icons.mark_email_read_outlined,
                    size: 48,
                    color: AppColors.primary,
                  ),
                  const SizedBox(height: AppSpacing.s4),
                  const Text('Enquiry prepared', style: AppTypography.h2),
                  const SizedBox(height: AppSpacing.s2),
                  Text(
                    'Nothing has been sent: the enquiry endpoint is not '
                    'built yet. Your details stayed on this device.',
                    style: AppTypography.bodyM.copyWith(
                      color: AppColors.textSecondary,
                    ),
                    textAlign: TextAlign.center,
                  ),
                  const SizedBox(height: AppSpacing.s6),
                  FilledButton(
                    onPressed: () => setState(() => _submitted = false),
                    child: const Text('Back to the form'),
                  ),
                ],
              ),
            ),
          ),
        ),
      );
    }

    return AuthScaffold(
      title: 'Contact Us',
      subtitle:
          'Tell us what you are looking for and we will pass it to a '
          'dealer near you.',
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
                label: 'Phone',
                hint: '10-digit mobile number',
                controller: _phone,
                keyboardType: TextInputType.phone,
                textInputAction: TextInputAction.next,
                autofillHints: const [AutofillHints.telephoneNumber],
                validator: (v) {
                  final value = (v ?? '').replaceAll(RegExp(r'\D'), '');
                  if (value.isEmpty) return 'Enter your phone number';
                  if (value.length != 10) return 'Enter 10 digits';
                  return null;
                },
              ),
              Padding(
                padding: const EdgeInsets.only(bottom: AppSpacing.s4),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    const Text('Message', style: AppTypography.label),
                    const SizedBox(height: AppSpacing.s2),
                    TextFormField(
                      controller: _message,
                      minLines: 4,
                      maxLines: 6,
                      style: AppTypography.bodyM,
                      decoration: const InputDecoration(
                        hintText: 'What would you like to know?',
                      ),
                      validator: (v) => AuthValidators.required(v, 'message'),
                    ),
                  ],
                ),
              ),
            ],
          ),
        ),
        if (shortlist.isNotEmpty)
          CheckboxListTile(
            value: _attachShortlist,
            onChanged: (v) => setState(() => _attachShortlist = v ?? false),
            controlAffinity: ListTileControlAffinity.leading,
            contentPadding: EdgeInsets.zero,
            title: const Text(
              'Attach my shortlist',
              style: AppTypography.bodyM,
            ),
            subtitle: Text(
              shortlist.map((c) => c.displayName).join(', '),
              style: AppTypography.caption.copyWith(
                color: AppColors.textTertiary,
              ),
            ),
          ),
        const SizedBox(height: AppSpacing.s4),
        SizedBox(
          height: AppSizes.buttonForm,
          child: FilledButton(
            onPressed: () {
              if (_formKey.currentState?.validate() ?? false) {
                setState(() => _submitted = true);
              }
            },
            child: const Text('Send enquiry'),
          ),
        ),
        const SizedBox(height: AppSpacing.s4),
        Text(
          'We use your details only to answer this enquiry. See the privacy '
          'policy for how long we keep them.',
          style: AppTypography.caption.copyWith(color: AppColors.textTertiary),
        ),
      ],
    );
  }
}
