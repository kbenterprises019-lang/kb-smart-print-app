import 'dart:convert';
import 'dart:io';
import 'package:http/http.dart' as http;
import 'package:http_parser/http_parser.dart';
import '../models/document.dart';
import 'auth_storage.dart';

class ApiError implements Exception {
  final int status;
  final String message;
  ApiError(this.status,this.message);
  @override String toString()=>message;
}
class Api {
  static const base = String.fromEnvironment('KB_API_BASE',defaultValue:'https://kb-smart-print-api.kbenterprises019.workers.dev');
  final AuthStorage auth;
  Api(this.auth);
  Uri uri(String route)=>Uri.parse('$base/api/mobile$route');
  Map<String,String> headers(String? token)=>{if(token!=null)'Authorization':'Bearer $token'};
  Map<String,dynamic> decode(http.Response r) {
    Map<String,dynamic> data;
    try {data=Map<String,dynamic>.from(jsonDecode(r.body) as Map);}
    catch(_){throw ApiError(r.statusCode,'Service unavailable.');}
    if(r.statusCode<200 || r.statusCode>=300) throw ApiError(r.statusCode,'${data['error']??'Request failed'}');
    return data;
  }
  Future<Map<String,dynamic>> get(String route) async=>decode(await http.get(uri(route),headers:headers(auth.token)).timeout(const Duration(seconds:25)));
  Future<Map<String,dynamic>> post(String route,Map<String,dynamic> data,{String? token}) async=>decode(await http.post(uri(route),headers:{...headers(token??auth.token),'Content-Type':'application/json'},body:jsonEncode(data)).timeout(const Duration(seconds:25)));
  Future<Map<String,dynamic>> remove(String route) async=>decode(await http.delete(uri(route),headers:headers(auth.token)).timeout(const Duration(seconds:25)));
  Future<Map<String,dynamic>> upload(String route,Document d,{Map<String,dynamic>? metadata,String? requestId}) async {
    final r=http.MultipartRequest('POST',uri(route));
    r.headers.addAll(headers(auth.token));
    if(requestId!=null)r.headers['X-Request-ID']=requestId;
    if(metadata!=null)r.fields['metadata']=jsonEncode(metadata);
    r.files.add(await http.MultipartFile.fromPath(metadata==null?'file':'files',d.path,filename:d.name,contentType:MediaType.parse(d.mime)));
    return decode(await http.Response.fromStream(await r.send().timeout(const Duration(seconds:90))).timeout(const Duration(seconds:90)));
  }
  Future<Document> cloudOpen(Map item) async {
    final r=await http.get(uri('/cloud/${item['id']}'),headers:headers(auth.token)).timeout(const Duration(seconds:60));
    if(r.statusCode!=200)throw ApiError(r.statusCode,'Cloud document unavailable.');
    final tmp=await Directory.systemTemp.createTemp('kbcloud');
    try {
      final f=File('${tmp.path}/document');
      await f.writeAsBytes(r.bodyBytes);
      return await Document.copy(f.path,'${item['name']}',cloudId:'${item['id']}');
    } finally {await tmp.delete(recursive:true);}
  }
}
