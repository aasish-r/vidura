package day.vidura.spike.cap

import android.database.Cursor
import android.os.Process
import android.os.SystemClock
import com.getcapacitor.JSObject
import com.getcapacitor.Plugin
import com.getcapacitor.PluginCall
import com.getcapacitor.PluginMethod
import com.getcapacitor.annotation.CapacitorPlugin
import org.json.JSONArray
import org.json.JSONObject
import java.util.concurrent.Executors

@CapacitorPlugin(name = "VaultDb")
class VaultDbPlugin : Plugin() {
    private val io = Executors.newSingleThreadExecutor()

    private fun work(call: PluginCall, f: () -> JSObject) = io.execute {
        try { call.resolve(f()) } catch (e: Exception) { call.reject(e.javaClass.simpleName + ": " + e.message) }
    }

    private fun rows(sql: String): JSONArray {
        val out = JSONArray()
        Vault.open(context).rawQuery(sql, null as Array<String>?).use { c ->
            val names = c.columnNames
            while (c.moveToNext()) {
                val o = JSONObject()
                for (i in names.indices) when (c.getType(i)) {
                    Cursor.FIELD_TYPE_INTEGER -> o.put(names[i], c.getLong(i))
                    Cursor.FIELD_TYPE_FLOAT -> o.put(names[i], c.getDouble(i))
                    Cursor.FIELD_TYPE_NULL -> o.put(names[i], JSONObject.NULL)
                    else -> o.put(names[i], c.getString(i))
                }
                out.put(o)
            }
        }
        return out
    }

    private fun one(sql: String): String {
        val r = rows(sql)
        return if (r.length() == 0) "" else r.getJSONObject(0).let { it.get(it.keys().next()).toString() }
    }

    @PluginMethod fun uptime(call: PluginCall) =
        call.resolve(JSObject().put("ms", SystemClock.elapsedRealtime() - Process.getStartElapsedRealtime()))

    @PluginMethod fun mode(call: PluginCall) = call.resolve(JSObject().put("mode", activity.intent.getStringExtra("mode") ?: ""))

    @PluginMethod fun look(call: PluginCall) = activity.runOnUiThread {
        call.resolve(JSObject().put("fontScale", context.resources.configuration.fontScale.toDouble()).put("textZoom", bridge.webView.settings.textZoom))
    }

    @PluginMethod fun keyboard(call: PluginCall) = activity.runOnUiThread {
        bridge.webView.requestFocus()
        val m = context.getSystemService(android.view.inputmethod.InputMethodManager::class.java)
        m.showSoftInput(bridge.webView, 0); call.resolve()
    }

    @PluginMethod fun open(call: PluginCall) = work(call) {
        val existed = context.getDatabasePath("spike.db").exists()
        Vault.open(context)
        JSObject().put("existed", existed).put("security", Vault.securityLevel())
            .put("cipher", one("PRAGMA cipher_version")).put("sqlite", one("SELECT sqlite_version()"))
    }

    @PluginMethod fun exec(call: PluginCall) = work(call) { Vault.open(context).execSQL(call.getString("sql")!!); JSObject() }

    @PluginMethod fun query(call: PluginCall) = work(call) { JSObject().put("rows", rows(call.getString("sql")!!)) }

    @PluginMethod fun inbox(call: PluginCall) = work(call) { JSObject().put("rows", rows("SELECT source, body FROM inbox ORDER BY id")) }

    @PluginMethod fun insertMany(call: PluginCall) = work(call) {
        val d = Vault.open(context)
        val rows = call.getArray("rows")!!
        d.beginTransaction()
        try {
            d.compileStatement(call.getString("sql")!!).use { st ->
                for (i in 0 until rows.length()) {
                    val r = rows.getJSONArray(i)
                    for (j in 0 until r.length()) when (val v = r.get(j)) {
                        is Number -> st.bindLong(j + 1, v.toLong())
                        else -> st.bindString(j + 1, v.toString())
                    }
                    st.executeInsert()
                }
            }
            d.setTransactionSuccessful()
        } finally { d.endTransaction() }
        JSObject().put("n", rows.length())
    }
}
