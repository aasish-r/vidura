import Foundation
import LocalAuthentication
import Security

/// Something is here and its lock no longer opens. Never to be taken for "nothing here".
struct Unreadable: Error {}
struct Cancelled: Error {}
struct Refused: Error { let status: OSStatus }

/// The three secrets of this device. They open only on an unlocked phone, stay on this one, and the sealed one asks for a face or a finger each time. With a new
/// finger or a new face that one is gone for good. That is iOS's rule for `biometryCurrentSet`, and it is chosen on purpose (docs/decisions/031).
enum Keychain {
    static let sealed = "sealed"
    private static let service = "day.vidura.app"
    private static func about(_ name: String) -> [CFString: Any] { [kSecClass: kSecClassGenericPassword, kSecAttrService: service, kSecAttrAccount: name, kSecUseDataProtectionKeychain: true] }

    /// What was put here once, so that a lock that is gone is told from one that never was. Names, and nothing of what they hold.
    private static func here(_ name: String) -> String { "kept:\(name)" }
    static func there(_ name: String) -> Bool { UserDefaults.standard.bool(forKey: here(name)) }

    static func save(_ name: String, _ secret: Data, face: Bool = false) throws {
        var add = about(name); add[kSecValueData] = secret
        if face {
            guard let lock = SecAccessControlCreateWithFlags(nil, kSecAttrAccessibleWhenPasscodeSetThisDeviceOnly, .biometryCurrentSet, nil) else { throw Refused(status: errSecParam) }
            add[kSecAttrAccessControl] = lock
        } else { add[kSecAttrAccessible] = kSecAttrAccessibleWhenUnlockedThisDeviceOnly }
        // Changed in one step where it can be: taken away first and refused then, there would be none.
        var status = face ? errSecItemNotFound : SecItemUpdate(about(name) as CFDictionary, [kSecValueData: secret] as CFDictionary)
        if status == errSecItemNotFound { if face { SecItemDelete(about(name) as CFDictionary) }; status = SecItemAdd(add as CFDictionary, nil) }
        guard status == errSecSuccess else { throw Refused(status: status) }
        UserDefaults.standard.set(true, forKey: here(name))
    }

    /// nil: there is none here.
    static func load(_ name: String, asking context: LAContext? = nil) throws -> Data? {
        var ask = about(name); ask[kSecReturnData] = true; ask[kSecMatchLimit] = kSecMatchLimitOne
        if let context { ask[kSecUseAuthenticationContext] = context }
        var got: CFTypeRef?
        switch SecItemCopyMatching(ask as CFDictionary, &got) {
        case errSecSuccess: if let d = got as? Data { return d }; throw Unreadable()
        case errSecItemNotFound: if there(name) { throw Unreadable() }; return nil
        case errSecUserCanceled: throw Cancelled()
        case let status: throw Refused(status: status)
        }
    }

    /// The key of the encrypted database. Made once. If it was here and is not any more, this throws: a new key would make the records unreadable for good.
    static func database() throws -> Data {
        if let key = try load("database") { return key }
        var key = Data(count: 32); let status = key.withUnsafeMutableBytes { SecRandomCopyBytes(kSecRandomDefault, 32, $0.baseAddress!) }
        guard status == errSecSuccess else { throw Refused(status: status) }
        try save("database", key); return key
    }

    static func removeAll() {
        SecItemDelete([kSecClass: kSecClassGenericPassword, kSecAttrService: service, kSecUseDataProtectionKeychain: true] as [CFString: Any] as CFDictionary)
        for name in ["database", "vault", sealed] { UserDefaults.standard.removeObject(forKey: here(name)) }
    }
}
