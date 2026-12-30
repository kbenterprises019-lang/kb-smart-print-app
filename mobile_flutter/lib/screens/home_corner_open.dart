import 'package:flutter/material.dart';

enum HomeDockCorner { topLeft, topRight, bottomRight, bottomLeft }

Alignment cornerAlignment(HomeDockCorner corner) => switch(corner){
  HomeDockCorner.topLeft=>Alignment.topLeft,
  HomeDockCorner.topRight=>Alignment.topRight,
  HomeDockCorner.bottomRight=>Alignment.bottomRight,
  HomeDockCorner.bottomLeft=>Alignment.bottomLeft,
};
HomeDockCorner nextHomeCorner(HomeDockCorner corner)=>HomeDockCorner.values[(corner.index+1)%HomeDockCorner.values.length];

/// Floating opener on the empty print home. It does not cover reader controls,
/// change navigation, or replace the original Android file associations.
class HomeCornerOpenOverlay extends StatelessWidget {
  const HomeCornerOpenOverlay({super.key,required this.child,required this.corner,required this.onCornerChanged,required this.onOpenPdf,required this.onOpenImage,required this.onOpenAny, this.enabled=true});
  final Widget child;
  final HomeDockCorner corner;
  final ValueChanged<HomeDockCorner> onCornerChanged;
  final VoidCallback onOpenPdf,onOpenImage,onOpenAny;
  final bool enabled;

  void move()=>onCornerChanged(nextHomeCorner(corner));
  Future<void> showPicker(BuildContext context) async {
    final selection=await showModalBottomSheet<String>(context:context,showDragHandle:true,builder:(sheetContext)=>SafeArea(child:Column(mainAxisSize:MainAxisSize.min,children:[
      ListTile(leading:const Icon(Icons.picture_as_pdf_rounded),title:const Text('Open PDF document'),subtitle:const Text('Built-in PDF reader'),onTap:()=>Navigator.pop(sheetContext,'pdf')),
      ListTile(leading:const Icon(Icons.image_rounded),title:const Text('Open image'),subtitle:const Text('JPG, JPEG, PNG, WebP, BMP'),onTap:()=>Navigator.pop(sheetContext,'image')),
      ListTile(leading:const Icon(Icons.folder_open_rounded),title:const Text('All supported files'),onTap:()=>Navigator.pop(sheetContext,'all')),
      ListTile(leading:const Icon(Icons.open_with_rounded),title:const Text('Move button corner'),subtitle:Text('Current: ${corner.name}'),onTap:()=>Navigator.pop(sheetContext,'move')),
    ])));
    if(!context.mounted)return;
    switch(selection){
      case 'pdf':onOpenPdf();break;
      case 'image':onOpenImage();break;
      case 'all':onOpenAny();break;
      case 'move':move();break;
    }
  }
  @override Widget build(BuildContext context)=>Stack(fit:StackFit.expand,children:[
    child,
    SafeArea(child:Align(alignment:cornerAlignment(corner),child:Padding(padding:const EdgeInsets.all(14),child:Material(
      elevation:4,borderRadius:BorderRadius.circular(28),color:Theme.of(context).colorScheme.primaryContainer,
      child:InkWell(key:const Key('home-corner-open'),borderRadius:BorderRadius.circular(28),onTap:enabled?()=>showPicker(context):null,onLongPress:enabled?move:null,
        child:Padding(padding:const EdgeInsets.symmetric(horizontal:14,vertical:10),child:Row(mainAxisSize:MainAxisSize.min,children:[
          Icon(Icons.folder_open_rounded,color:Theme.of(context).colorScheme.onPrimaryContainer),
          const SizedBox(width:8),
          Text('Open document',style:TextStyle(color:Theme.of(context).colorScheme.onPrimaryContainer,fontWeight:FontWeight.w600)),
        ])),
      ),
    )))),
  ]);
}
