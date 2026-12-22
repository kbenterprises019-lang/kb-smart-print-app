package com.kbenterprises.smartprint

import android.app.Activity
import android.content.Intent
import android.content.pm.PackageInfo
import android.content.pm.PackageManager
import android.net.Uri
import android.os.Build
import android.provider.Settings
import androidx.core.content.FileProvider
import io.flutter.plugin.common.BinaryMessenger
import io.flutter.plugin.common.MethodChannel
import java.io.File
import java.security.MessageDigest
import java.util.concurrent.Executors

/** Installs only a verified, newer APK of this exact app, through Android's consent UI. */
@Suppress("DEPRECATION")
class ApkUpdateBridge(private val activity: Activity, messenger: BinaryMessenger) {
    private val executor = Executors.newSingleThreadExecutor()
    private val channel = MethodChannel(messenger, "kb.smartprint/updates")
    private val folder get() = File(activity.cacheDir, "updates").canonicalFile
    private var inFlight = false
    private var installerResult: MethodChannel.Result? = null
    private var installerFile: File? = null
    private var installerUri: Uri? = null
    private val requestCode = 4817
    private val pm get() = activity.packageManager
    private val flags get() = if (Build.VERSION.SDK_INT >= 28) PackageManager.GET_SIGNING_CERTIFICATES else PackageManager.GET_SIGNATURES

    init {
        channel.setMethodCallHandler { call, result ->
            when(call.method) {
                "installedBuild" -> result.success(version(pm.getPackageInfo(activity.packageName, 0)).toInt())
                "openInstallSettings" -> {
                    try {
                        if(Build.VERSION.SDK_INT >= 26 && !pm.canRequestPackageInstalls()) {
                            activity.startActivity(Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, Uri.parse("package:"+activity.packageName)))
                        }
                        result.success(null)
                    } catch(e:Exception) { result.error("PERMISSION","Installation settings unavailable.",null) }
                }
                "install" -> {
                    val path=call.argument<String>("path")
                    val build=call.argument<Int>("buildNumber")
                    val digest=call.argument<String>("sha256")
                    if(path==null||build==null||digest==null||inFlight) {
                        result.error("INVALID","Invalid or concurrent installation request.",null)
                    } else {
                        inFlight=true
                        executor.execute { verifyAndInstall(path,build,digest,result) }
                    }
                }
                else -> result.notImplemented()
            }
        }
        cleanupCompleted()
    }

    private fun version(info: PackageInfo): Long =
        if(Build.VERSION.SDK_INT>=28) info.longVersionCode else info.versionCode.toLong()

    private fun signers(info: PackageInfo): Set<String> {
        val signatures=if(Build.VERSION.SDK_INT>=28) info.signingInfo?.apkContentsSigners else info.signatures
        return signatures?.map { hex(MessageDigest.getInstance("SHA-256").digest(it.toByteArray())) }?.toSet() ?: emptySet()
    }
    private fun hex(bytes:ByteArray)=bytes.joinToString(""){"%02x".format(it.toInt() and 255)}
    private fun hash(file: File):String{
        val md=MessageDigest.getInstance("SHA-256")
        file.inputStream().use { input ->
            val buffer=ByteArray(65536)
            while(true){val n=input.read(buffer);if(n<0)break;md.update(buffer,0,n)}
        }
        return hex(md.digest())
    }

    private fun verifyAndInstall(path:String, build:Int, digest:String, result:MethodChannel.Result){
        var owned:File?=null
        try{
            val file=File(path).canonicalFile
            require(file.parentFile==folder && file.name=="kb-update-$build.apk" && file.isFile)
            owned=file
            require(file.length() in 1L..(300L*1024*1024))
            require(digest.matches(Regex("[a-f0-9]{64}")) && hash(file)==digest)
            val installed=pm.getPackageInfo(activity.packageName,flags)
            val archive=pm.getPackageArchiveInfo(file.absolutePath,flags) ?: error("Invalid APK")
            require(archive.packageName==activity.packageName)
            require(version(archive)==build.toLong() && version(archive)>version(installed))
            val current=signers(installed)
            require(current.isNotEmpty() && current==signers(archive))
            activity.runOnUiThread {
                if(Build.VERSION.SDK_INT>=26 && !pm.canRequestPackageInstalls()){
                    inFlight=false;result.success("permission_required");return@runOnUiThread
                }
                try{
                    val uri=FileProvider.getUriForFile(activity,activity.packageName+".updates",file)
                    val intent=Intent(Intent.ACTION_INSTALL_PACKAGE).apply{
                        data=uri
                        addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
                        putExtra(Intent.EXTRA_RETURN_RESULT,true)
                    }
                    installerFile=file;installerUri=uri;installerResult=result
                    activity.startActivityForResult(intent,requestCode)
                }catch(e:Exception){
                    cleanupInstaller();inFlight=false;installerResult=null
                    file.delete();result.error("INSTALL","Android installer unavailable.",null)
                }
            }
        }catch(e:Exception){
            owned?.delete()
            activity.runOnUiThread { inFlight=false;result.error("VERIFY","APK verification failed.",null) }
        }
    }

    private fun cleanupInstaller(){
        installerUri?.let { activity.revokeUriPermission(it,Intent.FLAG_GRANT_READ_URI_PERMISSION) }
        installerFile?.delete()
        installerUri=null;installerFile=null
    }
    fun onActivityResult(code:Int,result:Int){
        if(code!=requestCode)return
        cleanupInstaller()
        inFlight=false
        installerResult?.success(if(result==Activity.RESULT_OK)"installed" else "cancelled")
        installerResult=null
    }

    /** A successful package replacement can kill the process before the result callback.
     * Cleanup only this app's update cache after the new version starts, not customer files.
     */
    fun cleanupCompleted(){
        executor.execute {
            try{
                val installed=version(pm.getPackageInfo(activity.packageName,0))
                val now=System.currentTimeMillis()
                folder.listFiles()?.forEach { file ->
                    val match=Regex("kb-update-(\\d+)\\.apk(?:\\.part)?").matchEntire(file.name)
                    if(match!=null && (match.groupValues[1].toLong()<=installed || now-file.lastModified()>24L*60*60*1000)) file.delete()
                }
            }catch(_:Exception){}
        }
    }
}
