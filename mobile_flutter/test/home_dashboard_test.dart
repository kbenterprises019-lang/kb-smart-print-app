import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:smartprint/screens/home_dashboard.dart';

void main(){
  test('every dashboard tool id is unique and matches a separate entry point',(){
    final ids=[...officeTools,...utilityTools].map((t)=>t.id).toList();
    expect(ids.toSet().length,ids.length);
    expect(ids,containsAll(['pdf','word','excel','ppt','ocr','voice']));
    expect(ids,isNot(contains('scanner'))); // Scan Doc lives on Home only.
    expect(ids,isNot(contains('editpdf'))); // PDF Studio owns read/edit.
  });
  testWidgets('home has a single upload action and launches the selected tool', (tester)async{
    await tester.binding.setSurfaceSize(const Size(390,844));
    addTearDown(()=>tester.binding.setSurfaceSize(null));
    var uploads=0,scans=0,drives=0;String? selected;
    await tester.pumpWidget(MaterialApp(home:Scaffold(body:HomeDashboard(branchName:'Main Branch',branchStatus:'online',kn:false,busy:false,onRefresh:()async{},onUpload:()=>uploads++,onScan:()=>scans++,onDrive:()=>drives++,onTool:(id)=>selected=id,onRecent:(){},recentCount:0))));
    expect(find.text('Open a document to start printing.'),findsNothing);
    expect(find.byKey(const Key('primary-upload')),findsOneWidget);
    await tester.tap(find.byKey(const Key('primary-upload')));
    await tester.tap(find.text('Scan Doc'));
    await tester.tap(find.text('Drive'));
    await tester.ensureVisible(find.byKey(const ValueKey('tool-word')));
    await tester.tap(find.byKey(const ValueKey('tool-word')));
    expect([uploads,scans,drives],[1,1,1]);
    expect(selected,'word');
    expect(tester.takeException(),isNull);
  });
  testWidgets('unknown agent state is never presented as online',(tester)async{
    await tester.pumpWidget(MaterialApp(home:Scaffold(body:HomeDashboard(branchName:'Main Branch',branchStatus:'unknown',kn:false,busy:false,onRefresh:()async{},onUpload:(){},onScan:(){},onDrive:(){},onTool:(_){},onRecent:(){},recentCount:0))));
    expect(find.text('Printer status unavailable'),findsOneWidget);
    expect(find.text('Printer online'),findsNothing);
  });
  testWidgets('utility search only shows matching tools',(tester)async{
    await tester.pumpWidget(MaterialApp(home:Scaffold(body:DashboardTools(busy:false,onTool:(_){}))));
    await tester.enterText(find.byType(TextField),'PDF to Word');
    await tester.pump();
    expect(find.byKey(const ValueKey('tool-pdfword')),findsOneWidget);
    expect(find.text('PDF Inverter'),findsNothing);
  });
}
