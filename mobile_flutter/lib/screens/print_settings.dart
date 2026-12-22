import 'package:flutter/material.dart';

class PrintSettings extends StatefulWidget {
  final int pages;
  final List<dynamic> branches;
  const PrintSettings({super.key,required this.pages,required this.branches});
  @override State<PrintSettings> createState()=>_PrintSettingsState();
}
class _PrintSettingsState extends State<PrintSettings>{
  String paper='A4',color='bw',sides='double',orientation='portrait';
  String? branch;
  final ranges=TextEditingController(text:'all'),copies=TextEditingController(text:'1');
  String? error;
  @override void initState(){super.initState();if(widget.branches.isNotEmpty)branch='${widget.branches.first['id']}';}
  @override void dispose(){ranges.dispose();copies.dispose();super.dispose();}
  Widget choice(String title,String value,List<String> values,ValueChanged<String> change)=>DropdownButtonFormField<String>(initialValue:value,decoration:InputDecoration(labelText:title),items:values.map((v)=>DropdownMenuItem(value:v,child:Text(v))).toList(),onChanged:(v){if(v!=null)setState(()=>change(v));});
  void submit(){
    final count=int.tryParse(copies.text);
    final range=ranges.text.trim().toLowerCase();
    var valid=range=='all';
    if(!valid&&RegExp(r'^\d+(-\d+)?(,\d+(-\d+)?)*$').hasMatch(range)){
      valid=range.split(',').every((r){final q=r.split('-').map(int.parse).toList();return q.first>=1&&q.last<=widget.pages&&q.first<=q.last;});
    }
    if(count==null||count<1||count>200||!valid||branch==null){setState(()=>error='Select a branch, valid page range and 1–200 copies.');return;}
    Navigator.pop(context,{'branchId':branch,'settings':{'paperSize':paper,'colorMode':color,'sides':sides,'orientation':orientation,'detectedOrientation':orientation,'duplexEdge':'auto','copies':count,'pageRange':range,'pagesPerSheet':1}});
  }
  @override Widget build(BuildContext c)=>SafeArea(child:SingleChildScrollView(padding:EdgeInsets.fromLTRB(20,20,20,20+MediaQuery.viewInsetsOf(c).bottom),child:Column(mainAxisSize:MainAxisSize.min,children:[
    Text('Print settings',style:Theme.of(c).textTheme.headlineSmall),
    DropdownButtonFormField<String>(initialValue:branch,decoration:const InputDecoration(labelText:'Shop branch'),items:widget.branches.map((b)=>DropdownMenuItem(value:'${b['id']}',child:Text('${b['name']}'))).toList(),onChanged:(v)=>setState(()=>branch=v)),
    choice('Paper',paper,['A4','A3'],(v)=>paper=v),choice('Colour',color,['bw','color'],(v)=>color=v),
    choice('Sides',sides,['single','double'],(v)=>sides=v),choice('Orientation',orientation,['portrait','landscape'],(v)=>orientation=v),
    TextField(controller:ranges,decoration:InputDecoration(labelText:'Pages (all or 1-3,5)',helperText:'${widget.pages} page(s) available')),
    TextField(controller:copies,keyboardType:TextInputType.number,decoration:const InputDecoration(labelText:'Copies')),
    if(error!=null)Text(error!,style:const TextStyle(color:Colors.red)),
    const SizedBox(height:15),FilledButton(onPressed:submit,child:const Text('Create order & view amount')),
  ])));
}
