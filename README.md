# KB Smart Print App — Android preview

Standalone Android preview of the app's React interface and local document tools.
For real orders, print checkout, tracking and staff login open the existing production portal at https://kb-smart-print.pages.dev/. The preview does not collect payment or transfer local files to the portal; upload files in the live portal. The displayed sample documents are examples. AI features require a configured backend.

## Build
The Android preview is built and APK signature-checked by GitHub Actions. It uses the Android debug signing configuration, **not a permanent production signing key**. It may require Android's normal sideload confirmation. No security settings should be bypassed. Future production-signed builds may need a fresh installation. Direct file transfer, permanent signing and physical printing through the new native app remain future work.

The website and Windows print agent are separate from this repository.
