import 'package:flutter_test/flutter_test.dart';
import 'package:smartprint/services/in_app_apk_updater.dart';

void main(){
  Map<String,dynamic> manifest()=>{'versionName':'1.1.0','buildNumber':5,'minNativeBuild':4,
    'apkUrl':AndroidUpdate.apkUri.toString(),'sha256':List.filled(64,'a').join(),'releaseNotes':'Native upgrade'};
  test('native fallback only if minimum native build exceeds installed build',(){
    final update=AndroidUpdate.parse(manifest());
    expect(update.requiresNativeUpdate(3),true);
    expect(update.requiresNativeUpdate(4),false);
    expect(update.requiresNativeUpdate(5),false);
    expect(update.requiresNativeUpdate(6),false);
  });
  test('reject external hosts, HTTP, redirect parameters, bad hash and invalid versions',(){
    for(final override in [
      {'apkUrl':'https://github.com/example/app.apk'},
      {'apkUrl':'http://kb-smart-print.pages.dev/downloads/KB-Smart-Print.apk'},
      {'apkUrl':'${AndroidUpdate.apkUri}?redirect=1'},
      {'sha256':'wrong'},
      {'minNativeBuild':6},
      {'buildNumber':0},
    ]){
      expect(()=>AndroidUpdate.parse({...manifest(),...override}),throwsFormatException);
    }
  });
}
