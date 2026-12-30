import 'package:material_ui/material_ui.dart';
import 'package:primedrive4u/app/theme/theme.dart';

/// Search input, per doc 04 section 6.3.
///
/// [readOnly] with [onTap] is how Home presents a search affordance that
/// navigates to Explore rather than opening a keyboard in place.
class AppSearchField extends StatelessWidget {
  const AppSearchField({
    this.controller,
    this.hintText = 'Search cars, brands or body types',
    this.onChanged,
    this.onTap,
    this.readOnly = false,
    this.autofocus = false,
    super.key,
  });

  final TextEditingController? controller;
  final String hintText;
  final ValueChanged<String>? onChanged;
  final VoidCallback? onTap;
  final bool readOnly;
  final bool autofocus;

  @override
  Widget build(BuildContext context) {
    return TextField(
      controller: controller,
      onChanged: onChanged,
      onTap: onTap,
      readOnly: readOnly,
      autofocus: autofocus,
      textInputAction: TextInputAction.search,
      style: AppTypography.bodyM,
      decoration: InputDecoration(
        hintText: hintText,
        prefixIcon: const Icon(Icons.search_rounded, size: AppSizes.iconSm),
        prefixIconConstraints: const BoxConstraints(
          minWidth: 44,
          minHeight: AppSizes.searchField,
        ),
        suffixIcon: controller != null && controller!.text.isNotEmpty
            ? IconButton(
                icon: const Icon(Icons.close_rounded, size: AppSizes.iconSm),
                onPressed: () {
                  controller!.clear();
                  onChanged?.call('');
                },
                tooltip: 'Clear search',
              )
            : null,
      ),
    );
  }
}
