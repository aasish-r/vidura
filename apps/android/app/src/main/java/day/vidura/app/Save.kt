package day.vidura.app

import android.app.Activity
import android.content.ContentResolver
import android.content.Intent
import android.content.res.AssetFileDescriptor
import android.net.Uri
import android.provider.DocumentsContract
import android.system.ErrnoException
import android.system.OsConstants
import androidx.activity.result.ActivityResultLauncher
import androidx.activity.result.contract.ActivityResultContracts
import com.getcapacitor.Plugin
import com.getcapacitor.PluginCall
import com.getcapacitor.PluginMethod
import com.getcapacitor.annotation.CapacitorPlugin
import java.io.OutputStream

/** One file on its way to a place the person chose. Until it is closed it can be taken back, and then nothing of it is left. */
internal class Saving(private val files: ContentResolver, private val at: Uri) {
    private val out: OutputStream = files.openOutputStream(at, "wt") ?: throw IllegalStateException()
    private var sent = 0L
    fun write(part: ByteArray) { out.write(part); sent += part.size }
    /** Some places write only now, so "no room" may come as late as this. And whoever keeps the file is asked how large it is: a shorter one was not saved. */
    fun close() {
        out.close()
        val there = files.openAssetFileDescriptor(at, "r")?.use { it.length } ?: AssetFileDescriptor.UNKNOWN_LENGTH
        if (there != AssetFileDescriptor.UNKNOWN_LENGTH && there != sent) throw IllegalStateException()
    }
    fun drop() { runCatching { out.close() }; runCatching { DocumentsContract.deleteDocument(files, at) } }
}
/** Android says "no room" as the number of an error, somewhere down the row of causes. */
internal fun noRoom(e: Throwable) = generateSequence(e) { it.cause }.any { it is ErrnoException && (it.errno == OsConstants.ENOSPC || it.errno == OsConstants.EDQUOT) }

/** "Give me everything", as a file. Android's own sheet asks for the place, so no leave is needed and no other file can be seen. */
@CapacitorPlugin(name = "Save")
class SavePlugin : Plugin() {
    private lateinit var sheet: ActivityResultLauncher<Intent>
    private var waiting: PluginCall? = null
    private var now: Saving? = null

    override fun load() {
        sheet = bridge.registerForActivityResult(ActivityResultContracts.StartActivityForResult()) { r ->
            val call = waiting; waiting = null; val at = r.data?.data
            if (call != null) call.answer { if (r.resultCode == Activity.RESULT_OK && at != null) now = begin(at); json("open" to (now != null)) }
            else at?.let(::remove)   // nobody waits for it any more, and Android has made an empty file there already
        }
    }
    private fun begin(at: Uri) = try { Saving(context.contentResolver, at) } catch (e: Exception) { remove(at); throw e }
    private fun remove(at: Uri) { runCatching { DocumentsContract.deleteDocument(context.contentResolver, at) } }
    override fun handleOnDestroy() { now?.drop(); now = null }

    @PluginMethod
    fun open(call: PluginCall) {
        if (waiting != null) return call.reject("busy", "busy")
        now?.drop(); now = null; waiting = call
        try { sheet.launch(Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType(call.getString("type")).putExtra(Intent.EXTRA_TITLE, call.getString("name"))) }
        catch (e: Exception) { waiting = null; call.failed(e) }
    }
    @PluginMethod
    fun write(call: PluginCall) = step(call) { now!!.write(call.getString("data")!!.bytes()) }
    @PluginMethod
    fun close(call: PluginCall) = step(call) { now!!.close(); now = null }
    @PluginMethod
    fun drop(call: PluginCall) = step(call) { now?.drop(); now = null }

    private fun step(call: PluginCall, work: () -> Unit) = try { work(); call.resolve() } catch (e: Exception) { if (noRoom(e)) call.reject("full", "full") else call.failed(e) }
}
