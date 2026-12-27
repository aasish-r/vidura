package day.vidura.app

import android.app.Activity
import android.content.ContentProviderClient
import android.content.ContentResolver
import android.content.Intent
import android.net.Uri
import android.os.Bundle
import android.os.ParcelFileDescriptor
import android.system.ErrnoException
import android.system.Os
import android.system.OsConstants
import androidx.activity.result.ActivityResultLauncher
import androidx.activity.result.contract.ActivityResultContracts
import com.getcapacitor.Plugin
import com.getcapacitor.PluginCall
import com.getcapacitor.PluginMethod
import com.getcapacitor.annotation.CapacitorPlugin
import java.io.FileOutputStream

/**
 * One file on its way to a place the person chose. Until it is closed it can be taken back, and then nothing of it is left.
 * On a full phone the service that keeps the downloads can fail as well, and Android closes every app that holds on to a service that failed. So it is held loosely ("unstable").
 */
internal class Saving(files: ContentResolver, private val at: Uri) {
    private val place: ContentProviderClient = files.acquireUnstableContentProviderClient(at) ?: throw IllegalStateException()
    private val file: ParcelFileDescriptor = try { place.openFile(at, "wt") ?: throw IllegalStateException() } catch (e: Exception) { place.close(); throw e }
    private val out = FileOutputStream(file.fileDescriptor)
    private var sent = 0L
    fun write(part: ByteArray) { out.write(part); sent += part.size }
    /** Some places write only now, so "no room" may come as late as this. And the file is asked how large it is: a shorter one was not saved. A place that cannot say answers -1. */
    fun close() {
        val there = file.statSize
        if (there >= 0) { Os.fsync(file.fileDescriptor); if (there != sent) throw IllegalStateException() }
        file.close(); place.close()
    }
    /** Emptied first: that gives the room back, and the service needs some to note that the file is closed. */
    fun drop(files: ContentResolver): Boolean { runCatching { Os.ftruncate(file.fileDescriptor, 0) }; runCatching { file.close() }; runCatching { place.close() }; return remove(files, at) }
}
/**
 * Takes a file away again. First a moment for the service to note that it was closed: a file that is gone by then makes it fail. It may still fail, and start again, so it is
 * asked more than once. false: it is still there. `DocumentsContract.deleteDocument` does the same call but holds the service tightly, and Vidura was closed with it; these are its own words for the call.
 */
internal fun remove(files: ContentResolver, at: Uri): Boolean {
    repeat(8) {
        Thread.sleep(500)
        val gone = runCatching { files.acquireUnstableContentProviderClient(at)!!.use { it.call("android:deleteDocument", null, Bundle().apply { putParcelable("uri", at) }) } }
        if (gone.isSuccess) return true
    }
    return false
}
/** Android says "no room" as the number of an error, somewhere down the row of causes. */
internal fun noRoom(e: Throwable) = generateSequence(e) { it.cause }.any { it is ErrnoException && (it.errno == OsConstants.ENOSPC || it.errno == OsConstants.EDQUOT) }

/** A paper that was handed over, to keep as a file. Android's own sheet asks for the place, so no leave is needed and no other file can be seen. */
@CapacitorPlugin(name = "Save")
class SavePlugin : Plugin() {
    private lateinit var sheet: ActivityResultLauncher<Intent>
    private var waiting: PluginCall? = null
    private var now: Saving? = null

    override fun load() {
        sheet = bridge.registerForActivityResult(ActivityResultContracts.StartActivityForResult()) { r ->
            val call = waiting; waiting = null; val at = r.data?.data
            if (call != null) call.answer { if (r.resultCode == Activity.RESULT_OK && at != null) now = begin(at); json("open" to (now != null)) }
            else at?.let(::gone)   // nobody waits for it any more, and Android has made an empty file there already
        }
    }
    private fun begin(at: Uri) = try { Saving(context.contentResolver, at) } catch (e: Exception) { gone(at); throw e }
    /** Not on the screen's own thread, because it may have to wait for the service. */
    private fun gone(at: Uri) { val files = context.contentResolver; Thread { remove(files, at) }.start() }
    override fun handleOnDestroy() { val half = now ?: return; now = null; val files = context.contentResolver; Thread { half.drop(files) }.start() }

    @PluginMethod
    fun open(call: PluginCall) {
        if (waiting != null) return call.reject("busy", "busy")
        now?.drop(context.contentResolver); now = null; waiting = call
        try { sheet.launch(Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType(call.getString("type")).putExtra(Intent.EXTRA_TITLE, call.getString("name"))) }
        catch (e: Exception) { waiting = null; call.failed(e) }
    }
    @PluginMethod
    fun write(call: PluginCall) = step(call) { now!!.write(call.getString("data")!!.bytes()) }
    @PluginMethod
    fun close(call: PluginCall) = step(call) { now!!.close(); now = null }
    @PluginMethod
    fun drop(call: PluginCall) = call.answer { val half = now; now = null; json("gone" to (half?.drop(context.contentResolver) ?: true)) }

    private fun step(call: PluginCall, work: () -> Unit) = try { work(); call.resolve() } catch (e: Exception) { if (noRoom(e)) call.reject("full", "full") else call.failed(e) }
}
