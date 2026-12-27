package day.vidura.app

import android.content.Context
import android.content.res.ColorStateList
import android.graphics.PixelFormat
import android.graphics.Typeface
import android.graphics.drawable.GradientDrawable
import android.graphics.drawable.RippleDrawable
import android.hardware.display.DisplayManager
import android.os.Build
import android.text.InputFilter
import android.text.InputType
import android.view.Display
import android.view.Gravity
import android.view.KeyEvent
import android.view.View
import android.view.ViewGroup
import android.view.WindowInsets
import android.view.WindowManager
import android.view.inputmethod.EditorInfo
import android.widget.EditText
import android.widget.FrameLayout
import android.widget.LinearLayout
import android.widget.ScrollView
import android.widget.TextView
import android.window.OnBackInvokedCallback
import android.window.OnBackInvokedDispatcher
import kotlin.math.max
import kotlin.math.roundToInt

/**
 * The question over an app that was just opened, as it is drawn on the canvas (FocusAskPhone). An answer is needed for neither way on, and the back gesture simply opens the app.
 * `writes` hears when they begin with words of their own. `done` hears once: the reason, the person's own words, and whether they went back.
 */
class Card(service: Context, private val f: Focusing, private val app: Focusing.App, now: Long, private val writes: () -> Unit, private val done: (why: String?, own: String?, went: String) -> Unit) {
    private val ctx = service.createWindowContext(service.getSystemService(DisplayManager::class.java).getDisplay(Display.DEFAULT_DISPLAY), WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY, null)
    private val windows = ctx.getSystemService(WindowManager::class.java)
    private val dp = ctx.resources.displayMetrics.density
    private val inter = ctx.resources.getFont(R.font.inter)
    private var why: Focusing.Why? = null
    private var over = false
    private val back = if (Build.VERSION.SDK_INT >= 33) OnBackInvokedCallback { close(Pull.OPEN) } else null

    private val chips = f.why.associateWith { w -> pill(w.label, filled = false) { choose(w) } }
    private val own = EditText(ctx).apply {
        hint = f.own; setHintTextColor(ctx.getColor(R.color.ink2)); say(15f, 400, R.color.ink); background = shape(R.color.surface, R.color.field); setPadding(px(18), 0, px(18), 0); minimumHeight = px(48); gravity = Gravity.CENTER_VERTICAL
        inputType = InputType.TYPE_CLASS_TEXT or InputType.TYPE_TEXT_FLAG_CAP_SENTENCES or InputType.TYPE_TEXT_FLAG_AUTO_CORRECT; imeOptions = EditorInfo.IME_ACTION_DONE or EditorInfo.IME_FLAG_NO_PERSONALIZED_LEARNING
        filters = arrayOf(InputFilter.LengthFilter(MOST)); importantForAutofill = View.IMPORTANT_FOR_AUTOFILL_NO
        setOnFocusChangeListener { _, on -> if (on) writes() }
    }
    private val open = quiet(app.open) { close(Pull.OPEN) }
    private val all = object : FrameLayout(ctx) {
        override fun dispatchKeyEvent(e: KeyEvent): Boolean = if (e.keyCode == KeyEvent.KEYCODE_BACK) { if (e.action == KeyEvent.ACTION_UP) close(Pull.OPEN); true } else super.dispatchKeyEvent(e)
        override fun onAttachedToWindow() { super.onAttachedToWindow(); if (Build.VERSION.SDK_INT >= 33) findOnBackInvokedDispatcher()?.registerOnBackInvokedCallback(OnBackInvokedDispatcher.PRIORITY_DEFAULT, back!!) }
    }.apply {
        setBackgroundColor(ctx.getColor(R.color.behind))
        val sheet = LinearLayout(ctx).apply {
            orientation = LinearLayout.VERTICAL; background = shape(R.color.surface, null, 18f); setPadding(px(20), px(22), px(20), px(16))
            add(TextView(ctx).apply { text = f.head(now); say(13f, 600, R.color.now) })
            add(TextView(ctx).apply { text = app.ask; say(24f, 400, R.color.ink); typeface = ctx.resources.getFont(R.font.newsreader_italic); if (Build.VERSION.SDK_INT >= 28) isAccessibilityHeading = true }, top = 8)
            add(Wrap(ctx, px(8)).apply { chips.values.forEach(::addView) }, top = 14)
            add(own, top = 12)
            add(View(ctx).apply { setBackgroundColor(ctx.getColor(R.color.rule)) }, top = 16, high = max(1, px(1)))
            add(Wrap(ctx, px(6)).apply { addView(pill(f.back, filled = true) { close(Pull.BACK) }); addView(open) }, top = 14)
        }
        // Large letters or a keyboard can make it longer than the screen.
        addView(ScrollView(ctx).apply { isVerticalScrollBarEnabled = false; addView(sheet) }, FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT, Gravity.BOTTOM or Gravity.CENTER_HORIZONTAL))
        setOnApplyWindowInsetsListener { v, i -> val s = i.getInsets(WindowInsets.Type.systemBars() or WindowInsets.Type.displayCutout() or WindowInsets.Type.ime()); val side = max(px(16), (v.width - px(WIDE)) / 2); v.setPadding(max(side, s.left), s.top + px(16), max(side, s.right), s.bottom + px(16)); WindowInsets.CONSUMED }
        addOnLayoutChangeListener { v, l, _, r, _, wasL, _, wasR, _ -> if (r - l != wasR - wasL) v.post { v.requestApplyInsets() } }
    }

    fun show() = windows.addView(all, WindowManager.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT, WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY, WindowManager.LayoutParams.FLAG_LAYOUT_IN_SCREEN or WindowManager.LayoutParams.FLAG_HARDWARE_ACCELERATED, PixelFormat.TRANSLUCENT).apply {
        title = app.ask; softInputMode = WindowManager.LayoutParams.SOFT_INPUT_ADJUST_RESIZE or WindowManager.LayoutParams.SOFT_INPUT_STATE_HIDDEN; fitInsetsTypes = 0
        layoutInDisplayCutoutMode = WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_ALWAYS
    })
    fun hide() { over = true; if (Build.VERSION.SDK_INT >= 33) all.findOnBackInvokedDispatcher()?.unregisterOnBackInvokedCallback(back!!); windows.removeViewImmediate(all) }

    private fun close(went: String) { if (over) return; over = true; done(why?.key, own.text.toString(), went) }
    /** A second tap takes it back. */
    private fun choose(w: Focusing.Why) {
        why = w.takeIf { it != why }
        for ((x, chip) in chips) { val on = x == why; chip.isSelected = on; chip.background = press(shape(if (on) R.color.ink else R.color.surface, if (on) R.color.ink else R.color.edge)); chip.setTextColor(ctx.getColor(if (on) R.color.on_action else R.color.ink)) }
        open.text = if (why?.needs == true) app.free else app.open
    }

    private fun px(n: Int) = (n * dp).roundToInt()
    private fun shape(fill: Int, edge: Int?, round: Float = 24f) = GradientDrawable().apply { setColor(ctx.getColor(fill)); cornerRadius = round * dp; edge?.let { setStroke(max(1, px(1)), ctx.getColor(it)) } }
    private fun press(d: GradientDrawable) = RippleDrawable(ColorStateList.valueOf(ctx.getColor(R.color.edge)), d, null)
    private fun TextView.say(size: Float, weight: Int, colour: Int) { textSize = size; typeface = Typeface.create(inter, weight, false); fontVariationSettings = "'wght' $weight"; setTextColor(ctx.getColor(colour)) }
    private fun button(words: String, tap: () -> Unit) = TextView(ctx).apply { text = words; gravity = Gravity.CENTER; minHeight = px(48); isClickable = true; isFocusable = true; setOnClickListener { tap() }; accessibilityDelegate = AsButton }
    private fun pill(words: String, filled: Boolean, tap: () -> Unit) = button(words, tap).apply { say(14f, 500, if (filled) R.color.on_action else R.color.ink); setPadding(px(if (filled) 18 else 14), px(6), px(if (filled) 18 else 14), px(6)); background = press(shape(if (filled) R.color.ink else R.color.surface, if (filled) null else R.color.edge)) }
    private fun quiet(words: String, tap: () -> Unit) = button(words, tap).apply { say(14f, 500, R.color.ink2); setPadding(px(10), px(6), px(10), px(6)); background = press(shape(R.color.surface, null)) }
    private fun LinearLayout.add(v: View, top: Int = 0, high: Int = ViewGroup.LayoutParams.WRAP_CONTENT) = addView(v, LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, high).apply { topMargin = px(top) })

    private object AsButton : View.AccessibilityDelegate() { override fun onInitializeAccessibilityNodeInfo(host: View, info: android.view.accessibility.AccessibilityNodeInfo) { super.onInitializeAccessibilityNodeInfo(host, info); info.className = "android.widget.Button" } }
    private companion object { const val MOST = 200; const val WIDE = 420 }
}

/** Side by side, and on a new line where there is no more room. */
private class Wrap(ctx: Context, private val gap: Int) : ViewGroup(ctx) {
    private fun place(width: Int, at: (View, Int, Int) -> Unit): Int {
        var x = 0; var y = 0; var high = 0
        for (n in 0 until childCount) getChildAt(n).let { c -> if (x > 0 && x + c.measuredWidth > width) { x = 0; y += high + gap; high = 0 }; at(c, x, y); x += c.measuredWidth + gap; high = max(high, c.measuredHeight) }
        return y + high
    }
    override fun onMeasure(w: Int, h: Int) { val width = MeasureSpec.getSize(w); for (n in 0 until childCount) getChildAt(n).measure(MeasureSpec.makeMeasureSpec(width, MeasureSpec.AT_MOST), MeasureSpec.UNSPECIFIED); setMeasuredDimension(width, place(width) { _, _, _ -> }) }
    override fun onLayout(changed: Boolean, l: Int, t: Int, r: Int, b: Int) { place(r - l) { c, x, y -> (if (layoutDirection == LAYOUT_DIRECTION_RTL) r - l - x - c.measuredWidth else x).let { c.layout(it, y, it + c.measuredWidth, y + c.measuredHeight) } } }
}
