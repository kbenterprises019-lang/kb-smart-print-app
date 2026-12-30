import 'package:flutter/material.dart';

enum PrintBulbState { awaitingUpi, verifyingPayment, printing, completed, recoveryNeeded, cancelled, refunded }

/// Use the actual backend's separate payment and print states. An unverified
/// payment or a failed print must never be represented as completed.
PrintBulbState mapOrderStatus(Map<String,dynamic> order) {
  final payment = '${order['paymentStatus'] ?? ''}'.toUpperCase();
  final print = '${order['printStatus'] ?? ''}'.toUpperCase();
  if (payment == 'REFUNDED' || print == 'REFUNDED') return PrintBulbState.refunded;
  if (print == 'CANCELLED') return PrintBulbState.cancelled;
  if (payment == 'VERIFIED' && print == 'COMPLETED') return PrintBulbState.completed;
  if (order['_recovery'] == true || print == 'FAILED' || payment == 'FAILED') return PrintBulbState.recoveryNeeded;
  if (payment == 'VERIFIED' && ['QUEUED','QUEUED_AGENT_OFFLINE','PRINTING'].contains(print)) return PrintBulbState.printing;
  if (payment == 'SUBMITTED_PENDING_VERIFICATION' || order['_paymentLaunched'] == true) return PrintBulbState.verifyingPayment;
  if (payment == 'AWAITING_PAYMENT' && print == 'AWAITING_PAYMENT') return PrintBulbState.awaitingUpi;
  return PrintBulbState.recoveryNeeded;
}
bool canPayOrder(Map<String,dynamic> order) =>
    mapOrderStatus(order) == PrintBulbState.awaitingUpi && order['upiUri'] is String;
bool isTerminalOrder(Map<String,dynamic> order) =>
    [PrintBulbState.completed, PrintBulbState.cancelled, PrintBulbState.refunded].contains(mapOrderStatus(order));

Duration nextOrderPollInterval(Duration elapsed) {
  if (elapsed < const Duration(minutes: 2)) return const Duration(seconds: 5);
  if (elapsed < const Duration(minutes: 10)) return const Duration(seconds: 15);
  return Duration.zero;
}

class OrderPollWindow {
  OrderPollWindow(this.startedAt) : dueAt = startedAt;
  final DateTime startedAt;
  DateTime? dueAt;
  bool schedule(DateTime now) {
    final delay = nextOrderPollInterval(now.difference(startedAt));
    dueAt = delay == Duration.zero ? null : now.add(delay);
    return dueAt != null;
  }
}

class SmartBulbIndicator extends StatefulWidget {
  const SmartBulbIndicator({super.key,required this.state,required this.label, this.onRecoverTap});
  final PrintBulbState state;
  final String label;
  final VoidCallback? onRecoverTap;
  @override State<SmartBulbIndicator> createState()=>_SmartBulbIndicatorState();
}

class _SmartBulbIndicatorState extends State<SmartBulbIndicator> with SingleTickerProviderStateMixin {
  late final AnimationController controller;
  bool get pulse => [PrintBulbState.verifyingPayment,PrintBulbState.printing,PrintBulbState.recoveryNeeded].contains(widget.state);
  Duration get period => switch(widget.state) {
    PrintBulbState.verifyingPayment=>const Duration(milliseconds:1600),
    PrintBulbState.printing=>const Duration(milliseconds:900),
    _=>const Duration(milliseconds:1100),
  };
  Color get color => switch(widget.state) {
    PrintBulbState.awaitingUpi=>const Color(0xffffb300),
    PrintBulbState.verifyingPayment=>const Color(0xffffd54f),
    PrintBulbState.printing=>const Color(0xff00e5ff),
    PrintBulbState.completed=>const Color(0xff00e676),
    PrintBulbState.recoveryNeeded=>const Color(0xffff5252),
    _=>Colors.grey,
  };
  @override void initState(){super.initState();controller=AnimationController(vsync:this,duration:period);sync();}
  void sync(){controller.stop();controller.duration=period;if(pulse){controller.repeat(reverse:true);}else{controller.value=1;}}
  @override void didUpdateWidget(covariant SmartBulbIndicator oldWidget){super.didUpdateWidget(oldWidget);if(oldWidget.state!=widget.state)sync();}
  @override void dispose(){controller.dispose();super.dispose();}
  @override Widget build(BuildContext context){
    final badge=AnimatedBuilder(animation:controller,builder:(context,_){
      final glow=pulse&&!MediaQuery.disableAnimationsOf(context)?0.45+controller.value*0.55:0.85;
      return Container(
        padding:const EdgeInsets.symmetric(horizontal:10,vertical:6),
        decoration:BoxDecoration(color:color.withValues(alpha:.12),borderRadius:BorderRadius.circular(24),border:Border.all(color:color.withValues(alpha:.55))),
        child:Row(mainAxisSize:MainAxisSize.min,children:[
          Container(width:18,height:18,decoration:BoxDecoration(shape:BoxShape.circle,color:color,boxShadow:[BoxShadow(color:color.withValues(alpha:glow),blurRadius:8)]),child:const Icon(Icons.lightbulb_rounded,size:12,color:Colors.black87)),
          const SizedBox(width:8),
          Flexible(child:Text(widget.label,style:Theme.of(context).textTheme.labelMedium?.copyWith(fontWeight:FontWeight.w600))),
        ]),
      );
    });
    return widget.onRecoverTap==null?badge:InkWell(borderRadius:BorderRadius.circular(24),onTap:widget.onRecoverTap,child:badge);
  }
}

String orderStatusLabel(Map<String,dynamic> order)=>switch(mapOrderStatus(order)){
  PrintBulbState.awaitingUpi=>'Awaiting UPI Payment',
  PrintBulbState.verifyingPayment=>'Verifying Payment',
  PrintBulbState.printing=>order['printStatus']=='QUEUED_AGENT_OFFLINE'?'Queued — branch offline':order['printStatus']=='QUEUED'?'Queued for Printing':'Printing at Branch',
  PrintBulbState.completed=>'Completed',
  PrintBulbState.recoveryNeeded=>'Tap to Recover Order',
  PrintBulbState.cancelled=>'Cancelled',
  PrintBulbState.refunded=>'Refunded',
};
