package com.kbenterprises.smartprint

import android.content.Intent
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.net.Uri
import android.os.Bundle
import android.provider.OpenableColumns
import io.flutter.embedding.android.FlutterActivity
import io.flutter.embedding.engine.FlutterEngine
import io.flutter.plugin.common.MethodChannel
import java.io.File
import java.util.UUID
import java.util.concurrent.Executors

class MainActivity : FlutterActivity() {
    private val pickRequest = 4818
    private val workspaceRequest = 4819
    private val pickPdfRequest = 4820
    private val pickImageRequest = 4821
    private val imageTypes = arrayOf("image/jpeg","image/png","image/webp","image/bmp","image/x-ms-bmp","image/x-bmp","image/x-windows-bmp")
    private val officeTypes = arrayOf("application/vnd.openxmlformats-officedocument.wordprocessingml.document","application/vnd.openxmlformats-officedocument.spreadsheetml.sheet","application/vnd.openxmlformats-officedocument.presentationml.presentation")
    private var channel: MethodChannel? = null
    private lateinit var updates: ApkUpdateBridge
    private var pending: Map<String,String>? = null
    private val executor = Executors.newSingleThreadExecutor()
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        if (savedInstanceState == null) accept(intent)
        if (::updates.isInitialized) updates.cleanupCompleted()
    }
    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        setIntent(intent)
        accept(intent)
    }
    override fun configureFlutterEngine(flutterEngine: FlutterEngine) {
        super.configureFlutterEngine(flutterEngine)
        updates = ApkUpdateBridge(this, flutterEngine.dartExecutor.binaryMessenger)
        channel = MethodChannel(flutterEngine.dartExecutor.binaryMessenger, "kb.smartprint/intents")
        channel?.setMethodCallHandler { call, result ->
            when (call.method) {
                "takePending" -> { result.success(pending); pending = null }
                "openWorkspace" -> {
                    try {
                        val args = call.arguments as? Map<*, *> ?: error("Account unavailable")
                        val owner = args["owner"] as? String ?: error("Account unavailable")
                        val login = args["login"] as? String ?: error("Account unavailable")
                        require(login.length in 1..254)
                        require(owner.matches(Regex("[A-Za-z0-9_-]{1,128}")))
                        startActivityForResult(Intent(this, LegacyWorkspaceActivity::class.java).putExtra("owner",owner).putExtra("login",login).putExtra("archiveOnly",true),workspaceRequest)
                        result.success(null)
                    } catch(e:Exception) { result.error("WORKSPACE_UNAVAILABLE","Cannot open original tools.",null) }
                }
                "openProTools" -> {
                    try {
                        val args=call.arguments as? Map<*, *>
                        val path=args?.get("path") as? String
                        val target=Intent(this,LocalDocumentEditorActivity::class.java)
                        val tool=args?.get("tool") as? String
                        if(tool!=null){
                            require(path==null)
                            require(tool in LocalDocumentEditorActivity.directTools)
                            target.putExtra("tool",tool)
                        }
                        if(path!=null){
                            val file=File(path).canonicalFile
                            require(file.parentFile==cacheDir.canonicalFile && file.name.startsWith("shared-"))
                            val mime=args?.get("mime") as? String ?: error("Missing MIME")
                            require(mime.startsWith("application/vnd.openxmlformats-officedocument."))
                            target.action=Intent.ACTION_VIEW
                            target.type=mime
                            target.putExtra("localPath",file.absolutePath)
                            target.putExtra("name",args?.get("name") as? String ?: error("Missing name"))
                        }
                        startActivity(target);result.success(null)
                    }catch(e:Exception){result.error("EDITOR_UNAVAILABLE","Cannot open document editor.",null)}
                }
                "pickFile" -> {
                    try {
                        val kind = call.argument<String>("kind") ?: "all"
                        require(kind in listOf("pdf","image","all"))
                        val types = when(kind) {
                            "pdf" -> arrayOf("application/pdf")
                            "image" -> imageTypes
                            else -> arrayOf("application/pdf") + imageTypes + officeTypes
                        }
                        val picker=Intent(Intent.ACTION_OPEN_DOCUMENT).apply {
                            addCategory(Intent.CATEGORY_OPENABLE)
                            type=when(kind) { "pdf" -> "application/pdf"; "image" -> "image/*"; else -> "*/*" }
                            putExtra(Intent.EXTRA_MIME_TYPES,types)
                            addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
                        }
                        val request=when(kind){"pdf" -> pickPdfRequest; "image" -> pickImageRequest; else -> pickRequest}
                        startActivityForResult(picker,request)
                        result.success(null)
                    } catch(e:Exception) { result.error("PICKER_UNAVAILABLE","Cannot open Android file picker.",null) }
                }
                "launchUPI" -> {
                    try {
                        val uri = Uri.parse(call.arguments as String)
                        require(uri.scheme == "upi" && uri.host == "pay")
                        startActivity(Intent.createChooser(Intent(Intent.ACTION_VIEW, uri), "Pay with UPI"))
                        result.success(null)
                    } catch (e: Exception) { result.error("UPI_UNAVAILABLE", "No compatible UPI app", null) }
                }
                else -> result.notImplemented()
            }
        }
        if (pending != null) channel?.invokeMethod("incoming", null)
    }
    @Deprecated("Used by Android package installer result")
    override fun onActivityResult(requestCode: Int, resultCode: Int, data: Intent?) {
        super.onActivityResult(requestCode, resultCode, data)
        if (requestCode in listOf(pickRequest,pickPdfRequest,pickImageRequest) && resultCode == android.app.Activity.RESULT_OK) {
            val kind=when(requestCode) { pickPdfRequest -> "pdf"; pickImageRequest -> "image"; else -> "all" }
            data?.data?.let { uri -> accept(Intent(Intent.ACTION_VIEW).setDataAndType(uri,contentResolver.getType(uri)),kind) }
        }
        if (requestCode == workspaceRequest && resultCode == android.app.Activity.RESULT_OK && data != null) {
            val payload = mapOf("owner" to data.getStringExtra("owner"), "command" to data.getStringExtra("command"), "path" to data.getStringExtra("path"), "name" to data.getStringExtra("name"))
            channel?.invokeMethod("workspaceResult",payload)
        }
        if (::updates.isInitialized) updates.onActivityResult(requestCode, resultCode)
    }
    @Suppress("DEPRECATION")
    private fun accept(intent: Intent?, expectedKind: String = "all") {
        val uri = when (intent?.action) {
            Intent.ACTION_VIEW -> intent.data
            Intent.ACTION_SEND -> intent.getParcelableExtra<Uri>(Intent.EXTRA_STREAM)
            else -> null
        } ?: return
        if (uri.scheme !in listOf("content", "file")) return
        executor.execute {
            var target: File? = null
            try {
                if(uri.scheme=="file"){
                    val file=File(uri.path ?: error("Invalid document")).canonicalFile
                    val external=android.os.Environment.getExternalStorageDirectory().canonicalFile
                    require(file.path.startsWith(external.path+File.separator))
                }
                val original = if(uri.scheme == "content") contentResolver.query(uri, arrayOf(OpenableColumns.DISPLAY_NAME), null, null, null)?.use { if(it.moveToFirst()) it.getString(0) else null } else uri.lastPathSegment
                val reported = contentResolver.getType(uri) ?: intent?.type
                val mime = if(reported == null || reported in listOf("application/octet-stream","image/*","*/*")) when(original?.substringAfterLast('.')?.lowercase()) {
                    "pdf" -> "application/pdf"
                    "jpg","jpeg" -> "image/jpeg"
                    "png" -> "image/png"
                    "webp" -> "image/webp"
                    "bmp" -> "image/bmp"
                    "docx" -> officeTypes[0]
                    "xlsx" -> officeTypes[1]
                    "pptx" -> officeTypes[2]
                    else -> reported
                } else reported
                require(expectedKind == "all" || (expectedKind == "pdf" && mime == "application/pdf") || (expectedKind == "image" && mime in imageTypes))
                val ext = when(mime) {
                    "application/pdf" -> ".pdf"
                    "image/jpeg" -> ".jpg"
                    "image/png" -> ".png"
                    "image/webp" -> ".webp"
                    "image/bmp","image/x-ms-bmp","image/x-bmp","image/x-windows-bmp" -> ".bmp"
                    "application/vnd.openxmlformats-officedocument.wordprocessingml.document" -> ".docx"
                    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" -> ".xlsx"
                    "application/vnd.openxmlformats-officedocument.presentationml.presentation" -> ".pptx"
                    else -> throw IllegalArgumentException("Unsupported document")
                }
                val name = (original ?: "document").substringAfterLast('/').filter { it.isLetterOrDigit() || it in " ._()-" }.take(140).let { if(it.endsWith(ext,true)) it else it+ext }
                val file = File(cacheDir, "shared-"+UUID.randomUUID()+ext)
                target=file
                contentResolver.openInputStream(uri)?.use { input ->
                    file.outputStream().use { output ->
                        val buffer=ByteArray(8192)
                        var total=0L
                        while(true){val n=input.read(buffer);if(n<0)break;total+=n;require(total<=10L*1024*1024);output.write(buffer,0,n)}
                    }
                } ?: throw IllegalArgumentException("Cannot open document")
                // Convert only the app's temporary BMP copy to a supported lossless
                // PNG, so existing viewer, upload and printing paths stay unchanged.
                val output = if(ext == ".bmp"){
                    val png=File(cacheDir,"shared-"+UUID.randomUUID()+".png")
                    target=png
                    try {
                        file.inputStream().use { input -> require(input.read()==66 && input.read()==77) }
                        val bounds=BitmapFactory.Options().apply { inJustDecodeBounds=true }
                        BitmapFactory.decodeFile(file.absolutePath,bounds)
                        require(bounds.outWidth>0 && bounds.outHeight>0 && bounds.outWidth.toLong()*bounds.outHeight<=16_000_000L)
                        val bitmap=BitmapFactory.decodeFile(file.absolutePath) ?: error("Unsupported BMP encoding")
                        try {
                            png.outputStream().use { out -> require(bitmap.compress(Bitmap.CompressFormat.PNG,100,out)) }
                            require(png.length() in 1L..(10L*1024*1024))
                        } finally { bitmap.recycle() }
                    } finally { file.delete() }
                    png
                } else file
                val outputName = if(ext==".bmp") name.dropLast(4)+".png" else name
                val outputMime = if(ext==".bmp") "image/png" else mime.orEmpty()
                runOnUiThread {
                    pending?.get("path")?.let { File(it).delete() }
                    pending=mapOf("path" to output.absolutePath,"name" to outputName,"mime" to outputMime)
                    channel?.invokeMethod("incoming",null)
                }
            } catch(e:Exception) { target?.delete();runOnUiThread { channel?.invokeMethod("incomingError","Cannot open this file. Select a supported format up to 10 MB (BMP must fit after conversion).") } }
        }
    }
}
