import Foundation
import Observation
import Supabase

let supabase = SupabaseClient(supabaseURL: Config.supabaseURL, supabaseKey: Config.supabaseKey)

enum AppSection: String, CaseIterable, Identifiable {
    case fellows, messages, bookings, bookmarks, settings
    var id: String { rawValue }
    var label: String {
        switch self {
        case .fellows: return "Fellows"
        case .messages: return "Messages"
        case .bookings: return "Bookings"
        case .bookmarks: return "Bookmarks"
        case .settings: return "Settings"
        }
    }
    var symbol: String {
        switch self {
        case .fellows: return "person.2"
        case .messages: return "bubble.left"
        case .bookings: return "calendar"
        case .bookmarks: return "bookmark"
        case .settings: return "gearshape"
        }
    }
}

@MainActor
@Observable
final class AppStore {
    var ready = false
    var session: Session?
    var account: Account?
    var fellows: [Fellow] = []
    var saved: [String] = []
    var loadingFellows = false
    var toast: String?
    var section: AppSection = .fellows
    var authSheet = false
    var guest: Bool = UserDefaults.standard.bool(forKey: "guest") {
        didSet { UserDefaults.standard.set(guest, forKey: "guest") }
    }

    private let decoder = JSONDecoder()
    private var toastTask: Task<Void, Never>?

    var isSignedIn: Bool { session != nil }
    var isMember: Bool { account?.membership != nil }
    var myListing: Fellow? { account?.listing.map(Fellow.init(row:)) }
    var myCity: String { account?.place.isEmpty == false ? account!.place : "Orlando, FL" }

    // MARK: Lifecycle

    func start() async {
        session = try? await supabase.auth.session
        ready = true
        async let a: Void = loadFellows()
        async let b: Void = loadAccount()
        _ = await (a, b)
        for await change in supabase.auth.authStateChanges {
            switch change.event {
            case .signedIn, .signedOut, .tokenRefreshed, .userUpdated:
                let wasSignedIn = session != nil
                session = change.session
                if wasSignedIn != (change.session != nil) { await loadAccount() }
            default:
                break
            }
        }
    }

    func refresh() async {
        async let a: Void = loadFellows()
        async let b: Void = loadAccount()
        _ = await (a, b)
    }

    func loadFellows() async {
        loadingFellows = fellows.isEmpty
        defer { loadingFellows = false }
        do {
            let data = try await supabase.rpc("fellow_directory").execute().data
            fellows = try decoder.decode([ListingRow].self, from: data).map(Fellow.init(row:))
        } catch {
            show("Couldn't load Fellows. Pull to retry.")
        }
    }

    func loadAccount() async {
        guard session != nil else { account = nil; saved = []; return }
        do {
            let data = try await supabase.rpc("my_account").execute().data
            let a = try decoder.decode(Account?.self, from: data)
            account = a
            saved = a?.saved ?? []
        } catch {
            account = nil
        }
    }

    func reviews(for id: String) async -> [Review] {
        guard let data = try? await supabase.rpc("fellow_reviews", params: ["p_fellow": id]).execute().data else { return [] }
        return (try? decoder.decode([Review].self, from: data)) ?? []
    }

    func fellow(_ id: String) -> Fellow? { fellows.first { $0.id == id } }

    // MARK: Auth

    func signIn(email: String, password: String) async -> String? {
        do {
            _ = try await supabase.auth.signIn(email: email, password: password)
            show("Signed in")
            return nil
        } catch {
            let m = error.localizedDescription
            return m.contains("Invalid login") ? "That email and password don't match. Try again or reset your password." : m
        }
    }

    /// Returns (error, needsEmailConfirmation).
    func signUp(name: String, email: String, password: String, birthdate: Date, city: String) async -> (String?, Bool) {
        let parts = city.split(separator: ",").map { $0.trimmingCharacters(in: .whitespaces) }
        let f = DateFormatter()
        f.dateFormat = "yyyy-MM-dd"
        f.locale = Locale(identifier: "en_US_POSIX")
        do {
            let res = try await supabase.auth.signUp(
                email: email,
                password: password,
                data: [
                    "full_name": .string(name),
                    "birthdate": .string(f.string(from: birthdate)),
                    "city": .string(parts.first ?? ""),
                    "state": .string(parts.count > 1 ? parts[1] : ""),
                ],
                redirectTo: Config.webURL.appendingPathComponent("discover")
            )
            if res.session == nil { return (nil, true) }
            show("Welcome to Fellowsheap")
            return (nil, false)
        } catch {
            return (error.localizedDescription, false)
        }
    }

    func resetPassword(email: String) async -> String? {
        do {
            try await supabase.auth.resetPasswordForEmail(email, redirectTo: Config.webURL.appendingPathComponent("reset-password"))
            return nil
        } catch {
            return error.localizedDescription
        }
    }

    func signOut() async {
        try? await supabase.auth.signOut()
        session = nil
        account = nil
        saved = []
        section = .fellows
        show("Signed out")
    }

    // MARK: Bookmarks

    func isSaved(_ id: String) -> Bool { saved.contains(id) }

    func toggleSave(_ id: String) async {
        guard let me = session?.user.id.uuidString.lowercased() else { authSheet = true; return }
        let on = !isSaved(id)
        if on && !isMember { show("Bookmarks come with membership"); return }
        saved = on ? [id] + saved : saved.filter { $0 != id }
        show(on ? "Bookmarked" : "Bookmark removed")
        do {
            if on {
                try await supabase.from("saved_fellows").insert(SavedRow(member_id: me, fellow_id: id)).execute()
            } else {
                try await supabase.from("saved_fellows").delete().eq("member_id", value: me).eq("fellow_id", value: id).execute()
            }
        } catch {
            saved = on ? saved.filter { $0 != id } : [id] + saved
            show("Couldn't update bookmark")
        }
    }

    // MARK: Toast

    func show(_ text: String) {
        toastTask?.cancel()
        toast = text
        toastTask = Task {
            try? await Task.sleep(for: .seconds(2.2))
            if !Task.isCancelled { toast = nil }
        }
    }
}

private struct SavedRow: Encodable {
    let member_id: String
    let fellow_id: String
}
