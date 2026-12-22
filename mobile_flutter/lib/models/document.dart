import 'dart:io';
import 'package:path/path.dart' as p;
import 'package:path_provider/path_provider.dart';
import 'package:uuid/uuid.dart';

class Document {
  final String path, name, mime;
  final String? cloudId;
  const Document(this.path, this.name, this.mime, {this.cloudId});
  bool get pdf => mime == 'application/pdf';
  static String mimeFor(String name) => switch(p.extension(name).toLowerCase()) {
    '.pdf' => 'application/pdf', '.jpg' || '.jpeg' => 'image/jpeg',
    '.png' => 'image/png', '.webp' => 'image/webp',
    _ => throw FormatException('Unsupported file format'),
  };
  static Future<Document> copy(String source, String name, {String? cloudId}) async {
    final mime = mimeFor(name);
    final f = File(source);
    if(await f.length() > 10*1024*1024) throw FormatException('Maximum file size: 10 MB.');
    final root = await getApplicationDocumentsDirectory();
    final dir = await Directory(p.join(root.path,'documents')).create(recursive:true);
    final target = p.join(dir.path, '${const Uuid().v4()}${p.extension(name)}');
    await f.copy(target);
    return Document(target,p.basename(name),mime,cloudId:cloudId);
  }
}
