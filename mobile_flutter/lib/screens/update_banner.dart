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
          if(updates.downloading)LinearProgressIndicator(value:updates.progress),
          if(updates.installing)const Text('Waiting for Android installer…'),
          if(updates.error!=null)Text(updates.error!),
          if(updates.needsPermission)const Text('Android requires permission to install this update. Your files and settings stay in place.'),
          if(!updates.downloading&&!updates.installing)Wrap(spacing:8,children:[
            if(updates.needsPermission)TextButton(onPressed:updates.allowInstall,child:const Text('Allow installation')),
            TextButton(onPressed:updates.downloadAndInstall,child:Text(updates.needsPermission?'Install update':'Download & install')),
            if(updates.needsPermission)TextButton(onPressed:updates.discard,child:const Text('Discard')),
          ]),
        ]else const Text('Update ready — applies next time you reopen the app.'),
      ]))));});
}
