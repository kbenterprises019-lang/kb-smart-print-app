import 'dart:io';
import 'package:flutter/material.dart';
import 'package:pdfrx/pdfrx.dart';
import '../models/document.dart';

class Reader extends StatefulWidget {
  final Document doc;
  final Future<void> Function(int pages) printDocument;
  final Future<void> Function() save;
  const Reader({super.key,required this.doc,required this.printDocument,required this.save});
  @override State<Reader> createState()=>_ReaderState();
}
class _ReaderState extends State<Reader> {
  final controller=PdfViewerController();
  late final searcher=PdfTextSearcher(controller);
  PdfDocument? document;
  int page=1,rotation=0;
  bool paged=false,fit=false;
  @override void dispose(){searcher.dispose();super.dispose();}
  Future<void> jump()async{
    final field=TextEditingController(text:'$page');
    final number=await showDialog<int>(context:context,builder:(c)=>AlertDialog(title:const Text('Go to page'),content:TextField(controller:field,keyboardType:TextInputType.number),actions:[TextButton(onPressed:()=>Navigator.pop(c),child:const Text('Cancel')),FilledButton(onPressed:()=>Navigator.pop(c,int.tryParse(field.text)),child:const Text('Go'))]));
    field.dispose();
    if(number!=null&&number>=1&&number<=(document?.pages.length??0))await controller.goToPage(pageNumber:number);
  }
  Future<void> search()async{
    final field=TextEditingController();
    final q=await showDialog<String>(context:context,builder:(c)=>AlertDialog(title:const Text('Find text'),content:TextField(controller:field,autofocus:true),actions:[FilledButton(onPressed:()=>Navigator.pop(c,field.text),child:const Text('Find'))]));
    field.dispose();
    if(q!=null&&q.trim().isNotEmpty)searcher.startTextSearch(q.trim());
  }
  @override Widget build(BuildContext context)=>Column(children:[
    ListTile(title:Text(widget.doc.name,maxLines:1,overflow:TextOverflow.ellipsis),subtitle:Text(widget.doc.pdf?'Page $page of ${document?.pages.length??'…'}':'Image'),trailing:IconButton(tooltip:'Save to Cloud Drive',onPressed:widget.save,icon:const Icon(Icons.cloud_upload_outlined))),
    if(widget.doc.pdf)SingleChildScrollView(scrollDirection:Axis.horizontal,child:Row(children:[
      IconButton(tooltip:'Vertical / single page',onPressed:()=>setState(()=>paged=!paged),icon:Icon(paged?Icons.view_agenda_outlined:Icons.swipe)),
      IconButton(tooltip:'Fit page / width',onPressed:()=>setState(()=>fit=!fit),icon:const Icon(Icons.fit_screen)),
      IconButton(tooltip:'Rotate view 90°',onPressed:()=>setState(()=>rotation=(rotation+1)%4),icon:const Icon(Icons.rotate_right)),
      IconButton(tooltip:'Jump to page',onPressed:document==null?null:jump,icon:const Icon(Icons.numbers)),
      IconButton(tooltip:'Search PDF text',onPressed:document==null?null:search,icon:const Icon(Icons.search)),
      IconButton(tooltip:'Previous match',onPressed:()=>searcher.goToPrevMatch(),icon:const Icon(Icons.keyboard_arrow_up)),
      IconButton(tooltip:'Next match',onPressed:()=>searcher.goToNextMatch(),icon:const Icon(Icons.keyboard_arrow_down)),
    ])),
    Expanded(child:ColoredBox(color:const Color(0xffe5e7eb),child:RotatedBox(quarterTurns:rotation,child:widget.doc.pdf?
      PdfViewer.file(widget.doc.path,controller:controller,params:PdfViewerParams(
        layoutStrategy:SequentialPagesLayout(scrollDirection:paged?Axis.horizontal:Axis.vertical,fitMode:fit||paged?PdfFitMode.fit:PdfFitMode.fill),
        paging:paged?const PdfPaging():null,
        onViewerReady:(doc,c){if(mounted)setState(()=>document=doc);},
        onPageChanged:(n){if(mounted&&n!=null)setState(()=>page=n);},
        pagePaintCallbacks:[searcher.pageTextMatchPaintCallback],
      )):Center(child:InteractiveViewer(child:Image.file(File(widget.doc.path))))))),
    if(document!=null) SizedBox(height:84,child:ListView.builder(scrollDirection:Axis.horizontal,itemCount:document!.pages.length,itemBuilder:(c,i)=>InkWell(onTap:()=>controller.goToPage(pageNumber:i+1),child:Container(width:64,margin:const EdgeInsets.all(4),decoration:BoxDecoration(border:Border.all(color:page==i+1?Colors.blue:Colors.grey)),child:Column(children:[Expanded(child:PdfPageView(document:document!,pageNumber:i+1,maximumDpi:72)),Text('${i+1}')]))))),
    SafeArea(top:false,child:Padding(padding:const EdgeInsets.all(12),child:SizedBox(width:double.infinity,child:FilledButton.icon(onPressed:widget.doc.pdf&&document==null?null:()=>widget.printDocument(document?.pages.length??1),icon:const Icon(Icons.print),label:const Text('Print'))))),
  ]);
}
