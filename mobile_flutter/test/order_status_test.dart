import 'package:flutter_test/flutter_test.dart';
import 'package:smartprint/screens/order_status.dart';

Map<String,dynamic> order(String payment,String print)=>{'paymentStatus':payment,'printStatus':print,'upiUri':'upi://pay'};
void main(){
  test('actual backend states and safe payment gate',(){
    expect(mapOrderStatus(order('AWAITING_PAYMENT','AWAITING_PAYMENT')),PrintBulbState.awaitingUpi);
    expect(canPayOrder(order('AWAITING_PAYMENT','AWAITING_PAYMENT')),isTrue);
    expect(mapOrderStatus(order('SUBMITTED_PENDING_VERIFICATION','AWAITING_PAYMENT')),PrintBulbState.verifyingPayment);
    for(final status in ['QUEUED','QUEUED_AGENT_OFFLINE','PRINTING']){
      expect(mapOrderStatus(order('VERIFIED',status)),PrintBulbState.printing);
      expect(canPayOrder(order('VERIFIED',status)),isFalse);
    }
    expect(mapOrderStatus(order('VERIFIED','COMPLETED')),PrintBulbState.completed);
    expect(mapOrderStatus(order('AWAITING_PAYMENT','COMPLETED')),PrintBulbState.recoveryNeeded);
    expect(mapOrderStatus(order('VERIFIED','FAILED')),PrintBulbState.recoveryNeeded);
    expect(isTerminalOrder(order('AWAITING_PAYMENT','CANCELLED')),isTrue);
    expect(isTerminalOrder(order('REFUNDED','REFUNDED')),isTrue);
    expect(canPayOrder({...order('AWAITING_PAYMENT','AWAITING_PAYMENT'),'_recovery':true}),isFalse);
    expect(canPayOrder({...order('AWAITING_PAYMENT','AWAITING_PAYMENT'),'_paymentLaunched':true}),isFalse);
    expect(canPayOrder(order('AWAITING_PAYMENT','CANCELLED')),isFalse);
  });
  test('per-order backoff and recovery timeout',(){
    const two=Duration(minutes:2),ten=Duration(minutes:10);
    expect(nextOrderPollInterval(two-const Duration(milliseconds:1)),const Duration(seconds:5));
    expect(nextOrderPollInterval(two),const Duration(seconds:15));
    expect(nextOrderPollInterval(ten),Duration.zero);
    final start=DateTime.utc(2026,12,30);
    final window=OrderPollWindow(start);
    expect(window.schedule(start),isTrue);
    expect(window.dueAt,start.add(const Duration(seconds:5)));
    expect(window.schedule(start.add(ten)),isFalse);
    expect(window.dueAt,isNull);
  });
}
