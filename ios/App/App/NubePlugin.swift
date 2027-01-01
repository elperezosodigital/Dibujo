import AuthenticationServices
import Capacitor
import CryptoKit
import Security
import UIKit

/// Pantalla principal: Capacitor más el permiso de Google Drive.
class PantallaPrincipal: CAPBridgeViewController {
    override open func capacitorDidLoad() {
        bridge?.registerPluginInstance(NubePlugin())
    }
}

/// Pide a Google un permiso solo para los archivos que crea la app. El inicio de sesión ocurre en la
/// ventana segura del sistema y el permiso queda en el llavero del iPad.
@objc(NubePlugin)
public class NubePlugin: CAPPlugin, CAPBridgedPlugin, ASWebAuthenticationPresentationContextProviding {
    public let identifier = "NubePlugin"
    public let jsName = "Nube"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "token", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "olvidar", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "salir", returnType: CAPPluginReturnPromise)
    ]

    private static let permiso = "https://www.googleapis.com/auth/drive.file"
    private var sesion: ASWebAuthenticationSession?
    private var corto: (token: String, vence: Date)?

    private struct Respuesta: Decodable {
        let access_token: String?
        let expires_in: Double?
        let refresh_token: String?
        let scope: String?
        let error: String?
    }

    // MARK: Métodos que usa la página

    @objc func token(_ call: CAPPluginCall) {
        guard let cliente = call.getString("clientId"), !cliente.isEmpty else { return call.reject("Falta registrar la app", "REGISTRO") }
        let interactivo = call.getBool("interactivo") ?? false
        DispatchQueue.main.async {
            if let c = self.corto, c.vence > Date() { return call.resolve(["token": c.token]) }
            if let largo = Llavero.leer() {
                self.pedir(["client_id": cliente, "grant_type": "refresh_token", "refresh_token": largo]) { r in
                    switch r {
                    case .success(let t) where t.access_token != nil:
                        self.entregar(call, t)
                    case .success(let t) where t.error == "invalid_grant":
                        Llavero.borrar()
                        if interactivo { self.entrar(call, cliente) } else { call.reject("Falta el permiso", "PERMISO") }
                    default:
                        call.reject("Google no respondió", "RED")
                    }
                }
            } else if interactivo {
                self.entrar(call, cliente)
            } else {
                call.reject("Falta el permiso", "PERMISO")
            }
        }
    }

    @objc func olvidar(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            self.corto = nil
            call.resolve()
        }
    }

    @objc func salir(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            self.corto = nil
            Llavero.borrar()
            call.resolve()
        }
    }

    // MARK: Inicio de sesión con PKCE

    private func entrar(_ call: CAPPluginCall, _ cliente: String) {
        let esquema = cliente.split(separator: ".").reversed().joined(separator: ".")
        let vuelta = esquema + ":/oauth2redirect"
        let secreto = Self.azar(), estado = Self.azar()
        let reto = Self.base64url(Data(SHA256.hash(data: Data(secreto.utf8))))
        var url = URLComponents(string: "https://accounts.google.com/o/oauth2/v2/auth")!
        url.queryItems = [
            "client_id": cliente, "redirect_uri": vuelta, "response_type": "code", "scope": Self.permiso,
            "code_challenge": reto, "code_challenge_method": "S256", "state": estado, "prompt": "select_account consent"
        ].map { URLQueryItem(name: $0.key, value: $0.value) }

        let s = ASWebAuthenticationSession(url: url.url!, callbackURLScheme: esquema) { [weak self] destino, _ in
            DispatchQueue.main.async {
                guard let self = self else { return }
                self.sesion = nil
                let datos = destino.flatMap { URLComponents(url: $0, resolvingAgainstBaseURL: false)?.queryItems } ?? []
                let valor = { (n: String) in datos.first { $0.name == n }?.value }
                guard valor("state") == estado, let codigo = valor("code") else { return call.reject("No dio el permiso", "CANCELADO") }
                self.pedir(["client_id": cliente, "grant_type": "authorization_code", "code": codigo, "code_verifier": secreto, "redirect_uri": vuelta]) { r in
                    guard case .success(let t) = r, t.access_token != nil else { return call.reject("Google no respondió", "RED") }
                    guard (t.scope ?? "").split(separator: " ").contains(Substring(Self.permiso)) else { return call.reject("No dio el permiso", "CANCELADO") }
                    if let largo = t.refresh_token { Llavero.guardar(largo) }
                    self.entregar(call, t)
                }
            }
        }
        s.presentationContextProvider = self
        sesion = s
        if !s.start() {
            sesion = nil
            call.reject("No se pudo abrir Google", "RED")
        }
    }

    public func presentationAnchor(for session: ASWebAuthenticationSession) -> ASPresentationAnchor {
        return bridge?.viewController?.view.window ?? ASPresentationAnchor()
    }

    private func entregar(_ call: CAPPluginCall, _ t: Respuesta) {
        let token = t.access_token ?? ""
        corto = (token, Date().addingTimeInterval((t.expires_in ?? 3600) - 120))
        call.resolve(["token": token])
    }

    private func pedir(_ campos: [String: String], _ listo: @escaping (Result<Respuesta, Error>) -> Void) {
        var p = URLRequest(url: URL(string: "https://oauth2.googleapis.com/token")!)
        p.httpMethod = "POST"
        p.setValue("application/x-www-form-urlencoded", forHTTPHeaderField: "Content-Type")
        let seguros = CharacterSet(charactersIn: "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-._~")
        p.httpBody = campos.map { "\($0.key)=\($0.value.addingPercentEncoding(withAllowedCharacters: seguros) ?? "")" }.joined(separator: "&").data(using: .utf8)
        URLSession.shared.dataTask(with: p) { datos, _, error in
            let r: Result<Respuesta, Error> = error.map { .failure($0) } ?? Result { try JSONDecoder().decode(Respuesta.self, from: datos ?? Data()) }
            DispatchQueue.main.async { listo(r) }
        }.resume()
    }

    private static func azar() -> String {
        return base64url(Data((0..<32).map { _ in UInt8.random(in: 0...255) }))
    }

    private static func base64url(_ d: Data) -> String {
        return d.base64EncodedString().replacingOccurrences(of: "+", with: "-").replacingOccurrences(of: "/", with: "_").replacingOccurrences(of: "=", with: "")
    }
}

/// Guarda el permiso largo de Google en el llavero del iPad.
private enum Llavero {
    private static let base: [String: Any] = [kSecClass as String: kSecClassGenericPassword, kSecAttrService as String: "garabatos.nube", kSecAttrAccount as String: "google"]

    static func leer() -> String? {
        var q = base
        q[kSecReturnData as String] = true
        var r: CFTypeRef?
        guard SecItemCopyMatching(q as CFDictionary, &r) == errSecSuccess, let d = r as? Data else { return nil }
        return String(data: d, encoding: .utf8)
    }

    static func guardar(_ t: String) {
        borrar()
        var q = base
        q[kSecValueData as String] = Data(t.utf8)
        q[kSecAttrAccessible as String] = kSecAttrAccessibleAfterFirstUnlockThisDeviceOnly
        SecItemAdd(q as CFDictionary, nil)
    }

    static func borrar() {
        SecItemDelete(base as CFDictionary)
    }
}
