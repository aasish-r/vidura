import AuthenticationServices
import Capacitor
import CryptoKit

/// Hands the page's question to iOS's own sheet and its answer back, in the standard's own JSON, as on Android. iOS asks only for addresses that are tied to this app, by a right in
/// the app and a file at the address; for any other it answers with a fault. Without the values that open the vault a passkey opens nothing, and the page says so.
@objc(PasskeysPlugin) final class PasskeysPlugin: CAPPlugin, CAPBridgedPlugin, ASAuthorizationControllerDelegate, ASAuthorizationControllerPresentationContextProviding {
    let identifier = "PasskeysPlugin", jsName = "Passkeys", pluginMethods = ["create", "get"].map { CAPPluginMethod(name: $0, returnType: CAPPluginReturnPromise) }
    private var waiting: CAPPluginCall?, sheet: ASAuthorizationController?

    /// The part of the standard's question that iOS wants to know.
    struct Question: Decodable {
        struct Party: Decodable { var id: String }
        struct User: Decodable { var id: String; var name: String }
        struct Known: Decodable { var id: String }
        struct Extensions: Decodable { struct Prf: Decodable { struct Eval: Decodable { var first: String; var second: String }; var eval: Eval }; var prf: Prf }
        var challenge: String; var rp: Party?; var user: User?; var rpId: String?; var allowCredentials: [Known]?; var extensions: Extensions
        var salts: (Data, Data)? { Data(page: extensions.prf.eval.first).flatMap { a in Data(page: extensions.prf.eval.second).map { (a, $0) } } }
    }
    private func question(_ call: CAPPluginCall) -> Question? { call.getString("json")?.data(using: .utf8).flatMap { try? JSONDecoder().decode(Question.self, from: $0) } }

    @objc func create(_ call: CAPPluginCall) {
        guard let q = question(call), let host = q.rp?.id, let user = q.user, let id = Data(page: user.id), let challenge = Data(page: q.challenge), let (a, b) = q.salts else { return call.reject("question", "question") }
        let r = ASAuthorizationPlatformPublicKeyCredentialProvider(relyingPartyIdentifier: host).createCredentialRegistrationRequest(challenge: challenge, name: user.name, userID: id)
        r.userVerificationPreference = .required; r.prf = .inputValues(.init(saltInput1: a, saltInput2: b)); ask(r, call)
    }
    @objc func get(_ call: CAPPluginCall) {
        guard let q = question(call), let host = q.rpId, let challenge = Data(page: q.challenge), let (a, b) = q.salts else { return call.reject("question", "question") }
        let r = ASAuthorizationPlatformPublicKeyCredentialProvider(relyingPartyIdentifier: host).createCredentialAssertionRequest(challenge: challenge)
        r.userVerificationPreference = .required; r.prf = .inputValues(.init(saltInput1: a, saltInput2: b))
        r.allowedCredentials = (q.allowCredentials ?? []).compactMap { Data(page: $0.id).map(ASAuthorizationPlatformPublicKeyCredentialDescriptor.init(credentialID:)) }; ask(r, call)
    }
    private func ask(_ r: ASAuthorizationRequest, _ call: CAPPluginCall) {
        DispatchQueue.main.async { [self] in
            guard waiting == nil else { return call.reject("busy", "busy") }
            let c = ASAuthorizationController(authorizationRequests: [r]); c.delegate = self; c.presentationContextProvider = self; waiting = call; sheet = c; c.performRequests()
        }
    }
    func presentationAnchor(for controller: ASAuthorizationController) -> ASPresentationAnchor { Screen.now?.view.window ?? ASPresentationAnchor() }

    func authorizationController(controller: ASAuthorizationController, didCompleteWithAuthorization a: ASAuthorization) {
        var id = Data(), response: [String: Any] = [:], first: SymmetricKey?, second: SymmetricKey?
        if let c = a.credential as? ASAuthorizationPlatformPublicKeyCredentialRegistration { id = c.credentialID; first = c.prf?.first; second = c.prf?.second }
        else if let c = a.credential as? ASAuthorizationPlatformPublicKeyCredentialAssertion { id = c.credentialID; first = c.prf?.first; second = c.prf?.second; response = ["userHandle": c.userID.base64EncodedString(), "authenticatorData": c.rawAuthenticatorData.base64EncodedString()] }
        else { return end { $0.reject("other", "other") } }
        let text = { (k: SymmetricKey) in k.withUnsafeBytes { Data($0).base64EncodedString() } }
        var out: [String: Any] = ["id": id.base64EncodedString(), "rawId": id.base64EncodedString(), "response": response]
        if let first, let second { out["clientExtensionResults"] = ["prf": ["results": ["first": text(first), "second": text(second)]]] }
        guard let d = try? JSONSerialization.data(withJSONObject: out), let json = String(data: d, encoding: .utf8) else { return end { $0.reject("answer", "answer") } }
        end { $0.resolve(["json": json]) }
    }
    /// iOS says "canceled" both when the person closed the sheet and when there is no passkey here, as a browser does.
    func authorizationController(controller: ASAuthorizationController, didCompleteWithError error: any Error) {
        let none = (error as? ASAuthorizationError)?.code == .canceled
        end { if !none { $0.failed(error) } else if $0.methodName == "get" { $0.resolve([:]) } else { $0.reject("cancelled", "cancelled") } }
    }
    private func end(_ say: (CAPPluginCall) -> Void) { if let waiting { say(waiting) }; waiting = nil; sheet = nil }
}
