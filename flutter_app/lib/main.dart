import 'package:flutter/material.dart';
import 'package:flutter_localizations/flutter_localizations.dart';
import 'screens/explore_screen.dart';
import 'screens/home_screen.dart';
import 'screens/my_garden_screen.dart';
import 'screens/onboarding_screen.dart';
import 'screens/scanner_screen.dart';
import 'screens/settings_screen.dart';
import 'state/app_controller.dart';
import 'theme/app_theme.dart';

void main() {
  WidgetsFlutterBinding.ensureInitialized();
  runApp(const NabtatiApp());
}

class NabtatiApp extends StatefulWidget {
  const NabtatiApp({super.key});

  @override
  State<NabtatiApp> createState() => _NabtatiAppState();
}

class _NabtatiAppState extends State<NabtatiApp> {
  final AppController _controller = AppController();

  @override
  void initState() {
    super.initState();
    _controller.addListener(_onChanged);
    _controller.init();
  }

  void _onChanged() {
    if (mounted) setState(() {});
  }

  @override
  void dispose() {
    _controller.removeListener(_onChanged);
    _controller.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'نبتتي - My Plant Studio',
      debugShowCheckedModeBanner: false,
      locale: const Locale('ar'),
      supportedLocales: const [Locale('ar')],
      localizationsDelegates: const [
        GlobalMaterialLocalizations.delegate,
        GlobalWidgetsLocalizations.delegate,
        GlobalCupertinoLocalizations.delegate,
      ],
      themeMode: _controller.isDark ? ThemeMode.dark : ThemeMode.light,
      theme: buildLightTheme(),
      darkTheme: buildDarkTheme(),
      builder: (context, child) => Directionality(
        textDirection: TextDirection.rtl,
        child: child ?? const SizedBox.shrink(),
      ),
      home: !_controller.hydrated
          ? const Scaffold(body: Center(child: CircularProgressIndicator()))
          : !_controller.settings.onboardingCompleted
              ? OnboardingScreen(controller: _controller)
              : _MainShell(controller: _controller),
    );
  }
}

class _MainShell extends StatelessWidget {
  final AppController controller;
  const _MainShell({required this.controller});

  @override
  Widget build(BuildContext context) {
    final c = controller;
    final screens = [
      HomeScreen(controller: c),
      MyGardenScreen(controller: c),
      ScannerScreen(controller: c),
      ExploreScreen(controller: c),
      SettingsScreen(controller: c),
    ];

    return Scaffold(
      appBar: AppBar(
        title: Row(
          children: [
            ClipRRect(
              borderRadius: BorderRadius.circular(10),
              child: Image.asset('assets/images/app_icon_leaf_1798790171956.jpg', width: 32, height: 32, fit: BoxFit.cover),
            ),
            const SizedBox(width: 10),
            const Text('نبتتي', style: TextStyle(fontWeight: FontWeight.w800)),
          ],
        ),
        actions: [
          IconButton(
            tooltip: c.isDark ? 'الوضع النهاري' : 'الوضع الليلي',
            onPressed: () => c.toggleTheme(),
            icon: Icon(c.isDark ? Icons.wb_sunny_rounded : Icons.nightlight_round),
          ),
        ],
      ),
      body: IndexedStack(
        index: c.currentTab,
        children: screens,
      ),
      bottomNavigationBar: NavigationBar(
        selectedIndex: c.currentTab,
        onDestinationSelected: (idx) => c.setTab(idx),
        destinations: const [
          NavigationDestination(icon: Icon(Icons.home_rounded), label: 'الرئيسية'),
          NavigationDestination(icon: Icon(Icons.local_florist_rounded), label: 'نباتاتي'),
          NavigationDestination(icon: Icon(Icons.camera_alt_rounded), label: 'الكاميرا'),
          NavigationDestination(icon: Icon(Icons.explore_rounded), label: 'استكشف'),
          NavigationDestination(icon: Icon(Icons.settings_rounded), label: 'الإعدادات'),
        ],
      ),
    );
  }
}
