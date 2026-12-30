import 'package:flutter/material.dart';

class DashboardTool {
  const DashboardTool(this.id,this.title,this.description,this.icon,this.color);
  final String id,title,description;
  final IconData icon;
  final Color color;
}

// The existing bundled editor is the single implementation for each utility.
const officeTools=<DashboardTool>[
  DashboardTool('pdf','PDF Studio','Read, edit, merge and split PDF.',Icons.picture_as_pdf,Color(0xffb42318)),
  DashboardTool('word','Word Editor','Read and edit DOCX documents.',Icons.description_outlined,Color(0xff073da4)),
  DashboardTool('excel','Excel Sheets','Edit cells, formulas and sheets.',Icons.table_chart_outlined,Color(0xff087a54)),
  DashboardTool('ppt','PowerPoint','Edit slides and presentations.',Icons.slideshow_outlined,Color(0xffa54b18)),
];
const utilityTools=<DashboardTool>[
  DashboardTool('invert','PDF Inverter','Invert dark PDF pages for printing.',Icons.invert_colors,Color(0xffb42318)),
  DashboardTool('compresspdf','PDF Compressor','Reduce PDF file size.',Icons.compress,Color(0xffb42318)),
  DashboardTool('compressimg','Image Compressor','Compress photos and choose quality.',Icons.photo_size_select_small,Color(0xff073da4)),
  DashboardTool('crop','Perspective Crop','Four-corner image correction.',Icons.crop,Color(0xff087a54)),
  DashboardTool('enhance','Image & Text Enhancer','Improve contrast and readability.',Icons.auto_fix_high,Color(0xff087a54)),
  DashboardTool('imgpdf','Image to PDF','Combine images into a PDF.',Icons.collections,Color(0xff073da4)),
  DashboardTool('pdfimg','PDF to Image','Export pages to images.',Icons.image_outlined,Color(0xff073da4)),
  DashboardTool('wordpdf','Word to PDF','Convert document text to PDF.',Icons.swap_horiz,Color(0xff073da4)),
  DashboardTool('pdfword','PDF to Word','Extract text to DOCX.',Icons.text_snippet_outlined,Color(0xff073da4)),
  DashboardTool('ocr','Image Text Copy & OCR','Offline English text recognition.',Icons.document_scanner_outlined,Color(0xff087a54)),
  DashboardTool('voice','Kannada Voice Typing','Device speech and text editing.',Icons.mic_none,Color(0xff073da4)),
  DashboardTool('aitech','Technical Assistant','Offline troubleshooting guide.',Icons.smart_toy_outlined,Color(0xff073da4)),
  DashboardTool('aisupport','Customer Support','Offline customer help.',Icons.support_agent,Color(0xff087a54)),
];

class HomeDashboard extends StatelessWidget {
  const HomeDashboard({super.key,required this.branchName,required this.branchStatus,required this.kn,required this.busy,required this.onRefresh,required this.onUpload,required this.onScan,required this.onDrive,required this.onTool,required this.onRecent,required this.recentCount});
  final String branchName,branchStatus;
  final bool kn,busy;
  final Future<void> Function() onRefresh;
  final VoidCallback onUpload,onScan,onDrive,onRecent;
  final ValueChanged<String> onTool;
  final int recentCount;
  String tr(String en,String kannada)=>kn?kannada:en;
  @override Widget build(BuildContext context){
    final theme=Theme.of(context);
    final online=branchStatus=='online';
    final known=online||branchStatus=='offline';
    return RefreshIndicator(onRefresh:onRefresh,child:ListView(
      key:const Key('unified-home'),physics:const AlwaysScrollableScrollPhysics(),
      padding:const EdgeInsets.fromLTRB(16,16,16,24),children:[
      Wrap(spacing:8,runSpacing:8,children:[
        _status(context,Icons.cloud_done_outlined,tr('24/7 Cloud Queue', '24/7 ಕ್ಲೌಡ್ ಕ್ಯೂ'),const Color(0xff087a54)),
        _status(context,online?Icons.check_circle_outline:Icons.access_time,online?tr('Printer online','ಪ್ರಿಂಟರ್ ಆನ್‌ಲೈನ್'):known?tr('Printer offline · orders queued','ಪ್ರಿಂಟರ್ ಆಫ್‌ಲೈನ್ · ಕ್ಯೂ ಸಕ್ರಿಯ'):tr('Printer status unavailable','ಪ್ರಿಂಟರ್ ಸ್ಥಿತಿ ಲಭ್ಯವಿಲ್ಲ'),online?const Color(0xff087a54):const Color(0xff946000)),
      ]),
      const SizedBox(height:16),
      Card(elevation:0,margin:EdgeInsets.zero,shape:RoundedRectangleBorder(borderRadius:BorderRadius.circular(20),side:BorderSide(color:theme.colorScheme.outlineVariant)),
        child:Padding(padding:const EdgeInsets.all(20),child:Column(crossAxisAlignment:CrossAxisAlignment.start,children:[
          Text(tr('Smart Document Printing','ಸ್ಮಾರ್ಟ್ ಡಾಕ್ಯುಮೆಂಟ್ ಪ್ರಿಂಟಿಂಗ್'),style:theme.textTheme.headlineSmall?.copyWith(fontWeight:FontWeight.w800)),
          const SizedBox(height:10),
          Text(tr('Upload PDF, Word, Excel, PowerPoint or photos. Your order stays queued and prints when the branch reconnects.','PDF, Word, Excel, PowerPoint ಅಥವಾ ಫೋಟೋಗಳನ್ನು ಅಪ್‌ಲೋಡ್ ಮಾಡಿ. ಶಾಖೆ ಸಂಪರ್ಕಗೊಂಡಾಗ ಪ್ರಿಂಟ್ ಆಗುತ್ತದೆ.'),style:theme.textTheme.bodyLarge?.copyWith(height:1.5)),
          const SizedBox(height:20),
          SizedBox(width:double.infinity,child:FilledButton.icon(key:const Key('primary-upload'),onPressed:busy?null:onUpload,icon:const Icon(Icons.upload_file),label:Text(tr('Upload Files to Print','ಪ್ರಿಂಟ್ ಮಾಡಲು ಫೈಲ್ ಅಪ್‌ಲೋಡ್')),style:FilledButton.styleFrom(backgroundColor:const Color(0xff063aa8),padding:const EdgeInsets.symmetric(vertical:15)))),
          const SizedBox(height:10),
          Row(children:[
            Expanded(child:OutlinedButton.icon(onPressed:busy?null:onScan,icon:const Icon(Icons.document_scanner_outlined),label:Text(tr('Scan Doc','ಸ್ಕ್ಯಾನ್')))),
            const SizedBox(width:8),
            Expanded(child:OutlinedButton.icon(onPressed:onDrive,icon:const Icon(Icons.cloud_outlined),label:Text(tr('Drive','ಡ್ರೈವ್')))),
          ]),
        ]))),
      const SizedBox(height:24),
      Text(tr('Built-in Document Suite','ಡಾಕ್ಯುಮೆಂಟ್ ಸೂಟ್'),style:theme.textTheme.titleLarge?.copyWith(fontWeight:FontWeight.w800)),
      const SizedBox(height:12),
      _ToolGrid(tools:officeTools,onTool:onTool,busy:busy),
      const SizedBox(height:24),
      ListTile(contentPadding:EdgeInsets.zero,leading:const Icon(Icons.history),title:Text(tr('Recent Printed','ಇತ್ತೀಚಿನ ಪ್ರಿಂಟ್‌ಗಳು')),subtitle:Text(recentCount==0?tr('No newly printed documents','ಹೊಸ ಪ್ರಿಂಟ್‌ಗಳು ಇಲ್ಲ'):'$recentCount / 5'),trailing:const Icon(Icons.chevron_right),onTap:onRecent),
    ]));
  }
  Widget _status(BuildContext context,IconData icon,String label,Color color)=>Container(
    padding:const EdgeInsets.symmetric(horizontal:10,vertical:7),decoration:BoxDecoration(color:color.withValues(alpha:.10),borderRadius:BorderRadius.circular(24)),child:Row(mainAxisSize:MainAxisSize.min,children:[Icon(icon,color:color,size:16),const SizedBox(width:6),Flexible(child:Text(label,style:TextStyle(color:color,fontWeight:FontWeight.w600,fontSize:12)))]));
}

class DashboardTools extends StatefulWidget {
  const DashboardTools({super.key,required this.busy,required this.onTool});
  final bool busy;
  final ValueChanged<String> onTool;
  @override State<DashboardTools> createState()=>_DashboardToolsState();
}
class _DashboardToolsState extends State<DashboardTools>{
  String query='';
  @override Widget build(BuildContext context){
    final filtered=utilityTools.where((t)=>(t.title+' '+t.description).toLowerCase().contains(query.toLowerCase().trim())).toList();
    return ListView(padding:const EdgeInsets.all(16),children:[
      Text('Document utilities',style:Theme.of(context).textTheme.headlineSmall?.copyWith(fontWeight:FontWeight.bold)),
      const SizedBox(height:12),TextField(onChanged:(s)=>setState(()=>query=s),decoration:const InputDecoration(prefixIcon:Icon(Icons.search),hintText:'Search tools',border:OutlineInputBorder())),
      const SizedBox(height:16),if(filtered.isEmpty)const Center(child:Text('No matching tools')) else _ToolGrid(tools:filtered,onTool:widget.onTool,busy:widget.busy),
    ]);
  }
}
class _ToolGrid extends StatelessWidget{
  const _ToolGrid({required this.tools,required this.onTool,required this.busy});
  final List<DashboardTool> tools;
  final ValueChanged<String> onTool;
  final bool busy;
  @override Widget build(BuildContext context)=>LayoutBuilder(builder:(context,constraints){
    final count=constraints.maxWidth>=650?4:constraints.maxWidth>=300?2:1;
    final width=(constraints.maxWidth-(count-1)*10)/count;
    return Wrap(spacing:10,runSpacing:10,children:tools.map((t)=>SizedBox(width:width,child:Card(
      elevation:0,margin:EdgeInsets.zero,shape:RoundedRectangleBorder(borderRadius:BorderRadius.circular(16),side:BorderSide(color:Theme.of(context).colorScheme.outlineVariant)),
      child:InkWell(key:ValueKey('tool-${t.id}'),borderRadius:BorderRadius.circular(16),onTap:busy?null:()=>onTool(t.id),child:Padding(padding:const EdgeInsets.all(14),child:Column(crossAxisAlignment:CrossAxisAlignment.start,children:[
        Row(children:[Icon(t.icon,color:t.color,size:23),const SizedBox(width:8),Expanded(child:Text(t.title,style:const TextStyle(fontWeight:FontWeight.w700,fontSize:15)))]),
        const SizedBox(height:8),Text(t.description,style:Theme.of(context).textTheme.bodySmall),
      ])))))).toList());
  });
}
