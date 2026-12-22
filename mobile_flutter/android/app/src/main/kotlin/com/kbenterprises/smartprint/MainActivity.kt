package com.kbenterprises.smartprint

import android.content.Intent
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
                        val owner = call.arguments as String
                        require(owner.matches(Regex("[A-Za-z0-9_-]{1,128}")))
                        startActivityForResult(Intent(this, LegacyWorkspaceActivity::class.java).putExtra("owner",owner),workspaceRequest)
                        result.success(null)
                    } catch(e:Exception) { result.error("WORKSPACE_UNAVAILABLE","Cannot open original tools.",null) }
                }
                "pickFile" -> {
                    try {
                        val picker=Intent(Intent.ACTION_OPEN_DOCUMENT).apply {
                            addCategory(Intent.CATEGORY_OPENABLE)
                            type="*/*"
                            putExtra(Intent.EXTRA_MIME_TYPES,arrayOf("application/pdf","image/jpeg","image/png","image/webp"))
                            addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
                        }
                        startActivityForResult(picker,pickRequest)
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
        if (requestCode == pickRequest && resultCode == android.app.Activity.RESULT_OK) {
            data?.data?.let { uri -> accept(Intent(Intent.ACTION_VIEW).setDataAndType(uri,contentResolver.getType(uri))) }
        }
        if (requestCode == workspaceRequest && resultCode == android.app.Activity.RESULT_OK && data != null) {
            val payload = mapOf("owner" to data.getStringExtra("owner"), "command" to data.getStringExtra("command"), "path" to data.getStringExtra("path"), "name" to data.getStringExtra("name"))
            channel?.invokeMethod("workspaceResult",payload)
        }
        if (::updates.isInitialized) updates.onActivityResult(requestCode, resultCode)
    }
    @Suppress("DEPRECATION")
    private fun accept(intent: Intent?) {
        val uri = when (intent?.action) {
            Intent.ACTION_VIEW -> intent.data
            Intent.ACTION_SEND -> intent.getParcelableExtra<Uri>(Intent.EXTRA_STREAM)
            else -> null
        } ?: return
        if (uri.scheme !in listOf("content", "file")) return
        executor.execute {
            var target: File? = null
            try {
                val mime = contentResolver.getType(uri) ?: intent?.type
                val ext = when(mime) {
                    "application/pdf" -> ".pdf"
                    "image/jpeg" -> ".jpg"
                    "image/png" -> ".png"
                    "image/webp" -> ".webp"
                    else -> throw IllegalArgumentException("Unsupported document")
                }
                val original = if(uri.scheme == "content") contentResolver.query(uri, arrayOf(OpenableColumns.DISPLAY_NAME), null,null,null)?.use { if(it.moveToFirst()) it.getString(0) else null } else uri.lastPathSegment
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
                runOnUiThread {
                    pending?.get("path")?.let { File(it).delete() }
                    pending=mapOf("path" to file.absolutePath,"name" to name)
                    channel?.invokeMethod("incoming",null)
                }
            } catch(e:Exception) { target?.delete();runOnUiThread { channel?.invokeMethod("incomingError","Cannot open this document (maximum 10 MB).") } }
        }
    }
}
