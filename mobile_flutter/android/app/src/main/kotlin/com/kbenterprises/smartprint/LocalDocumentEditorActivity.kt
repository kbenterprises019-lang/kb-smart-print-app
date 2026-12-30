package com.kbenterprises.smartprint

import android.app.Activity
import android.content.ContentValues
import android.content.Intent
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.provider.MediaStore
import android.provider.OpenableColumns
import android.util.Base64
import android.webkit.JavascriptInterface
import android.webkit.ValueCallback
import android.webkit.WebChromeClient
import android.webkit.WebResourceRequest
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.Toast
import org.json.JSONObject
import java.io.ByteArrayOutputStream
import java.util.concurrent.Executors

/** Private review integration: app-local editor, no account or network access. */
class LocalDocumentEditorActivity : Activity() {
    companion object {
        val directTools = setOf("word","excel","ppt","invert","compresspdf","editpdf","compressimg","crop","enhance","imgpdf","pdfimg","wordpdf","pdfword","scanner","ocr","voice","aitech","aisupport")
    }

    private lateinit var web: WebView
    private val io = Executors.newSingleThreadExecutor()
    private val mimes = mapOf("pdf" to "application/pdf",
        "docx" to "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        "xlsx" to "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "pptx" to "application/vnd.openxmlformats-officedocument.presentationml.presentation")
    private val outputMimes = mimes + mapOf("jpg" to "image/jpeg", "jpeg" to "image/jpeg", "png" to "image/png", "txt" to "text/plain")
    private val scanFiles = mutableListOf<java.io.File>()
    private var cameraUri: Uri? = null
    private val asset = "file:///android_asset/kb_document_editor.html"
    private var chooser: ValueCallback<Array<Uri>>? = null
    private var saveBytes: ByteArray? = null
    private var generation = 0
    private var ready = false
    private var ownedInput: java.io.File? = null

    override fun onCreate(state: Bundle?) {
        super.onCreate(state)
        web = WebView(this); setContentView(web)
        web.settings.javaScriptEnabled = true
        web.settings.allowFileAccess = false
        web.settings.allowContentAccess = false
        web.settings.blockNetworkLoads = true
        web.settings.domStorageEnabled = false
        web.settings.allowFileAccessFromFileURLs = false
        web.settings.allowUniversalAccessFromFileURLs = false
        web.addJavascriptInterface(Bridge(), "KBLocalNative")
        web.webViewClient = object : WebViewClient() {
            override fun shouldOverrideUrlLoading(view: WebView, request: WebResourceRequest): Boolean = true
            override fun onPageFinished(view: WebView, url: String) {
                if (url == asset && !ready) { ready = true; receive(intent) }
            }
        }
        web.webChromeClient = object : WebChromeClient() {
            override fun onShowFileChooser(v: WebView, cb: ValueCallback<Array<Uri>>, params: FileChooserParams): Boolean {
                chooser?.onReceiveValue(null); chooser = cb
                if(params.isCaptureEnabled) {
                    try {
                        val dir = java.io.File(cacheDir, "doc-scans").apply { mkdirs() }
                        val photo = java.io.File.createTempFile("scan-", ".jpg", dir)
                        scanFiles.add(photo)
                        val uri = androidx.core.content.FileProvider.getUriForFile(this@LocalDocumentEditorActivity, "${packageName}.updates", photo)
                        cameraUri = uri
                        startActivityForResult(Intent(MediaStore.ACTION_IMAGE_CAPTURE).apply {
                            putExtra(MediaStore.EXTRA_OUTPUT, uri)
                            clipData = android.content.ClipData.newRawUri("scan", uri)
                            addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION or Intent.FLAG_GRANT_WRITE_URI_PERMISSION)
                        }, 883)
                        return true
                    } catch (_: Exception) { cameraUri = null }
                }
                try { startActivityForResult(Intent(Intent.ACTION_OPEN_DOCUMENT).apply {
                    addCategory(Intent.CATEGORY_OPENABLE); type = "*/*"
                    val extraMimes=mapOf("txt" to "text/plain","csv" to "text/csv","png" to "image/png","jpg" to "image/jpeg","jpeg" to "image/jpeg","webp" to "image/webp")
                    val requested=params.acceptTypes.flatMap{it.split(",")}.mapNotNull{raw->
                        val type=raw.trim().lowercase()
                        if(type.startsWith("."))mimes[type.drop(1)]?:extraMimes[type.drop(1)]
                        else type.takeIf{it.contains("/")}
                    }.distinct().toTypedArray()
                    val supported=(mimes.values+listOf("image/png","image/jpeg","image/webp","text/plain","text/csv")).toTypedArray()
                    putExtra(Intent.EXTRA_MIME_TYPES, if(requested.isEmpty()||requested.contains("*/*")) supported else requested)
                    putExtra(Intent.EXTRA_ALLOW_MULTIPLE, params.mode == FileChooserParams.MODE_OPEN_MULTIPLE)
                    addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
                }, 881) } catch (_: Exception) { chooser?.onReceiveValue(null); chooser = null }
                return true
            }
        }
        web.loadUrl(asset)
    }
    override fun onNewIntent(intent: Intent) { super.onNewIntent(intent);setIntent(intent);if(ready)receive(intent) }

    @Suppress("DEPRECATION")
    private fun receive(intent: Intent) {
        val direct=intent.getStringExtra("tool")
        if(direct!=null){
            if(direct !in directTools){message("Unsupported document tool.");finish();return}
            val quoted=JSONObject.quote(direct)
            // Select the existing bundled editor, not a second implementation.
            // The editor's catalog click invokes the current scanner/editor code.
            web.evaluateJavascript("""(function(){const id=$quoted;const button=document.querySelector('[data-tool="'+id+'"]');if(!button)return false;button.click();document.addEventListener('click',function(e){if(e.target.closest&&e.target.closest('[data-ds="all"]')){e.preventDefault();e.stopImmediatePropagation();KBLocalNative.close();}},true);return true;})()"""){value->
                if(value!="true"&&!isFinishing){message("Document tool unavailable.");finish()}
            }
            return
        }
        val uri = intent.getStringExtra("localPath")?.let{Uri.fromFile(java.io.File(it))} ?: when (intent.action) {
            Intent.ACTION_VIEW -> intent.data
            Intent.ACTION_SEND -> intent.getParcelableExtra<Uri>(Intent.EXTRA_STREAM)
            else -> null
        } ?: return
        if (uri.scheme !in listOf("content", "file")) return
        if(uri.scheme=="file"){
            val candidate=java.io.File(uri.path ?: return).canonicalFile
            if(candidate.parentFile!=cacheDir.canonicalFile || !candidate.name.startsWith("shared-"))return
            ownedInput=candidate
        }
        val request = ++generation
        io.execute {
            try {
                val name = if (uri.scheme == "content") contentResolver.query(uri, arrayOf(OpenableColumns.DISPLAY_NAME), null, null, null)?.use { if (it.moveToFirst()) it.getString(0) else null } else intent.getStringExtra("name") ?: uri.lastPathSegment
                val mime=if(uri.scheme=="file")intent.type else contentResolver.getType(uri)?:intent.type
                val ext=name?.substringAfterLast('.', "")?.lowercase()?.takeIf { it in mimes }?:mimes.entries.find { it.value==mime }?.key?:throw IllegalArgumentException()
                require(mime==null||mime=="application/octet-stream"||mime==mimes[ext])
                val original=(name?:"document."+ext).substringAfterLast('/').take(180)
                val safeName=if(original.endsWith("."+ext,true))original else original+"."+ext
                val bytes=contentResolver.openInputStream(uri)?.use { input ->
                    val out=ByteArrayOutputStream();val buffer=ByteArray(65536);var count=0
                    while(true){val n=input.read(buffer);if(n<0)break;count+=n;require(count<=10*1024*1024);out.write(buffer,0,n)}
                    out.toByteArray()
                }?:throw IllegalArgumentException()
                val isPdf=bytes.size>5&&bytes.copyOfRange(0,5).toString(Charsets.US_ASCII)=="%PDF-"
                require(if(ext=="pdf")isPdf else bytes.size>4&&bytes[0]==80.toByte()&&bytes[1]==75.toByte())
                val encoded=Base64.encodeToString(bytes,Base64.NO_WRAP)
                runOnUiThread {
                    if(request!=generation||isFinishing)return@runOnUiThread
                    web.evaluateJavascript("window.kbChunks=[];",null)
                    sendChunk(encoded,0,request,safeName,mimes.getValue(ext))
                }
            }catch(_:Exception){message("Cannot open document. Supported PDF, DOCX, XLSX, PPTX up to 10 MB.")}finally{ownedInput?.delete();ownedInput=null}
        }
    }
    private fun sendChunk(data:String,offset:Int,request:Int,name:String,mime:String){
        if(request!=generation||isFinishing)return
        if(offset>=data.length){
            val js="(function(){let n=0;const run=()=>{if(window.kbOpenNative){window.kbOpenNative(window.kbChunks.join(''),"+JSONObject.quote(name)+","+JSONObject.quote(mime)+");window.kbChunks=[];}else if(n++<100)setTimeout(run,100);};run();})()"
            web.evaluateJavascript(js,null);return
        }
        val end=minOf(offset+65536,data.length)
        web.evaluateJavascript("window.kbChunks.push("+JSONObject.quote(data.substring(offset,end))+");"){sendChunk(data,end,request,name,mime)}
    }
    private inner class Bridge {
        private var chunks=StringBuilder()
        private var bad=false
        @JavascriptInterface fun close(){runOnUiThread{finish()}}
        @JavascriptInterface @Synchronized fun begin(){chunks=StringBuilder();bad=false}
        @JavascriptInterface @Synchronized fun append(piece:String){if(piece.length>131072||chunks.length+piece.length>30*1024*1024){bad=true;chunks=StringBuilder();return};if(!bad)chunks.append(piece)}
        @JavascriptInterface @Synchronized fun finish(name:String){
            val ext=name.substringAfterLast('.', "").lowercase()
            if(bad||ext !in outputMimes||name.contains('/')||name.contains('\\')){message("Invalid output");return}
            val bytes=try{Base64.decode(chunks.toString(),Base64.DEFAULT)}catch(_:Exception){message("Invalid output");return}finally{chunks=StringBuilder()}
            if(bytes.isEmpty()||bytes.size>20*1024*1024){message("Output exceeds 20 MB");return}
            if(Build.VERSION.SDK_INT>=29)io.execute{
                var uri:Uri?=null
                try {
                    val values=ContentValues().apply{put(MediaStore.Downloads.DISPLAY_NAME,name.take(180));put(MediaStore.Downloads.MIME_TYPE,outputMimes.getValue(ext));put(MediaStore.Downloads.RELATIVE_PATH,"Download/KB Smart Print");put(MediaStore.Downloads.IS_PENDING,1)}
                    val dest=contentResolver.insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI,values)?:throw IllegalStateException();uri=dest
                    contentResolver.openOutputStream(dest)?.use{it.write(bytes)}?:throw IllegalStateException()
                    contentResolver.update(dest,ContentValues().apply{put(MediaStore.Downloads.IS_PENDING,0)},null,null)
                    message("Saved to Downloads/KB Smart Print")
                }catch(_:Exception){uri?.let{contentResolver.delete(it,null,null)};message("Save failed")}
            }else runOnUiThread{
                if(saveBytes!=null){message("Finish previous save");return@runOnUiThread}
                saveBytes=bytes
                startActivityForResult(Intent(Intent.ACTION_CREATE_DOCUMENT).apply{addCategory(Intent.CATEGORY_OPENABLE);type=outputMimes.getValue(ext);putExtra(Intent.EXTRA_TITLE,name)},882)
            }
        }
    }
    @Deprecated("Document picker callbacks")
    override fun onActivityResult(req:Int,result:Int,data:Intent?){
        super.onActivityResult(req,result,data)
        if(req==881){
            val selected = if(result==RESULT_OK) data?.clipData?.let { clip -> Array(clip.itemCount) { clip.getItemAt(it).uri } } ?: data?.data?.let{arrayOf(it)} else null
            chooser?.onReceiveValue(selected);chooser=null
        }
        if(req==883){val uri=cameraUri;cameraUri=null;chooser?.onReceiveValue(if(result==RESULT_OK&&uri!=null)arrayOf(uri)else null);chooser=null}
        if(req==882){val bytes=saveBytes;saveBytes=null;if(result==RESULT_OK&&bytes!=null)data?.data?.let{uri->io.execute{try{contentResolver.openOutputStream(uri)?.use{it.write(bytes)}?:throw IllegalStateException();message("Saved document")}catch(_:Exception){message("Save failed")}}}}
    }
    private fun message(s:String)=runOnUiThread{if(!isFinishing)Toast.makeText(this,s,Toast.LENGTH_SHORT).show()}
    override fun onDestroy(){generation++;ownedInput?.delete();scanFiles.forEach{it.delete()};chooser?.onReceiveValue(null);web.removeJavascriptInterface("KBLocalNative");web.destroy();io.shutdown();super.onDestroy()}
}

