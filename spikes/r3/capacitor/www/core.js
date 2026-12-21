// Stands in for the shared core's own mail and sentence reader, run in the background by JavaScriptEngine.
function readLine(text) {
  const m = /(?:rs\.?|inr|₹)?\s*([\d,]+(?:\.\d{1,2})?)\s+(?:for|at|to)\s+(.+)/i.exec(text);
  return JSON.stringify(m ? { minor: Math.round(parseFloat(m[1].replace(/,/g, '')) * 100), what: m[2] } : { unread: true });
}
