import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:material_ui/material_ui.dart';
import 'package:primedrive4u/app/theme/theme.dart';
import 'package:primedrive4u/core/catalog/car.dart';
import 'package:primedrive4u/core/state/catalog_providers.dart';
import 'package:primedrive4u/features/auth/presentation/auth_scaffold.dart';

/// Contact and enquiry form. Doc 01 FR-14.
///
/// When cars are in the comparison tray the enquiry offers to attach them,
/// which is the open question raised in the docs README; the attach is
/// opt-in and visible rather than implicit.
///
/// [carSlug] names the car the reader came from. Without it the form asked
/// "what would you like to know?" of someone who had just pressed Request
/// a quote on a particular car, and carried nothing to say which.
class ContactScreen extends ConsumerStatefulWidget {
  const ContactScreen({this.carSlug, super.key});

  /// The car this enquiry is about, if it came from one.
  final String? carSlug;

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
  void initState() {
    super.initState();
    final car = _car(ref.read(carsProvider));
    if (car == null) return;
    // A starting line, not a locked one: it stays editable, and the car is
    // named in the heading as well so clearing this does not lose it.
    _message.text =
        'I would like a quote for the ${car.displayName}, '
        'including on-road price.';
  }

  @override
  void dispose() {
    _name.dispose();
    _email.dispose();
    _phone.dispose();
    _message.dispose();
    super.dispose();
  }

  /// The car this enquiry is about, or null.
  ///
  /// Matched here rather than through carBySlugProvider, which falls back
  /// to the first car in the catalog for a slug it does not know. That is
  /// right for a details screen reached from a list, and wrong here: a
  /// link with a mistyped car would open an enquiry confidently naming a
  /// car the reader never looked at.
  Car? _car(List<Car> cars) {
    final slug = widget.carSlug;
    if (slug == null) return null;
    for (final car in cars) {
      if (car.slug == slug) return car;
    }
    return null;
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

    final car = _car(ref.watch(carsProvider));

    return AuthScaffold(
      title: car == null ? 'Contact Us' : 'Request a quote',
      subtitle: car == null
          ? 'Tell us what you are looking for and we will pass it to a '
                'dealer near you.'
          : 'About the ${car.displayName}. We will pass this to a dealer '
                'near you, who confirms the on-road price.',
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
