import 'package:flutter_test/flutter_test.dart';
import 'package:http/http.dart' as http;
import 'package:smartprint/services/api.dart';

class RecordingClient extends http.BaseClient {
  final Future<http.StreamedResponse> Function(http.BaseRequest) handler;
  RecordingClient(this.handler);
  @override Future<http.StreamedResponse> send(http.BaseRequest request)=>handler(request);
}
void main(){
  final origin=Uri.parse('https://kb-smart-print-api.kbenterprises019.workers.dev');
  test('authenticated requests do not follow redirects',()async{
    final client=DirectApiClient(origin,inner:RecordingClient((request)async{
      expect(request.followRedirects,isFalse);
      expect(request.headers['authorization'],'Bearer example');
      return http.StreamedResponse(const Stream<List<int>>.empty(),302,headers:{'location':'https://other.example/'});
    }));
    final res=await client.get(origin.resolve('/api/mobile/session'),headers:{'Authorization':'Bearer example'});
    expect(res.statusCode,302);
    client.close();
  });
  test('rejects non-HTTPS and external destinations before network access',()async{
    final client=DirectApiClient(origin,inner:RecordingClient((_)async=>throw StateError('Network must not be called')));
    for(final target in ['http://${origin.host}/api/mobile/session','https://other.example/api/mobile/session','https://${origin.host}/api/admin/overview']){
      await expectLater(client.get(Uri.parse(target)),throwsFormatException);
    }
    client.close();
  });
}
