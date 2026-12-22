import 'package:flutter_secure_storage/flutter_secure_storage.dart';

class AuthStorage {
  static const _storage = FlutterSecureStorage(
    aOptions: AndroidOptions(encryptedSharedPreferences: true),
  );
  static const _key = 'customer_session';
  String? token;
  Future<String?> restore() async => token = await _storage.read(key: _key);
  Future<void> save(String value) async {
    await _storage.write(key: _key, value: value);
    token = value;
  }
  Future<void> clear() async {
    token = null;
    await _storage.delete(key: _key);
  }
}
