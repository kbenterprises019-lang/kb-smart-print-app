# KB Smart Print — native Android customer application

This is the Flutter customer app, not the existing Capacitor browser-handoff preview.
The website and Windows print agent remain separate.

## Build
Requires Flutter 3.50 / Dart 3.14+, Android SDK, JDK 17. The GitHub Actions workflow
generates the standard Android project wrapper and icon/theme resources with
`flutter create`, then overlays the checked-in Android manifest, activity and
Gradle release configuration script. For local builds follow the same scaffold step.

```sh
flutter create --platforms=android --org com.kbenterprises --project-name smartprint /tmp/kb-scaffold
cp -a android/. /tmp/kb-scaffold/android/
cp -a /tmp/kb-scaffold/android/. android/
python release/configure_gradle.py
flutter pub get
flutter analyze
flutter test
flutter build apk --release
```

Production: set repository Actions secrets ANDROID_KEYSTORE_BASE64,
ANDROID_KEYSTORE_PASSWORD, ANDROID_KEY_ALIAS, ANDROID_KEY_PASSWORD using an
owner-controlled permanent Android signing key. Never commit this key.
Dispatch Native Flutter Android with publish=true only after backend and device
validation. The workflow verifies the APK signature before publishing the single
KB-Smart-Print.apk asset. Builds lacking the signing secrets are not releases.

## API and deployment
The website repository's mobile-flutter-backend branch adds /api/mobile routes.
Deploy the Worker before distributing this app. Password-based accounts use
phone/email as an unverified account identifier (not an OTP or ownership check).
The app stores the bearer session in encrypted Android storage and never includes
staff/admin controls. Its UPI intent only launches an installed payer; actual
payment verification and print completion come from the existing queue API.
One file per order, up to 10 MB in this initial native integration.
Cloud Drive is an explicit save only; storage quota 100 MB per customer.
Existing print status must be VERIFIED payment and COMPLETED print before
the SQLite recent list is populated. Recent list is cleared on explicit login.

The Pages function streams the configured signed release asset (no redirect).
Set KB_ANDROID_APK_URL to the immutable signed release asset URL after release.
The existing Windows installer route is unchanged.

## Validation required before release
Check on a real Android device: cold/warm PDF VIEW and WhatsApp SEND; offline
reader rendering, navigation/search; logout; UPI app return and actual verified
payment; branch queue completion; six newly completed orders and manual delete;
Cloud Drive account isolation and removal; direct APK download signature and
headers. No actual paid order or physical print has been created by this build.
