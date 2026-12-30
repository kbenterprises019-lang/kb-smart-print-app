import 'dart:async';
import 'dart:io';
import 'package:pdfrx/pdfrx.dart';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:uuid/uuid.dart';
import 'models/document.dart';
import 'services/auth_storage.dart';
import 'services/api.dart';
import 'services/recent_prints_store.dart';
import 'screens/reader.dart';
import 'screens/print_settings.dart';
import 'services/update_coordinator.dart';
import 'screens/update_banner.dart';
import 'screens/order_status.dart';
import 'screens/home_corner_open.dart';

void main(){WidgetsFlutterBinding.ensureInitialized();runApp(const KBApp());}
class KBApp extends StatefulWidget {
  const KBApp({super.key});
  @override State<KBApp> createState()=>_KBAppState();
}
class _KBAppState extends State<KBApp> with WidgetsBindingObserver {
  final updates=UpdateCoordinator();
  @override void initState(){super.initState();WidgetsBinding.instance.addObserver(this);unawaited(updates.check());}
  @override void didChangeAppLifecycleState(AppLifecycleState state){if(state==AppLifecycleState.resumed)unawaited(updates.check());}
  @override void dispose(){WidgetsBinding.instance.removeObserver(this);updates.dispose();super.dispose();}
  @override Widget build(BuildContext context)=>MaterialApp(debugShowCheckedModeBanner:false,title:'KB Smart Print',theme:ThemeData(useMaterial3:true,colorSchemeSeed:const Color(0xff174ea6)),home:const CustomerHome(),
    builder:(context,child)=>Column(children:[Expanded(child:child!),UpdateBanner(updates:updates)]));
}
class CustomerHome extends StatefulWidget{
  const CustomerHome({super.key});
  @override State<CustomerHome> createState()=>_CustomerHomeState();
}
class _CustomerHomeState extends State<CustomerHome> with WidgetsBindingObserver {
  final auth=AuthStorage(),store=RecentPrintsStore();
  late final api=Api(auth);
  final channel=const MethodChannel('kb.smartprint/intents');
  final login=TextEditingController(),password=TextEditingController();
  String? owner,error,accountLogin;
  bool loading=true,busy=false,polling=false,register=false,showPassword=false;
  int tab=0,generation=0;
  Document? current;
  Timer? timer;
  HomeDockCorner homeCorner=HomeDockCorner.bottomRight;
  static const _cornerStorage=FlutterSecureStorage(aOptions:AndroidOptions(encryptedSharedPreferences:true));
  static const _cornerKey='kb_home_open_corner';
  bool foreground=true,pollAgain=false;
  final Map<String,OrderPollWindow> pollWindows={};
  final Set<String> paymentLaunched={};
  List<Map<String,Object?>> recents=[];
  List<dynamic> cloud=[],branches=[];
  final Map<String,Map<String,dynamic>> statuses={};
  @override void initState(){
    super.initState();WidgetsBinding.instance.addObserver(this);
    channel.setMethodCallHandler((c)async{if(c.method=='incoming')await incoming();else if(c.method=='incomingError')notice(c.arguments??'Cannot open file');else if(c.method=='workspaceResult')await workspaceResult(Map<String,dynamic>.from(c.arguments as Map));});
    restore();
    unawaited(restoreHomeCorner());
  }
  @override void dispose(){timer?.cancel();WidgetsBinding.instance.removeObserver(this);channel.setMethodCallHandler(null);login.dispose();password.dispose();super.dispose();}
  @override void didChangeAppLifecycleState(AppLifecycleState state){
    foreground=state==AppLifecycleState.resumed;
    if(foreground){incoming();poll();}
    else{timer?.cancel();}
  }
  void notice(Object e){if(mounted)ScaffoldMessenger.of(context).showSnackBar(SnackBar(content:Text('$e')));}
  Future<void> restore()async{
    try{if(await auth.restore()!=null){final s=await api.get('/session');owner='${s['user']['id']}';accountLogin=s['user']['login'] as String;await refresh();}}
    catch(e){if(e is ApiError&&e.status==401)await auth.clear();else error='Cannot reconnect. Sign in again when online.';}
    finally{if(mounted)setState(()=>loading=false);await incoming();await poll();}
  }
  Future<void> signIn()async{
    if(busy)return;
    setState((){busy=true;error=null;});
    try{
      final data=await api.post(register?'/register':'/login',{'login':login.text.trim(),'password':password.text});
      final id='${data['user']['id']}';
      final username=data['user']['login'] as String;
      await auth.save(data['token'] as String);
      if(!mounted)return;setState((){owner=id;accountLogin=username;generation++;password.clear();login.clear();showPassword=false;tab=4;});
      await refresh();await incoming();await poll();
    }catch(e){setState(()=>error='$e');}
    finally{if(mounted)setState(()=>busy=false);}
  }
  Future<void> logout()async{
    final previous=auth.token;
    timer?.cancel();pollWindows.clear();paymentLaunched.clear();pollAgain=false;
    setState((){owner=null;accountLogin=null;generation++;current=null;recents=[];cloud=[];statuses.clear();error=null;busy=false;register=false;showPassword=false;login.clear();password.clear();});
    try{await auth.clear();}
    catch(e){notice('Local logout cleanup failed: $e');}
    if(previous!=null){try{await api.post('/logout',{},token:previous);}catch(_){}}
  }
  Future<void> refresh()async{
    final id=owner,g=generation;if(id==null)return;
    final rows=await store.recent(id);
    if(mounted&&g==generation)setState(()=>recents=rows);
    try{final b=await api.get('/bootstrap');final c=await api.get('/cloud');
      if(mounted&&g==generation)setState((){branches=b['branches'] as List;cloud=c['documents'] as List;});
    }catch(e){notice(e);}
  }
  Future<void> incoming()async{
    if(owner==null)return;
    try{final data=await channel.invokeMapMethod<String,dynamic>('takePending');if(data!=null){final path=data['path'] as String;
      if((data['mime'] as String? ?? '').startsWith('application/vnd.openxmlformats-officedocument.')){
        try{await channel.invokeMethod<void>('openProTools',data);}catch(e){await File(path).delete();rethrow;}
      }else{try{await openSource(path,data['name'] as String);}finally{await File(path).delete();}}}}
    catch(e){notice(e);}
  }
  Future<void> openSource(String path,String name)async{
    final g=generation;final d=await Document.copy(path,name);
    if(mounted&&g==generation&&owner!=null)setState((){current=d;tab=0;});
  }
  Future<void> openProTools()async{
    if(owner==null)return;
    try{await channel.invokeMethod<void>('openProTools');}catch(e){notice(e);}
  }
  Future<void> openWorkspace()async{
    final id=owner;if(id==null)return;
    try{await channel.invokeMethod<void>('openWorkspace',{'owner':id,'login':accountLogin??''});}catch(e){notice(e);}
  }
  Future<void> workspaceResult(Map<String,dynamic> data)async{
    if(owner==null||data['owner']!=owner)return;
    try{
      switch(data['command']){
        case 'pick': await pick();break;
        case 'track': if(mounted)setState(()=>tab=3);await poll();break;
        case 'cloud': if(mounted)setState(()=>tab=2);await refresh();break;
        case 'logout': await logout();break;
        case 'print':
          final file=File(data['path'] as String);
          await openSource(file.path,data['name'] as String);
          await file.delete();
          break;
      }
    }catch(e){notice(e);}
  }
  Future<void> restoreHomeCorner()async{
    try{
      final stored=await _cornerStorage.read(key:_cornerKey);
      if(!mounted||stored==null)return;
      final matches=HomeDockCorner.values.where((c)=>c.name==stored);
      if(matches.isNotEmpty)setState(()=>homeCorner=matches.first);
    }catch(_){}
  }
  Future<void> changeHomeCorner(HomeDockCorner value)async{
    if(!mounted)return;
    setState(()=>homeCorner=value);
    try{await _cornerStorage.write(key:_cornerKey,value:value.name);}catch(_){}
  }
  Future<void> pick({String kind='all'})async{
    if(busy||owner==null)return;
    try{await channel.invokeMethod<void>('pickFile',{'kind':kind});}
    catch(e){notice(e);}
  }
  Future<void> save(Document d,{Map? row})async{
    final id=owner,g=generation;if(id==null||busy)return;
    if(d.cloudId!=null){notice('Already saved to Cloud Drive.');return;}
    setState(()=>busy=true);
    try{final data=await api.upload('/cloud',d);if(g!=generation)return;
      if(row!=null)await store.markCloud(id,row,'${data['id']}');
      if(current?.path==d.path)setState(()=>current=Document(d.path,d.name,d.mime,cloudId:'${data['id']}'));
      notice('Saved to Cloud Drive.');await refresh();
    }catch(e){notice(e);}finally{if(mounted&&g==generation)setState(()=>busy=false);}
  }
  Future<void> openCloud(Map row,{bool printNow=false})async{
    if(busy)return;
    final g=generation;
    setState(()=>busy=true);
    Document? doc;
    int pages=1;
    try{
      doc=await api.cloudOpen(row);
      if(printNow&&doc.pdf){final pdf=await PdfDocument.openFile(doc.path);try{pages=pdf.pages.length;}finally{await pdf.dispose();}}
      if(mounted&&g==generation)setState((){current=doc;tab=0;});
    }catch(e){notice(e);doc=null;}
    finally{if(mounted&&g==generation)setState(()=>busy=false);}
    if(doc!=null&&printNow&&g==generation)await createPrint(doc,pages);
  }
  Future<void> removeCloud(Map row)async{
    final id=owner,g=generation;if(id==null||busy)return;
    setState(()=>busy=true);
    try{
      await api.remove('/cloud/${row['id']}');
      if(g!=generation)return;
      await store.clearCloud(id,'${row['id']}');
      final d=current;
      if(d!=null&&d.cloudId==row['id'])setState(()=>current=Document(d.path,d.name,d.mime));
      await refresh();
    }catch(e){notice(e);}finally{if(mounted&&g==generation)setState(()=>busy=false);}
  }
  Future<void> createPrint(Document doc,int pages)async{
    final id=owner,g=generation;if(id==null||busy)return;
    if(branches.isEmpty)await refresh();
    if(!mounted||g!=generation)return;
    final settings=await showModalBottomSheet<Map<String,dynamic>>(context:context,isScrollControlled:true,builder:(_)=>PrintSettings(pages:pages,branches:branches));
    if(settings==null||g!=generation||busy)return;
    setState(()=>busy=true);
    final request=const Uuid().v4();
    try{
      await store.addPending(id,request,doc);
      final data=await api.upload('/orders',doc,requestId:request,metadata:{'branchId':settings['branchId'],'items':[{'clientId':request,'totalPages':pages,'settings':settings['settings']}]});
      final order=Map<String,dynamic>.from(data['order'] as Map);
      await store.attachOrder(id,request,'${order['id']}');
      if(!mounted||g!=generation)return;
      statuses[request]={...order,'upiUri':data['upiUri']};setState(()=>tab=3);
    }catch(e){if(mounted&&g==generation){notice('$e — Check Orders before repeating.');setState(()=>tab=3);}}
    finally{if(mounted&&g==generation)setState(()=>busy=false);await poll();}
  }
  void schedulePoll(){
    timer?.cancel();
    if(!mounted||!foreground||owner==null)return;
    final dates=pollWindows.values.map((w)=>w.dueAt).whereType<DateTime>().toList()..sort();
    if(dates.isEmpty)return;
    final wait=dates.first.difference(DateTime.now());
    timer=Timer(wait.isNegative?Duration.zero:wait,()=>poll(force:false));
  }
  Future<void> recoverOrder(String request)async{
    if(owner==null||!mounted)return;
    // Recovery only checks the authenticated existing order. Never upload,
    // create a second order, charge, or automatically repeat a payment.
    pollWindows[request]=OrderPollWindow(DateTime.now());
    await poll();
  }
  Future<void> poll({bool force=true})async{
    if(!mounted||!foreground||owner==null)return;
    if(polling){if(force)pollAgain=true;return;}
    final id=owner!,g=generation;
    timer?.cancel();polling=true;
    var retryDatabase=false;
    try{
      final pending=await store.pending(id);
      if(!mounted||g!=generation)return;
      final pendingIds=pending.map((r)=>r['request_id'] as String).toSet();
      pollWindows.removeWhere((key,_)=>!pendingIds.contains(key));
      for(final row in pending){
        if(!mounted||g!=generation||!foreground)return;
        final request=row['request_id'] as String;
        final previous=statuses[request];
        if(previous!=null&&isTerminalOrder(previous))continue;
        final now=DateTime.now();
        final window=pollWindows.putIfAbsent(request,()=>OrderPollWindow(now));
        if(!force&&(window.dueAt==null||window.dueAt!.isAfter(now)))continue;
        try{
          var orderId=row['order_id'] as String?;
          final data=await api.get(orderId==null?'/submissions/$request':'/orders/$orderId');
          if(!mounted||g!=generation)return;
          final orders=data['orders'] as List?;
          if(orders==null||orders.isEmpty)throw const FormatException('Order status unavailable');
          final order=Map<String,dynamic>.from(orders.first as Map);
          final receivedId=order['id'];
          if(receivedId is! String||receivedId.isEmpty||(orderId!=null&&orderId!=receivedId))throw const FormatException('Order identity mismatch');
          orderId=receivedId;await store.attachOrder(id,request,orderId);
          if(!mounted||g!=generation)return;
          final status=<String,dynamic>{...order,'upiUri':data['upiUri'],'_paymentLaunched':paymentLaunched.contains(request)};
          if(order['paymentStatus']=='VERIFIED'&&order['printStatus']=='COMPLETED'){
            await store.complete(id,row,orderId);
            if(!mounted||g!=generation)return;
            pollWindows.remove(request);paymentLaunched.remove(request);
          }else if(isTerminalOrder(status)){
            pollWindows.remove(request);paymentLaunched.remove(request);
          }else if(!window.schedule(DateTime.now())){
            status['_recovery']=true;
          }
          statuses[request]=status;
        }catch(e){
          if(!mounted||g!=generation)return;
          statuses[request]={...?previous,'id':previous?['id']??row['order_id']??request,'_recovery':true,'upiUri':null};
          window.schedule(DateTime.now());
        }
      }
      final rows=await store.recent(id);
      if(mounted&&g==generation)setState(()=>recents=rows);
    }catch(_){retryDatabase=true;if(mounted&&g==generation)notice('Could not check local orders. Retrying safely.');}
    finally{
      polling=false;
      if(mounted&&foreground&&owner!=null){
        if(pollAgain){pollAgain=false;unawaited(poll());}
        else if(retryDatabase){timer=Timer(const Duration(seconds:15),()=>poll());}
        else{schedulePoll();}
      }
    }
  }
  Future<void> pay(String request,String uri)async{
    final order=statuses[request];
    if(order==null||!canPayOrder(order)||paymentLaunched.contains(request))return;
    final g=generation;
    setState((){paymentLaunched.add(request);order['_paymentLaunched']=true;});
    try{await channel.invokeMethod('launchUPI',uri);}
    catch(e){if(mounted&&g==generation){setState((){paymentLaunched.remove(request);if(statuses[request]!=null)statuses[request]!['_paymentLaunched']=false;});notice('No compatible UPI app available: $e');}}
  }
  Widget orderCard(String request,Map<String,dynamic> order){
    final state=mapOrderStatus(order);
    return Card(child:ListTile(
      title:Text('${order['id']}'),
      subtitle:Column(crossAxisAlignment:CrossAxisAlignment.start,children:[
        Text('₹${order['totalAmount']??'—'} · ${order['paymentStatus']??'Unknown'}'),
        const SizedBox(height:6),
        SmartBulbIndicator(state:state,label:orderStatusLabel(order),onRecoverTap:state==PrintBulbState.recoveryNeeded?()=>recoverOrder(request):null),
        if(state==PrintBulbState.recoveryNeeded||state==PrintBulbState.verifyingPayment)
          TextButton(onPressed:()=>recoverOrder(request),child:const Text('Check existing order — do not pay again')),
      ]),
      trailing:canPayOrder(order)?FilledButton(onPressed:()=>pay(request,order['upiUri'] as String),child:const Text('Pay UPI')):null,
    ));
  }
  @override Widget build(BuildContext context){
    if(loading)return const Scaffold(body:Center(child:CircularProgressIndicator()));
    if(owner==null)return Scaffold(body:SafeArea(child:Center(child:SingleChildScrollView(padding:const EdgeInsets.all(28),child:Column(mainAxisSize:MainAxisSize.min,children:[
      const Icon(Icons.print_rounded,size:62),Text('KB Smart Print',style:Theme.of(context).textTheme.headlineMedium),
      const SizedBox(height:28),TextField(controller:login,decoration:InputDecoration(labelText:register?'Unique username':'Username, phone or email'),autocorrect:false),
      TextField(controller:password,obscureText:!showPassword,autocorrect:false,enableSuggestions:false,decoration:InputDecoration(labelText:'Password',suffixIcon:IconButton(tooltip:showPassword?'Hide password':'Show password',icon:Icon(showPassword?Icons.visibility_off:Icons.visibility),onPressed:()=>setState(()=>showPassword=!showPassword)))),
      if(error!=null)Text(error!,style:const TextStyle(color:Colors.red)),const SizedBox(height:16),
      FilledButton(onPressed:busy?null:signIn,child:Text(register?'Create account':'Login')),
      TextButton(onPressed:()=>setState(()=>register=!register),child:Text(register?'Back to login':'Create a customer account')),
      if(register)const Text('Choose a unique username. Use at least 6 characters for your password, including letters, numbers and symbols; a longer password is recommended.'),
    ])))));
    final Widget body=switch(tab){
      0=>current==null?HomeCornerOpenOverlay(child:const Center(child:Text('Open a document to start printing.')),corner:homeCorner,onCornerChanged:changeHomeCorner,onOpenPdf:()=>pick(kind:'pdf'),onOpenImage:()=>pick(kind:'image'),onOpenAny:()=>pick(),enabled:!busy):Reader(key:ValueKey(current!.path),doc:current!,printDocument:(pages)=>createPrint(current!,pages),save:()=>save(current!)),
      1=>recents.isEmpty?const Center(child:Text('No newly printed documents.')):ListView(children:recents.map((r)=>Card(child:ListTile(title:Text('${r['name']}'),subtitle:const Text('Printed • verified'),onTap:()=>setState((){current=store.document(r);tab=0;}),trailing:Wrap(children:[IconButton(tooltip:'Save to Cloud Drive',onPressed:busy?null:()=>save(store.document(r),row:r),icon:const Icon(Icons.cloud_upload_outlined)),IconButton(tooltip:'Delete',onPressed:()async{if(current?.path==r['path'])setState(()=>current=null);await store.deleteRecent(owner!,r);await refresh();},icon:const Icon(Icons.delete_outline))])))).toList()),
      2=>cloud.isEmpty?const Center(child:Text('No documents saved.')):ListView(children:cloud.map((r)=>Card(child:Padding(padding:const EdgeInsets.all(12),child:Column(crossAxisAlignment:CrossAxisAlignment.start,children:[
        Text('${r['name']}',style:Theme.of(context).textTheme.titleMedium),
        Wrap(spacing:8,children:[
          TextButton.icon(onPressed:busy?null:()=>openCloud(r as Map),icon:const Icon(Icons.picture_as_pdf),label:const Text('Open in Reader')),
          TextButton.icon(onPressed:busy?null:()=>openCloud(r as Map,printNow:true),icon:const Icon(Icons.print),label:const Text('Print')),
          TextButton.icon(onPressed:busy?null:()=>removeCloud(r as Map),icon:const Icon(Icons.delete_outline),label:const Text('Remove from Cloud Drive')),
        ])
      ])))).toList()),
      4=>ListView(padding:const EdgeInsets.all(20),children:[
        const CircleAvatar(radius:34,child:Icon(Icons.person,size:36)),
        const SizedBox(height:12),
        Center(child:Text(accountLogin??'Customer account',style:Theme.of(context).textTheme.titleLarge)),
        const Center(child:Text('Signed in to KB Smart Print')),
        const SizedBox(height:24),
        ListTile(leading:const Icon(Icons.folder_open),title:const Text('Print files'),onTap:()=>setState(()=>tab=0)),
        ListTile(leading:const Icon(Icons.apps),title:const Text('Word, PDF, Excel and PowerPoint'),onTap:busy?null:openProTools),
        ListTile(leading:const Icon(Icons.cloud_outlined),title:const Text('Cloud Drive'),onTap:(){setState(()=>tab=2);refresh();}),
        ListTile(leading:const Icon(Icons.history),title:const Text('Recent Printed'),onTap:()=>setState(()=>tab=1)),
        ListTile(leading:const Icon(Icons.logout),title:const Text('Logout'),onTap:logout),
      ]),
      _=>statuses.isEmpty?const Center(child:Text('No active orders.')):ListView(children:statuses.entries.map((entry)=>orderCard(entry.key,entry.value)).toList()),
    };
    return Scaffold(appBar:AppBar(title:const Text('KB Smart Print'),actions:[IconButton(tooltip:'Pro Tools',onPressed:busy?null:openProTools,icon:const Icon(Icons.edit_document)),IconButton(tooltip:'Original tools',onPressed:busy?null:openWorkspace,icon:const Icon(Icons.apps)),IconButton(tooltip:'Open document',onPressed:busy?null:pick,icon:const Icon(Icons.folder_open)),TextButton.icon(onPressed:logout,icon:const Icon(Icons.logout),label:const Text('Logout'))]),body:Column(children:[if(busy)const LinearProgressIndicator(),Expanded(child:body)]),bottomNavigationBar:NavigationBar(selectedIndex:tab,onDestinationSelected:(i){setState(()=>tab=i);if(i==2)refresh();if(i==3)poll();},destinations:const [NavigationDestination(icon:Icon(Icons.picture_as_pdf),label:'Print'),NavigationDestination(icon:Icon(Icons.history),label:'Recent Printed'),NavigationDestination(icon:Icon(Icons.cloud_outlined),label:'Cloud Drive'),NavigationDestination(icon:Icon(Icons.receipt_long),label:'Orders'),NavigationDestination(icon:Icon(Icons.person_outline),label:'Profile')]));
  }
}
