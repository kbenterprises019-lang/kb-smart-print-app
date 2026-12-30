import 'package:flutter/material.dart';
import '../services/update_coordinator.dart';

class UpdateBanner extends StatelessWidget {
  final UpdateCoordinator updates;
  const UpdateBanner({super.key,required this.updates});
  @override Widget build(BuildContext context)=>ListenableBuilder(listenable:updates,builder:(context,_){
    final release=updates.release;
    if(release==null&&!updates.patchReady)return const SizedBox.shrink();
    return Material(color:Theme.of(context).colorScheme.secondaryContainer,child:SafeArea(top:false,child:Padding(
      padding:const EdgeInsets.symmetric(horizontal:16,vertical:8),child:Column(mainAxisSize:MainAxisSize.min,crossAxisAlignment:CrossAxisAlignment.start,children:[
        if(release!=null)...[
          Text('App update ${release.versionName} available',style:Theme.of(context).textTheme.labelLarge),
          if(updates.patchReady)const Text('Update fix ready — close and reopen the app to apply.'),
          if(updates.downloading)...[
            LinearProgressIndicator(value:updates.progress),
            Text(updates.progress==null?'Downloading update…':'Downloading update: ${(updates.progress!*100).round()}%'),
          ],
          if(updates.installing)const Text('Waiting for Android installer…'),
          if(updates.error!=null)Text(updates.error!),
          if(updates.needsPermission)const Text('Allow Android installation once. When you return, the installer will open automatically. Your files and settings stay in place.'),
          if(!updates.downloading&&!updates.installing)Wrap(spacing:8,children:[
            if(updates.needsPermission)TextButton(onPressed:updates.allowInstall,child:const Text('Allow installation')),
            TextButton(onPressed:updates.downloadAndInstall,child:Text(updates.needsPermission?'Continue installation':'Update now')),
            if(updates.needsPermission)TextButton(onPressed:updates.discard,child:const Text('Discard')),
          ]),
        ]else const Text('Update ready — applies next time you reopen the app.'),
      ]))));});
}
