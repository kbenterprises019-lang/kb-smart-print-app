import 'dart:io';
import 'package:sqflite/sqflite.dart';
import 'package:path/path.dart' as p;
import '../models/document.dart';

class RecentPrintsStore {
  Future<Database>? _database;
  Future<Database> get db=>_database??=_open();
  Future<Database> _open() async=>openDatabase(p.join(await getDatabasesPath(),'kb_customer.db'),version:1,onCreate:(d,v)async{
    await d.execute('CREATE TABLE recent(seq INTEGER PRIMARY KEY AUTOINCREMENT,owner TEXT NOT NULL,order_id TEXT NOT NULL,name TEXT NOT NULL,path TEXT NOT NULL,mime TEXT NOT NULL,cloud_id TEXT, UNIQUE(owner,order_id))');
    await d.execute('CREATE TABLE processed(owner TEXT NOT NULL,order_id TEXT NOT NULL,PRIMARY KEY(owner,order_id))');
    await d.execute('CREATE TABLE pending(owner TEXT NOT NULL,request_id TEXT NOT NULL,order_id TEXT,name TEXT NOT NULL,path TEXT NOT NULL,mime TEXT NOT NULL,cloud_id TEXT,PRIMARY KEY(owner,request_id))');
  });
  Document document(Map row)=>Document(row['path'] as String,row['name'] as String,row['mime'] as String,cloudId:row['cloud_id'] as String?);
  Future<List<Map<String,Object?>>> recent(String owner)async=>(await db).query('recent',where:'owner=?',whereArgs:[owner],orderBy:'seq DESC',limit:5);
  Future<List<Map<String,Object?>>> pending(String owner)async=>(await db).query('pending',where:'owner=?',whereArgs:[owner]);
  Future<void> addPending(String owner,String id,Document d)async {
    final copy=await Document.copy(d.path,d.name,cloudId:d.cloudId);
    await (await db).insert('pending',{'owner':owner,'request_id':id,'name':copy.name,'path':copy.path,'mime':copy.mime,'cloud_id':copy.cloudId});
  }
  Future<void> attachOrder(String owner,String request,String order)async{await(await db).update('pending',{'order_id':order},where:'owner=? AND request_id=?',whereArgs:[owner,request]);}
  Future<void> complete(String owner,Map row,String order)async{
    final d=await db;
    final deleted=await d.transaction((t)async{
      final found=await t.query('processed',where:'owner=? AND order_id=?',whereArgs:[owner,order]);
      if(found.isNotEmpty)return <Map<String,Object?>>[];
      await t.insert('processed',{'owner':owner,'order_id':order});
      await t.insert('recent',{'owner':owner,'order_id':order,'path':row['path'],'name':row['name'],'mime':row['mime'],'cloud_id':row['cloud_id']});
      await t.delete('pending',where:'owner=? AND request_id=?',whereArgs:[owner,row['request_id']]);
      final excess=await t.query('recent',where:'owner=?',whereArgs:[owner],orderBy:'seq DESC',offset:5,limit:100000);
      for(final x in excess){await t.delete('recent',where:'seq=?',whereArgs:[x['seq']]);}
      return excess;
    });
    for(final x in deleted){await _deleteFile(x);}
  }
  Future<void> _deleteFile(Map row)async{
    // Cloud storage is independent of the local print copy.
    final f=File(row['path'] as String);
    if(await f.exists())await f.delete();
  }
  Future<void> deleteRecent(String owner,Map row)async{
    await(await db).delete('recent',where:'owner=? AND seq=?',whereArgs:[owner,row['seq']]);
    await _deleteFile(row);
  }
  Future<void> clearRecent(String owner)async{
    final rows=await recent(owner);
    await(await db).delete('recent',where:'owner=?',whereArgs:[owner]);
    for(final x in rows){await _deleteFile(x);}
  }
  Future<void> clearCloud(String owner,String id)async{
    final connection=await db;
    await connection.transaction((t)async{
      await t.update('recent',{'cloud_id':null},where:'owner=? AND cloud_id=?',whereArgs:[owner,id]);
      await t.update('pending',{'cloud_id':null},where:'owner=? AND cloud_id=?',whereArgs:[owner,id]);
    });
  }
  Future<void> markCloud(String owner,Map row,String id)async{
    await(await db).update('recent',{'cloud_id':id},where:'owner=? AND seq=?',whereArgs:[owner,row['seq']]);
  }
}
