import 'dart:async';
import 'dart:io';
import 'package:flutter/services.dart';
import 'package:flutter/foundation.dart';
import 'package:shorebird_code_push/shorebird_code_push.dart';
import 'in_app_apk_updater.dart';

/// Separate from customer state: no session, SQLite, or Cloud Drive writes.
class UpdateCoordinator extends ChangeNotifier {
  final _patch=ShorebirdUpdater();
  final _apk=InAppApkUpdater();
  bool patchReady=false,checking=false,downloading=false,installing=false,needsPermission=false;
  bool _disposed=false,_resumeInstall=false;
  double? progress;
  String? error;
  AndroidUpdate? release;
  File? _file;
  void _changed(){if(!_disposed)notifyListeners();}
  Future<void> check()async{
    if(_disposed)return;
    // Re-enter the installer exactly once when Android Settings returns.
    if(_resumeInstall&&!downloading&&!installing){
      _resumeInstall=false;
      await downloadAndInstall();
    }
    if(_disposed||checking)return;
    checking=true;
    try{
      await Future.wait([_checkPatch(),_checkNative()]);
    }finally{checking=false;_changed();}
  }
  Future<void> _checkPatch()async{
    try{
      if(!_patch.isAvailable)return;
      final status=await _patch.checkForUpdate(track:UpdateTrack.stable);
      if(status==UpdateStatus.outdated)await _patch.update(track:UpdateTrack.stable);
      final current=(await _patch.readCurrentPatch())?.number??0;
      final next=(await _patch.readNextPatch())?.number;
      patchReady=next!=null&&current!=next;
      _changed();
    }catch(_){/* Offline or interrupted: retry on next resume. */}
  }
  Future<void> _checkNative()async{
    if(downloading||installing||_file!=null)return;
    try{release=await _apk.check();_changed();}catch(_){/* Do not interrupt printing. */}
  }
  Future<void> downloadAndInstall()async{
    final selected=release;
    if(selected==null||downloading||installing)return;
    error=null;needsPermission=false;_resumeInstall=false;
    try{
      if(_file==null||!await _file!.exists()){
        downloading=true;progress=0;_changed();
        _file=await _apk.download(selected,(value){progress=value;_changed();});
      }
      downloading=false;installing=true;_changed();
      final result=await _apk.install(selected,_file!);
      if(result=='permission_required'){needsPermission=true;}
      else{
        _file=null;
        if(result=='installed'){
          final installed=await _apk.installedBuild();
          if(installed>=selected.buildNumber){release=null;error=null;}
          else{error='Android is finishing the update. Reopen the app after installation.';}
        }else{error='Android installation was cancelled or not completed. Tap Update again.';}
      }
    }catch(e){
      if(e is PlatformException){
        error=e.code=='VERIFY'?'Android rejected the APK identity, version or signature. Your current app and data are safe.':e.code=='INSTALL'?'Android installer could not open. Try again.':'Android update error (${e.code}). Try again.';
      }else if(e is FormatException){error='The downloaded update failed its integrity or size check. Try again.';}
      else if(e is SocketException||e is HttpException||e is TimeoutException){error='Download interrupted. Check your network and try again.';}
      else{error='Update could not complete. Try again.';}
      try{if(_file!=null&&await _file!.exists())await _file!.delete();}catch(_){}
      _file=null;
    }finally{downloading=false;installing=false;_changed();}
  }
  Future<void> allowInstall()async{
    if(!needsPermission||downloading||installing)return;
    _resumeInstall=true;error=null;_changed();
    try{await _apk.allowInstall();}
    catch(_){_resumeInstall=false;error='Android installation permission is unavailable.';_changed();}
  }
  Future<void> discard()async{
    if(downloading||installing)return;
    try{if(_file!=null&&await _file!.exists())await _file!.delete();}catch(_){}
    _file=null;needsPermission=false;_resumeInstall=false;error=null;_changed();
  }
  @override void dispose(){_disposed=true;super.dispose();}
}
