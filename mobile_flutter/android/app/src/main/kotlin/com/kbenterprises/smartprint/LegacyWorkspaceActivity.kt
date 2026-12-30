package com.kbenterprises.smartprint

import android.app.Activity
import android.content.Intent
import android.net.Uri
import android.os.Bundle
import android.util.Base64
import android.webkit.*
import android.widget.*
import androidx.webkit.WebViewAssetLoader
import androidx.webkit.WebViewCompat
import androidx.webkit.WebViewFeature
import org.json.JSONObject
import java.io.File
import java.net.URLConnection

/** Bundled original UI; no network pages can invoke the native bridge. */
class LegacyWorkspaceActivity : Activity() {
    private lateinit var web: WebView
    private lateinit var owner: String
    private var staging: File? = null
    private var exportFile: File? = null
    private var targetName = ""
    private var kind = ""
    private var count = 0L
    private var total = 0L
    private var chooser: ValueCallback<Array<Uri>>? = null
    private val origin = "https://localhost"
    override fun onCreate(state: Bundle?) {
        super.onCreate(state)
        owner = intent.getStringExtra("owner") ?: ""
        if (!owner.matches(Regex("[A-Za-z0-9_-]{1,128}"))) { finish(); return }
        val layout = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL }
        layout.addView(Button(this).apply { text = "Close saved workspace"; setOnClickListener { finish() } })
        if (!WebViewFeature.isFeatureSupported(WebViewFeature.WEB_MESSAGE_LISTENER)) {
            layout.addView(TextView(this).apply { text = "Original tools require a supported Android System WebView." })
            setContentView(layout); return
        }
        web = WebView(this)
        layout.addView(web, LinearLayout.LayoutParams(-1, 0, 1f))
        setContentView(layout)
        val assetsLoader = WebViewAssetLoader.Builder().setDomain("localhost").addPathHandler("/workspace/", WebViewAssetLoader.PathHandler { path ->
            if (path.contains("..") || path.startsWith("/")) return@PathHandler null
            try {
                val file = if (path.isEmpty()) "index.html" else path
                val mime = when(file.substringAfterLast('.')) {
                    "html" -> "text/html"; "js", "mjs" -> "application/javascript"; "css" -> "text/css"
                    "svg" -> "image/svg+xml"; "json" -> "application/json"; "woff2" -> "font/woff2"
                    else -> URLConnection.guessContentTypeFromName(file) ?: "application/octet-stream"
                }
                WebResourceResponse(mime, if(mime.startsWith("text/") || mime.contains("javascript")) "UTF-8" else null, assets.open("workspace/"+file)).apply {
                    responseHeaders=mapOf("Content-Security-Policy" to "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' blob: data:; font-src 'self' data:; media-src 'self' blob: data:; connect-src 'self' blob: data:; worker-src 'self' blob:; frame-src 'none'; object-src 'none'; base-uri 'self'")
                }
            }catch(e:Exception){null}
        }).build()
        web.settings.apply {
            javaScriptEnabled=true; domStorageEnabled=true
            allowFileAccess=false; allowContentAccess=false
            mixedContentMode=WebSettings.MIXED_CONTENT_NEVER_ALLOW
            setSupportMultipleWindows(false)
        }
        web.webViewClient=object:WebViewClient(){
            override fun shouldOverrideUrlLoading(view:WebView, request:WebResourceRequest):Boolean =
                request.url.scheme!="https" || request.url.host!="localhost" || request.url.port!=-1 || !request.url.path.orEmpty().startsWith("/workspace/")
            override fun shouldInterceptRequest(view:WebView, request:WebResourceRequest):WebResourceResponse =
                assetsLoader.shouldInterceptRequest(request.url) ?: WebResourceResponse("application/json","UTF-8",503,"Unavailable",emptyMap(),"""{"error":"This network tool is unavailable in the bundled workspace."}""".byteInputStream())
        }
        web.webChromeClient=object:WebChromeClient(){
            override fun onShowFileChooser(view:WebView, callback:ValueCallback<Array<Uri>>, params:FileChooserParams):Boolean {
                chooser?.onReceiveValue(null); chooser=callback
                try{startActivityForResult(params.createIntent(),610)}catch(e:Exception){chooser?.onReceiveValue(null);chooser=null}
                return true
            }
        }
        WebViewCompat.addWebMessageListener(web,"KBWorkspace",setOf(origin)){_,message,source,main,reply->
            if(!main || source.toString()!=origin)return@addWebMessageListener
            var id=0
            fun respond(ok:Boolean,error:String?=null){reply.postMessage(JSONObject().put("id",id).put("ok",ok).put("error",error).toString())}
            try{
                val raw=message.data ?: throw IllegalArgumentException("Message unavailable")
                require(raw.length<=100000)
                val input=JSONObject(raw);id=input.getInt("id")
                when(val command=input.getString("cmd")){
                    "pick","track","cloud","logout"->{respond(true);deliver(command)}
                    "begin"->{
                        require(staging==null && exportFile==null)
                        kind=input.getString("kind");require(kind=="print"||kind=="export")
                        targetName=input.getString("name")
                        require(targetName.length in 1..140 && targetName.none{it=='/'||it=='\\'||it.isISOControl()})
                        total=input.getLong("size");count=0
                        require(total in 1..(if(kind=="print")10L else 32L)*1024*1024)
                        if(kind=="print")require(targetName.substringAfterLast('.').lowercase() in listOf("pdf","jpg","jpeg","png","webp"))
                        staging=File.createTempFile("workspace-", ".part",cacheDir);respond(true)
                    }
                    "chunk"->{
                        val f=staging?:error("No active transfer")
                        val bytes=Base64.decode(input.getString("data"),Base64.DEFAULT)
                        require(bytes.size in 1..65536 && count+bytes.size<=total)
                        f.appendBytes(bytes);count+=bytes.size;respond(true)
                    }
                    "cancel"->{staging?.delete();staging=null;respond(true)}
                    "end"->{
                        val f=staging?:error("No active transfer");require(count==total)
                        if(kind=="print"){staging=null;respond(true);deliver("print",f,targetName)}
                        else {
                            val picker=Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("application/octet-stream").putExtra(Intent.EXTRA_TITLE,targetName)
                            exportFile=f;staging=null
                            try{startActivityForResult(picker,611);respond(true)}catch(e:Exception){exportFile=null;f.delete();throw e}
                        }
                    }
                    else->error("Unsupported workspace action")
                }
            }catch(e:Exception){respond(false,e.message?:"Workspace action failed")}
        }
        val login=intent.getStringExtra("login").orEmpty()
        if(login.isEmpty()||login.length>254){finish();return}
        web.loadUrl(origin+"/workspace/index.html?owner="+Uri.encode(owner)+"&login="+Uri.encode(login)+(if(intent.getBooleanExtra("archiveOnly",false)) "&archive=1" else ""))
    }
    private fun deliver(command:String,file:File?=null,name:String?=null){
        setResult(RESULT_OK,Intent().putExtra("owner",owner).putExtra("command",command).putExtra("path",file?.absolutePath).putExtra("name",name));finish()
    }
    @Deprecated("Android file chooser")
    override fun onActivityResult(requestCode:Int,resultCode:Int,data:Intent?){
        super.onActivityResult(requestCode,resultCode,data)
        if(requestCode==610){chooser?.onReceiveValue(WebChromeClient.FileChooserParams.parseResult(resultCode,data));chooser=null}
        if(requestCode==611){
            val file=exportFile;exportFile=null
            try{if(resultCode==RESULT_OK && file!=null){
                val uri=data?.data?:error("No destination")
                contentResolver.openOutputStream(uri)?.use{out->file.inputStream().use{it.copyTo(out)}}?:error("Cannot save document")
                Toast.makeText(this,"File saved",Toast.LENGTH_SHORT).show()
            }}catch(e:Exception){Toast.makeText(this,"Could not save file",Toast.LENGTH_LONG).show()}finally{file?.delete()}
        }
    }
    override fun onDestroy(){
        staging?.delete();exportFile?.delete();chooser?.onReceiveValue(null)
        if(::web.isInitialized)web.destroy()
        super.onDestroy()
    }
}


