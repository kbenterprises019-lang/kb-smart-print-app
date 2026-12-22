import 'dart:io';
import 'package:flutter_test/flutter_test.dart';
import 'package:sqflite_common_ffi/sqflite_ffi.dart';
import 'package:smartprint/services/recent_prints_store.dart';

void main(){
  test('FIFO cap, deduplication, manual deletion and customer isolation',()async{
    sqfliteFfiInit();
    databaseFactory=databaseFactoryFfi;
    final tmp=await Directory.systemTemp.createTemp('kb_recent_test');
    await databaseFactory.setDatabasesPath(tmp.path);
    final store=RecentPrintsStore();
    expect(await store.recent('alice'),isEmpty);
    for(var i=0;i<6;i++){
      final file=File('${tmp.path}/$i.pdf');
      await file.writeAsString('local test');
      await store.complete('alice',{'request_id':'r$i','path':file.path,'name':'$i.pdf','mime':'application/pdf'},'o$i');
    }
    final entries=await store.recent('alice');
    expect(entries.map((r)=>r['order_id']).toList(),['o5','o4','o3','o2','o1']);
    expect(await File('${tmp.path}/0.pdf').exists(),false);
    await store.deleteRecent('alice',entries.first);
    expect(await File('${tmp.path}/5.pdf').exists(),false);
    await store.complete('alice',{'request_id':'r5','path':'${tmp.path}/5.pdf','name':'5.pdf','mime':'application/pdf'},'o5');
    expect((await store.recent('alice')).length,4);
    expect(await store.recent('bob'),isEmpty);
    await store.clearRecent('alice');
    expect(await store.recent('alice'),isEmpty);
    await (await store.db).close();
    await tmp.delete(recursive:true);
  });
}
