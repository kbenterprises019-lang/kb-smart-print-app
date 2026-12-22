import 'dart:convert';
import 'dart:io';
import 'package:crypto/crypto.dart';
import 'package:flutter/services.dart';
import 'package:path_provider/path_provider.dart';

/// The updater never follows redirects or accepts arbitrary package URLs.
class AndroidUpdate {
  static final manifestUri=Uri.parse('https://kb-smart-print.pages.dev/updates/android.json');
  static final apkUri=Uri.parse('https://kb-smart-print.pages.dev/downloads/KB-Smart-Print.apk');
  final String versionName,sha256,releaseNotes;
  final int buildNumber,minNativeBuild;
  final Uri url;
  const AndroidUpdate._(this.versionName,this.buildNumber,this.minNativeBuild,this.url,this.sha256,this.releaseNotes);
  factory AndroidUpdate.parse(Map<String,dynamic> json){
    final name=json['versionName'],build=json['buildNumber'],min=json['minNativeBuild'],hash=json['sha256'],notes=json['releaseNotes'],url=json['apkUrl'];
    if(name is! String||name.isEmpty||name.length>64||build is! int||min is! int||min<1||build<min||build>2100000000||
       hash is! String||!RegExp(r'^[a-fA-F0-9]{64}$').hasMatch(hash)||notes is! String||notes.length>4000||url!=apkUri.toString()){
      throw const FormatException('Invalid update manifest.');
    }
    return AndroidUpdate._(name,build,min,apkUri,hash.toLowerCase(),notes);
  }
  bool requiresNativeUpdate(int installed)=>buildNumber>installed&&minNativeBuild>installed;
}

class InAppApkUpdater {
  static const _native=MethodChannel('kb.smartprint/updates');
  static const _maxApk=300*1024*1024;
  Future<int> installedBuild() async => (await _native.invokeMethod<int>('installedBuild'))!;
  Future<HttpClientResponse> _get(HttpClient client,Uri uri) async{
    final req=await client.getUrl(uri).timeout(const Duration(seconds:20));
    req.followRedirects=false;
    req.headers.set(HttpHeaders.acceptEncodingHeader,'identity');
    final response=await req.close().timeout(const Duration(seconds:30));
    if(response.statusCode!=200)throw HttpException('Update service returned ${response.statusCode}');
    return response;
  }
  Future<AndroidUpdate?> check() async{
    if(!Platform.isAndroid)return null;
    final installed=await installedBuild();
    final client=HttpClient()..connectionTimeout=const Duration(seconds:20);
    try{
      final response=await _get(client,AndroidUpdate.manifestUri);
      if(response.contentLength>16384)throw const FormatException('Manifest is too large.');
      final bytes=<int>[];
      await for(final chunk in response.timeout(const Duration(seconds:20))){
        bytes.addAll(chunk);if(bytes.length>16384)throw const FormatException('Manifest is too large.');
      }
      final release=AndroidUpdate.parse(Map<String,dynamic>.from(jsonDecode(utf8.decode(bytes)) as Map));
      return release.requiresNativeUpdate(installed)?release:null;
    }finally{client.close(force:true);}
  }
  Future<File> download(AndroidUpdate release,void Function(double?) progress) async{
    final installed=await installedBuild();
    if(!release.requiresNativeUpdate(installed))throw StateError('This release is not a newer native build.');
    final root=await getTemporaryDirectory();
    final dir=await Directory('${root.path}/updates').create(recursive:true);
    final file=File('${dir.path}/kb-update-${release.buildNumber}.apk');
    final partial=File('${file.path}.part');
    if(await file.exists())await file.delete();
    if(await partial.exists())await partial.delete();
    final client=HttpClient()..connectionTimeout=const Duration(seconds:20);
    IOSink? sink;
    try{
      final response=await _get(client,release.url);
      if(response.headers.contentType?.mimeType!='application/vnd.android.package-archive')throw const FormatException('Invalid APK content type.');
      final length=response.contentLength;
      if(length>_maxApk||length==0)throw const FormatException('Invalid APK size.');
      sink=partial.openWrite();
      var received=0;
      await for(final chunk in response.timeout(const Duration(seconds:45))){
        received+=chunk.length;
        if(received>_maxApk)throw const FormatException('APK exceeds size limit.');
        sink.add(chunk);
        await sink.flush();
        progress(length>0?(received/length).clamp(0.0,1.0).toDouble():null);
      }
      await sink.close();sink=null;
      if(received==0||(length>0&&length!=received))throw const FormatException('Incomplete APK.');
      final digest=(await sha256.bind(partial.openRead()).first).toString();
      if(digest!=release.sha256)throw const FormatException('Update integrity check failed.');
      return await partial.rename(file.path);
    }catch(_){
      if(sink!=null){try{await sink.close();}catch(_){}}
      if(await partial.exists())await partial.delete();
      if(await file.exists())await file.delete();
      rethrow;
    }finally{client.close(force:true);}
  }
  Future<String> install(AndroidUpdate release,File file) async{
    // Native side independently checks digest, installed identity, signer and version.
    return await _native.invokeMethod<String>('install',{
      'path':file.path,'buildNumber':release.buildNumber,'sha256':release.sha256,
    })??'unknown';
  }
  Future<void> allowInstall() async=>_native.invokeMethod<void>('openInstallSettings');
}
