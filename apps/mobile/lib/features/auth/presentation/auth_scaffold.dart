import 'package:material_ui/material_ui.dart';
import 'package:primedrive4u/app/theme/theme.dart';

/// Shared chrome for the three auth screens, per doc 04 section 7.12.
class AuthScaffold extends StatelessWidget {
  const AuthScaffold({
    required this.title,
    required this.subtitle,
    required this.children,
    super.key,
  });

  final String title;
  final String subtitle;
  final List<Widget> children;

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(),
      body: SafeArea(
        child: Center(
          child: ConstrainedBox(
            constraints: const BoxConstraints(maxWidth: 420),
            child: ListView(
              padding: const EdgeInsets.fromLTRB(
                AppSpacing.s5,
                AppSpacing.s4,
                AppSpacing.s5,
                AppSpacing.s8,
              ),
              children: [
                // The app icon. These screens are reached from a drawer
                // or a card and replace the whole screen, so without it
                // the reader is asked for a password by a page carrying
                // no sign of which app is asking.
                //
                // Align, because a ListView hands its children a tight
                // width: without it the 64 is ignored and the icon is
                // stretched across the screen as a band.
                Semantics(
                  label: 'PrimeDrive4U',
                  excludeSemantics: true,
                  child: Row(
                    children: [
                      ClipRRect(
                        borderRadius: BorderRadius.circular(AppRadius.md),
                        child: Image.asset(
                          'assets/brand/apple-touch-icon.png',
                          width: 48,
                          height: 48,
                          fit: BoxFit.cover,
                          errorBuilder: (context, _, _) =>
                              const SizedBox.shrink(),
                        ),
                      ),
                      const SizedBox(width: AppSpacing.s3),
                      // The name, not the icon alone. The mark on its own
                      // says nothing to someone who has not learnt it yet.
                      Flexible(
                        child: Image.asset(
                          'assets/brand/primedrive-logo-light.png',
                          height: 24,
                          fit: BoxFit.contain,
                          alignment: Alignment.centerLeft,
                          errorBuilder: (context, _, _) => const Text(
                            'PrimeDrive4U',
                            style: AppTypography.h2,
                          ),
                        ),
                      ),
                    ],
                  ),
                ),
                const SizedBox(height: AppSpacing.s4),
                Text(title, style: AppTypography.h1),
                const SizedBox(height: AppSpacing.s2),
                Text(
                  subtitle,
                  style: AppTypography.bodyM.copyWith(
                    color: AppColors.textSecondary,
                  ),
                ),
                const SizedBox(height: AppSpacing.s7),
                ...children,
              ],
            ),
          ),
        ),
      ),
    );
  }
}

/// Labelled field with the form metrics from doc 04 section 6.2.
/// A labelled form field.
///
/// An obscured one gets a reveal button. Typing a password blind on a
/// phone keyboard, with no way to check it, is how people end up locked
/// out of an account they typed correctly the first time.
class AuthField extends StatefulWidget {
  const AuthField({
    required this.label,
    required this.hint,
    this.controller,
    this.obscure = false,
    this.keyboardType,
    this.textInputAction,
    this.validator,
    this.autofillHints,
    super.key,
  });

  final String label;
  final String hint;
  final TextEditingController? controller;
  final bool obscure;
  final TextInputType? keyboardType;
  final TextInputAction? textInputAction;
  final String? Function(String?)? validator;
  final Iterable<String>? autofillHints;

  @override
  State<AuthField> createState() => _AuthFieldState();
}

class _AuthFieldState extends State<AuthField> {
  bool _revealed = false;

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.only(bottom: AppSpacing.s4),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(widget.label, style: AppTypography.label),
          const SizedBox(height: AppSpacing.s2),
          TextFormField(
            controller: widget.controller,
            obscureText: widget.obscure && !_revealed,
            keyboardType: widget.keyboardType,
            textInputAction: widget.textInputAction,
            validator: widget.validator,
            autofillHints: widget.autofillHints,
            style: AppTypography.bodyM,
            decoration: InputDecoration(
              hintText: widget.hint,
              suffixIcon: widget.obscure
                  ? IconButton(
                      onPressed: () => setState(() => _revealed = !_revealed),
                      tooltip: _revealed ? 'Hide password' : 'Show password',
                      icon: Icon(
                        _revealed
                            ? Icons.visibility_off_rounded
                            : Icons.visibility_rounded,
                        size: 20,
                        color: AppColors.textSecondary,
                      ),
                    )
                  : null,
            ),
          ),
        ],
      ),
    );
  }
}

/// The notice every auth screen carries while the endpoints are unbuilt.
class AuthNotImplementedNotice extends StatelessWidget {
  const AuthNotImplementedNotice({super.key});

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(AppSpacing.s3),
      decoration: BoxDecoration(
        color: AppColors.surface,
        borderRadius: BorderRadius.circular(AppRadius.md),
        border: Border.all(color: AppColors.border),
      ),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          const Icon(
            Icons.construction_rounded,
            size: 16,
            color: AppColors.warning,
          ),
          const SizedBox(width: AppSpacing.s3),
          Expanded(
            child: Text(
              'Accounts are not connected yet. The form validates, but no '
              'credentials are sent or stored.',
              style: AppTypography.caption.copyWith(
                color: AppColors.textSecondary,
              ),
            ),
          ),
        ],
      ),
    );
  }
}

/// Shared validators, so the three screens agree on what is acceptable.
abstract final class AuthValidators {
  static String? email(String? v) {
    final value = (v ?? '').trim();
    if (value.isEmpty) return 'Enter your email address';
    final ok = RegExp(r'^[^@\s]+@[^@\s]+\.[^@\s]{2,}$').hasMatch(value);
    return ok ? null : 'Enter a valid email address';
  }

  static String? password(String? v) {
    final value = v ?? '';
    if (value.isEmpty) return 'Enter your password';
    if (value.length < 8) return 'Use at least 8 characters';
    return null;
  }

  static String? required(String? v, String field) =>
      (v ?? '').trim().isEmpty ? 'Enter your $field' : null;
}
