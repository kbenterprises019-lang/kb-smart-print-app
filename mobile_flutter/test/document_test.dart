import 'package:flutter_test/flutter_test.dart';
import 'package:smartprint/models/document.dart';
void main(){
  test('PDF and image classification',(){
    expect(Document.mimeFor('test.PDF'),'application/pdf');
    expect(Document.mimeFor('test.jpeg'),'image/jpeg');
    expect(()=>Document.mimeFor('file.exe'),throwsFormatException);
  });
}
