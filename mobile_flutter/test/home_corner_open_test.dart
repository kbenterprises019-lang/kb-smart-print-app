import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:smartprint/screens/home_corner_open.dart';

void main(){
  test('cycles all four corners and returns to start',(){
    var c=HomeDockCorner.topLeft;
    for(final expected in [HomeDockCorner.topRight,HomeDockCorner.bottomRight,HomeDockCorner.bottomLeft,HomeDockCorner.topLeft]){
      c=nextHomeCorner(c);
      expect(c,expected);
    }
    expect(cornerAlignment(HomeDockCorner.bottomRight),Alignment.bottomRight);
  });
  testWidgets('opens the distinct file actions and moves the button',(tester)async{
    var selected='';var corner=HomeDockCorner.bottomRight;
    await tester.pumpWidget(MaterialApp(home:Scaffold(body:StatefulBuilder(builder:(context,setState)=>HomeCornerOpenOverlay(
      child:const Center(child:Text('Print home')),corner:corner,onCornerChanged:(next)=>setState(()=>corner=next),
      onOpenPdf:()=>selected='pdf',onOpenImage:()=>selected='image',onOpenAny:()=>selected='all',
    )))));
    final button=find.byKey(const Key('home-corner-open'));
    await tester.tap(button);await tester.pumpAndSettle();
    await tester.tap(find.text('Open PDF document'));await tester.pumpAndSettle();
    expect(selected,'pdf');
    await tester.tap(button);await tester.pumpAndSettle();
    await tester.tap(find.text('Open image'));await tester.pumpAndSettle();
    expect(selected,'image');
    await tester.tap(button);await tester.pumpAndSettle();
    await tester.tap(find.text('All supported files'));await tester.pumpAndSettle();
    expect(selected,'all');
    await tester.longPress(button);await tester.pumpAndSettle();
    expect(corner,HomeDockCorner.bottomLeft);
    await tester.tap(button);await tester.pumpAndSettle();
    await tester.tap(find.text('Move button corner'));await tester.pumpAndSettle();
    expect(corner,HomeDockCorner.topLeft);
  });
}
