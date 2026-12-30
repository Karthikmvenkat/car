import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:material_ui/material_ui.dart';
import 'package:primedrive4u/app/app.dart';

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();

  // Draw behind the status and navigation bars. Without this the app
  // sits in a letterbox between two system-coloured strips, which is the
  // single clearest tell that a screen is not a native one. AppTheme
  // .overlayStyle makes the bars transparent with dark icons to match.
  await SystemChrome.setEnabledSystemUIMode(SystemUiMode.edgeToEdge);

  // Phone-first portrait, but tablets are free to rotate.
  await SystemChrome.setPreferredOrientations([
    DeviceOrientation.portraitUp,
    DeviceOrientation.portraitDown,
    DeviceOrientation.landscapeLeft,
    DeviceOrientation.landscapeRight,
  ]);

  runApp(const ProviderScope(child: PrimeDrive4UApp()));
}
