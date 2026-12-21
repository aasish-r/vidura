// Measures, in real Chromium with a virtual authenticator, what the move from workers.dev to vidura.day does to a passkey.
// Both names are mapped to a server on this machine, so nothing is sent to the real addresses.
import { chromium } from 'playwright'
import { createServer } from 'node:https'
import { readFileSync } from 'node:fs'

const OLD = 'vidura.example-account.workers.dev', NEW = 'vidura.day', STRANGER = 'stranger.example'
const server = createServer({ key: readFileSync('key.pem'), cert: readFileSync('cert.pem') }, (req, res) => {
  const host = req.headers.host.split(':')[0]
  if (req.url === '/.well-known/webauthn' && (host === OLD || host === NEW)) {
    res.writeHead(200, { 'content-type': 'application/json' })
    return res.end(JSON.stringify({ origins: [`https://${OLD}`, `https://${NEW}`] }))
  }
  res.writeHead(200, { 'content-type': 'text/html' }); res.end('<!doctype html><title>t</title>')
}).listen(8443)

const browser = await chromium.launch({ args: ['--ignore-certificate-errors', '--host-resolver-rules=MAP * 127.0.0.1:8443'] })
let page
/** a fresh browser profile with an empty virtual authenticator */
async function profile() {
  await page?.context().close()
  page = await (await browser.newContext({ ignoreHTTPSErrors: true })).newPage()
  const cdp = await page.context().newCDPSession(page)
  await cdp.send('WebAuthn.enable')
  await cdp.send('WebAuthn.addVirtualAuthenticator', { options: { protocol: 'ctap2', ctap2Version: 'ctap2_1', transport: 'internal', hasResidentKey: true, hasUserVerification: true, isUserVerified: true, automaticPresenceSimulation: true, hasPrf: true } })
}
await profile()

const create = (rpId, user) => page.evaluate(async ([rpId, user]) => {
  try {
    const c = await navigator.credentials.create({ publicKey: {
      rp: { id: rpId, name: 'Vidura' }, user: { id: new TextEncoder().encode(user), name: user, displayName: user }, challenge: crypto.getRandomValues(new Uint8Array(32)),
      pubKeyCredParams: [{ type: 'public-key', alg: -7 }], authenticatorSelection: { residentKey: 'required', userVerification: 'required' },
      extensions: { prf: { eval: { first: new TextEncoder().encode('vidura/1/unlock'), second: new TextEncoder().encode('vidura/1/sealed') } } } } })
    const r = c.getClientExtensionResults().prf
    return { ok: true, enabled: r?.enabled, onCreate: !!r?.results?.first, second: !!r?.results?.second, jsonLeaksPrf: JSON.stringify(c.toJSON()).includes('"first"') }
  } catch (e) { return { ok: false, error: `${e.name}: ${e.message}` } }
}, [rpId, user])
const get = (rpId) => page.evaluate(async (rpId) => {
  try {
    const c = await navigator.credentials.get({ publicKey: { rpId, challenge: crypto.getRandomValues(new Uint8Array(32)), userVerification: 'required',
      extensions: { prf: { eval: { first: new TextEncoder().encode('vidura/1/unlock') } } } } })
    const v = c.getClientExtensionResults().prf?.results?.first
    return { ok: true, user: new TextDecoder().decode(c.response.userHandle), prf: v ? [...new Uint8Array(v)].join(',') : null }
  } catch (e) { return { ok: false, error: `${e.name}: ${e.message}` } }
}, rpId)

const out = []
const check = (name, pass, detail) => { out.push({ name, pass, detail }); console.log(pass ? 'PASS' : 'FAIL', name, JSON.stringify(detail)) }
console.log('Chromium', browser.version())
await page.goto(`https://${OLD}/`)
console.log('capabilities', JSON.stringify(await page.evaluate(() => PublicKeyCredential.getClientCapabilities?.())))
let r = await create(OLD, 'at-old'); check('passkey for the workers.dev address itself', r.ok && r.enabled, r)
check('toJSON() carries the PRF output, so it must be stripped', r.jsonLeaksPrf === true, r)
const a = await get(OLD); check('PRF value at the old address', !!a.prf, { ok: a.ok, user: a.user })
r = await create('workers.dev', 'x'); check('workers.dev alone is refused (public suffix)', !r.ok, r)
r = await create('example-account.workers.dev', 'account-wide'); check('the account name alone is accepted, so every Worker on the account could use it', r.ok, r)
await page.goto(`https://${NEW}/`)
const b = await get(OLD); check('old passkey used at vidura.day gives the same PRF value', b.ok && b.prf === a.prf, { ok: b.ok, error: b.error, user: b.user, same: b.prf === a.prf })
const none = await get(NEW); check('old passkey is not offered for the new name', !none.ok, { ok: none.ok, error: none.error })
await profile()
await page.goto(`https://${OLD}/`)
r = await create(NEW, 'at-new'); check('passkey made at workers.dev but bound to vidura.day from the start', r.ok && r.enabled, r)
const c = await get(NEW)
await page.goto(`https://${NEW}/`)
const d = await get(NEW); check('that passkey simply works at vidura.day, same PRF value', d.ok && !!d.prf && c.prf === d.prf, { ok: d.ok, user: d.user, same: !!c.prf && c.prf === d.prf, first: { ok: c.ok, error: c.error } })
await page.goto(`https://${STRANGER}/`)
const s1 = await get(OLD); check('an unlisted site is refused', !s1.ok, s1)
await browser.close(); server.close()
if (out.some((x) => !x.pass)) process.exitCode = 1
