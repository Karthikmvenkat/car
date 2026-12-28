import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:material_ui/material_ui.dart';
import 'package:primedrive4u/app/theme/theme.dart';
import 'package:primedrive4u/core/env/app_env.dart';
import 'package:primedrive4u/core/state/catalog_providers.dart';
import 'package:primedrive4u/core/widgets/widgets.dart';

/// Settings. Doc 01 FR-11.5.
class SettingsScreen extends ConsumerStatefulWidget {
  const SettingsScreen({super.key});

  @override
  ConsumerState<SettingsScreen> createState() => _SettingsScreenState();
}

class _SettingsScreenState extends ConsumerState<SettingsScreen> {
  bool _priceAlerts = true;
  bool _launchAlerts = true;

  @override
  Widget build(BuildContext context) {
    final gutter = AppBreakpoints.gutter(AppBreakpoints.of(context));
    final savedCount = ref.watch(savedCarsProvider).length;

    return Scaffold(
      appBar: AppBar(title: const Text('Settings')),
      body: SafeArea(
        child: ResponsiveBody(
          child: ListView(
            padding: EdgeInsets.fromLTRB(
              gutter,
              AppSpacing.s4,
              gutter,
              AppSpacing.s8,
            ),
            children: [
              const Text('Notifications', style: AppTypography.overline),
              const SizedBox(height: AppSpacing.s2),
              Card(
                margin: const EdgeInsets.only(bottom: AppSpacing.s5),
                child: Column(
                  children: [
                    SwitchListTile(
                      value: _priceAlerts,
                      onChanged: (v) => setState(() => _priceAlerts = v),
                      title: const Text(
                        'Price changes',
                        style: AppTypography.bodyM,
                      ),
                      subtitle: Text(
                        'For cars you have saved',
                        style: AppTypography.caption.copyWith(
                          color: AppColors.textTertiary,
                        ),
                      ),
                    ),
                    const Divider(height: 1),
                    SwitchListTile(
                      value: _launchAlerts,
                      onChanged: (v) => setState(() => _launchAlerts = v),
                      title: const Text(
                        'New launches',
                        style: AppTypography.bodyM,
                      ),
                      subtitle: Text(
                        'When a model you follow is updated',
                        style: AppTypography.caption.copyWith(
                          color: AppColors.textTertiary,
                        ),
                      ),
                    ),
                  ],
                ),
              ),
              const Text('Data', style: AppTypography.overline),
              const SizedBox(height: AppSpacing.s2),
              Card(
                margin: const EdgeInsets.only(bottom: AppSpacing.s5),
                child: ListTile(
                  title: const Text(
                    'Clear saved cars',
                    style: AppTypography.bodyM,
                  ),
                  subtitle: Text(
                    savedCount == 0
                        ? 'Nothing saved'
                        : '$savedCount saved on this device',
                    style: AppTypography.caption.copyWith(
                      color: AppColors.textTertiary,
                    ),
                  ),
                  trailing: const Icon(Icons.delete_outline_rounded, size: 18),
                  enabled: savedCount > 0,
                  onTap: savedCount == 0 ? null : _confirmClear,
                ),
              ),
              const Text('About', style: AppTypography.overline),
              const SizedBox(height: AppSpacing.s2),
              const Card(
                child: Column(
                  children: [
                    _InfoRow(label: 'Version', value: AppEnv.appVersion),
                    Divider(height: 1),
                    _InfoRow(label: 'Environment', value: AppEnv.envName),
                  ],
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }

  Future<void> _confirmClear() async {
    final ok = await showDialog<bool>(
      context: context,
      builder: (context) => AlertDialog(
        title: const Text('Clear saved cars?'),
        content: const Text(
          'This removes every car from your saved list on this device. '
          'It cannot be undone.',
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.of(context).pop(false),
            child: const Text('Cancel'),
          ),
          FilledButton(
            onPressed: () => Navigator.of(context).pop(true),
            child: const Text('Clear'),
          ),
        ],
      ),
    );
    if (ok ?? false) {
      final notifier = ref.read(savedCarsProvider.notifier);
      for (final slug in ref.read(savedCarsProvider).toList()) {
        notifier.toggle(slug);
      }
    }
  }
}

class _InfoRow extends StatelessWidget {
  const _InfoRow({required this.label, required this.value});

  final String label;
  final String value;

  @override
  Widget build(BuildContext context) {
    return ListTile(
      title: Text(label, style: AppTypography.bodyM),
      trailing: Text(
        value,
        style: AppTypography.caption.copyWith(color: AppColors.textSecondary),
      ),
    );
  }
}
