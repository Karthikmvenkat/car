/// Build-time configuration, supplied with
/// `--dart-define-from-file=config/<env>.json`.
///
/// Nothing secret belongs here - anything in a Flutter binary is public
/// (doc 02 section 4.3).
abstract final class AppEnv {
  static const String apiBaseUrl = String.fromEnvironment(
    'API_BASE_URL',
    defaultValue: 'http://10.0.2.2:4000/api',
  );

  static const String envName = String.fromEnvironment(
    'ENV_NAME',
    defaultValue: 'dev',
  );

  static const bool enableLogging = bool.fromEnvironment(
    'ENABLE_LOGGING',
    defaultValue: true,
  );

  /// App version. Keep in step with `version:` in pubspec.yaml.
  static const String appVersion = String.fromEnvironment(
    'APP_VERSION',
    defaultValue: '0.1.0+1',
  );

  static bool get isProd => envName == 'prod';
}
