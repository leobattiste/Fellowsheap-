import SwiftUI

struct BookmarksView: View {
    @Environment(AppStore.self) private var store
    private let columns = [GridItem(.flexible(), spacing: 12), GridItem(.flexible(), spacing: 12)]

    var body: some View {
        let list = store.saved.compactMap(store.fellow)
        ScrollView {
            VStack(alignment: .leading, spacing: 16) {
                Text("Bookmarks").font(.largeTitle.bold())
                if list.isEmpty {
                    EmptyState(symbol: "bookmark", title: "No bookmarks yet",
                               text: "Tap the bookmark on any Fellow to keep them here for your next plan.",
                               actionTitle: "Browse Fellows") { store.section = .fellows }
                } else {
                    LazyVGrid(columns: columns, spacing: 20) {
                        ForEach(list) { f in
                            NavigationLink(value: Route.fellow(f.id)) { FellowTile(fellow: f) }.buttonStyle(.plain)
                        }
                    }
                }
            }
            .padding(.horizontal, Metric.gutter)
            .padding(.top, 4)
            .padding(.bottom, 32)
        }
        .refreshable { await store.refresh() }
    }
}

struct SettingsView: View {
    @Environment(AppStore.self) private var store
    @Environment(\.openURL) private var openURL

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 24) {
                Text("Settings").font(.largeTitle.bold())

                if let a = store.account, store.isSignedIn {
                    HStack(spacing: 14) {
                        Image(systemName: "person")
                            .font(.system(size: 22, weight: .light))
                            .frame(width: 60, height: 60)
                            .overlay(Circle().strokeBorder(Color.line, lineWidth: 1))
                        VStack(alignment: .leading, spacing: 2) {
                            Text(a.name.isEmpty ? (store.session?.user.email ?? "") : a.name).font(.title3.bold())
                            Text(store.session?.user.email ?? "").font(.subheadline).foregroundStyle(Color.muted)
                        }
                    }
                    .card()

                    group("Account") {
                        RowCard(symbol: "checkmark.seal", label: a.verified == true ? "Identity verified" : "Verify your identity",
                                sub: a.verified == true ? nil : "Available on the website for now", chevron: false)
                        RowCard(symbol: "creditcard", label: "Membership",
                                sub: a.membership.map { "\($0.plan.capitalized) plan" } ?? "Not a member", chevron: false)
                        if store.myListing != nil {
                            RowCard(symbol: "person.text.rectangle", label: "Fellow listing",
                                    sub: a.listing?.hidden == true ? "Hidden" : "Live", chevron: false)
                        }
                    }
                } else {
                    VStack(alignment: .leading, spacing: 12) {
                        Text("Sign in to bookmark Fellows, book time and message.").font(.body)
                        Button("Sign in or create account") { store.authSheet = true }.buttonStyle(.primary)
                    }
                    .card()
                }

                group("More") {
                    Button { openURL(Config.webURL.appendingPathComponent("profile")) } label: {
                        RowCard(symbol: "safari", label: "Manage account on the website")
                    }.buttonStyle(.plain)
                    Button { openURL(Config.webURL.appendingPathComponent("legal/terms")) } label: {
                        RowCard(symbol: "doc.text", label: "Terms of service")
                    }.buttonStyle(.plain)
                    Button { openURL(Config.webURL.appendingPathComponent("legal/privacy")) } label: {
                        RowCard(symbol: "hand.raised", label: "Privacy policy")
                    }.buttonStyle(.plain)
                }

                if store.isSignedIn {
                    Button { Task { await store.signOut() } } label: {
                        RowCard(symbol: "rectangle.portrait.and.arrow.right", label: "Sign out", tint: .danger, chevron: false)
                    }
                    .buttonStyle(.plain)
                } else if store.guest {
                    Button("Back to welcome") { store.guest = false }.buttonStyle(.pill(.plain))
                }
            }
            .padding(.horizontal, Metric.gutter)
            .padding(.top, 4)
            .padding(.bottom, 32)
        }
    }

    private func group<C: View>(_ title: String, @ViewBuilder content: () -> C) -> some View {
        VStack(alignment: .leading, spacing: 10) {
            Text(title).font(.footnote).foregroundStyle(Color.muted).padding(.leading, 4)
            content()
        }
    }
}

struct WelcomeView: View {
    @Environment(AppStore.self) private var store

    var body: some View {
        VStack(alignment: .leading, spacing: 0) {
            Text("Fellowsheap").font(.body)
            Spacer()
            Text("Good company, on your terms.").font(.system(size: 40, weight: .bold)).padding(.bottom, 16)
            Text("Discover and book people who share your interests. Meet in person, talk online, explore somewhere new, or just spend time together.")
                .font(.body).foregroundStyle(Color.muted)
            VStack(alignment: .leading, spacing: 14) {
                point("person.2", "Find people by interest, place, availability and activity.")
                point("checkmark.seal", "Verified Fellows, reviews and clear boundaries.")
                point("hand.raised", "Platonic only. Report or block anyone, anytime.")
            }
            .padding(.vertical, 28)
            Spacer()
            VStack(spacing: 10) {
                Button("Find a Fellow") { store.guest = true }.buttonStyle(.primary)
                Button("Sign in") { store.authSheet = true }.buttonStyle(.secondary)
            }
        }
        .padding(Metric.gutter)
        .padding(.top, 8)
    }

    private func point(_ symbol: String, _ text: String) -> some View {
        HStack(alignment: .top, spacing: 12) {
            Icon(symbol)
            Text(text).font(.body)
        }
    }
}

struct AuthView: View {
    @Environment(AppStore.self) private var store
    @Environment(\.dismiss) private var dismiss
    @State private var signUp = false
    @State private var name = ""
    @State private var email = ""
    @State private var password = ""
    @State private var birthdate = Calendar.current.date(byAdding: .year, value: -25, to: .now) ?? .now
    @State private var city = "Orlando, FL"
    @State private var agree = false
    @State private var busy = false
    @State private var error: String?
    @State private var notice: String?

    private var age: Int { Calendar.current.dateComponents([.year], from: birthdate, to: .now).year ?? 0 }
    private var emailOK: Bool { email.contains("@") && email.contains(".") }
    private var valid: Bool {
        emailOK && password.count >= 8 && (!signUp || (name.trimmingCharacters(in: .whitespaces).contains(" ") && age >= 18 && agree))
    }

    var body: some View {
        VStack(spacing: 0) {
            SheetHeader { dismiss() }
            ScrollView {
                VStack(alignment: .leading, spacing: 20) {
                    Text(signUp ? "Create account" : "Sign in").font(.largeTitle.bold())
                    HStack(spacing: 8) {
                        Button("Sign in") { signUp = false; error = nil }.buttonStyle(.pill(signUp ? .secondary : .primary))
                        Button("Create account") { signUp = true; error = nil }.buttonStyle(.pill(signUp ? .primary : .secondary))
                    }
                    if let notice {
                        Text(notice).font(.body).card()
                    }
                    VStack(spacing: 10) {
                        if signUp {
                            field { TextField("Full name", text: $name).textContentType(.name) }
                        }
                        field {
                            TextField("Email", text: $email)
                                .textContentType(.emailAddress)
                                .keyboardType(.emailAddress)
                                .textInputAutocapitalization(.never)
                                .autocorrectionDisabled()
                        }
                        field { SecureField("Password, 8+ characters", text: $password).textContentType(signUp ? .newPassword : .password) }
                        if signUp {
                            field {
                                DatePicker("Birthday", selection: $birthdate, in: ...Date.now, displayedComponents: .date)
                            }
                            if age < 18 {
                                Text("You must be 18 or older to join.").font(.footnote).foregroundStyle(Color.danger)
                            }
                            field { TextField("City, State", text: $city).textContentType(.addressCityAndState) }
                            Toggle(isOn: $agree) {
                                Text("I'm 18+ and agree to the Terms and the platonic-only policy.").font(.subheadline)
                            }
                            .tint(.ink)
                            .padding(.horizontal, 4)
                        }
                    }
                    if let error {
                        Text(error).font(.subheadline).foregroundStyle(Color.danger)
                    }
                    Button {
                        Task { await submit() }
                    } label: {
                        if busy { ProgressView().tint(.white) } else { Text(signUp ? "Create account" : "Sign in") }
                    }
                    .buttonStyle(.primary)
                    .disabled(!valid || busy)
                    .opacity(valid ? 1 : 0.4)

                    if !signUp {
                        Button("Forgot password") { Task { await reset() } }
                            .buttonStyle(.pill(.plain))
                    }
                }
                .padding(Metric.gutter)
            }
        }
        .background(Color.paper)
    }

    private func field<C: View>(@ViewBuilder _ content: () -> C) -> some View {
        content()
            .font(.body)
            .padding(.horizontal, 20)
            .frame(minHeight: Metric.control)
            .overlay(Capsule().strokeBorder(Color.line, lineWidth: 1))
    }

    private func submit() async {
        error = nil
        busy = true
        defer { busy = false }
        if signUp {
            let (e, confirm) = await store.signUp(name: name.trimmingCharacters(in: .whitespaces), email: email, password: password, birthdate: birthdate, city: city)
            if let e { error = e; return }
            if confirm { notice = "Check your email to confirm your account, then sign in."; signUp = false; return }
        } else {
            if let e = await store.signIn(email: email, password: password) { error = e; return }
        }
        dismiss()
    }

    private func reset() async {
        guard emailOK else { error = "Enter your email first, then tap Forgot password."; return }
        busy = true
        defer { busy = false }
        if let e = await store.resetPassword(email: email) { error = e } else {
            notice = "We sent a reset link to \(email)."
        }
    }
}
