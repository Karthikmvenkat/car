/// Route paths from doc 03 section 2. Single source of truth - never
/// hand-write a path string at a call site.
abstract final class Routes {
  // Shell roots
  static const String home = '/';
  static const String explore = '/explore';
  static const String compare = '/compare';
  static const String saved = '/saved';
  static const String profile = '/profile';

  // Pushed onto the active stack
  static const String filters = 'filters';
  static const String filtersFull = '/explore/filters';
  static const String comparePicker = 'picker';
  static const String comparePickerFull = '/compare/picker';
  static const String bodyTypes = '/body-types';
  static const String evHybrid = '/ev-hybrid';

  /// S-15. Test drives, which the dealer arranges.
  static const String demoCars = '/demo-cars';

  /// S-16. Offers, which vary by dealer and city.
  static const String deals = '/deals';

  /// The enquiry form as a page above the shell, so it stacks over a car
  /// rather than replacing it.
  ///
  /// [contact] is the same screen reached from the drawer, inside the Home
  /// branch. This one exists because car details lives on the root
  /// navigator: pushing a branch location from there puts the whole shell
  /// over the car with nothing to go back to.
  static const String enquiry = '/enquiry';

  /// The enquiry for one car, which the form then names.
  static String enquiryFor(String slug) => '$enquiry?car=$slug';
  static const String about = '/about';
  static const String contact = '/contact';
  static const String faqs = '/faqs';
  static const String howItWorks = '/how-it-works';

  // Car details - /car/:slug
  static const String car = '/car';
  static String carDetails(String slug) => '$car/$slug';
  static const String carPattern = '/car/:slug';

  // Auth (fullscreen modal, outside the shell)
  static const String login = '/login';
  static const String register = '/register';
  static const String forgotPassword = '/forgot-password';

  // Profile sub-routes
  static const String enquiries = '/profile/enquiries';
  static const String settings = '/profile/settings';
  static const String notifications = '/profile/notifications';
}
