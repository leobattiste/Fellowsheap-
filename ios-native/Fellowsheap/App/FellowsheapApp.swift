import SwiftUI

@main
struct FellowsheapApp: App {
    @State private var store = AppStore()

    var body: some Scene {
        WindowGroup {
            RootView()
                .environment(store)
                .tint(.ink)
                .preferredColorScheme(.light)
        }
    }
}

struct RootView: View {
    @Environment(AppStore.self) private var store

    var body: some View {
        @Bindable var store = store
        ZStack(alignment: .bottom) {
            Color.paper.ignoresSafeArea()
            if !store.ready {
                ProgressView()
            } else if store.isSignedIn || store.guest {
                MainView()
            } else {
                WelcomeView()
            }
            if let t = store.toast {
                ToastView(text: t).padding(.bottom, 24).zIndex(10)
            }
        }
        .animation(.snappy, value: store.toast)
        .sheet(isPresented: $store.authSheet) { AuthView() }
        .task { await store.start() }
    }
}

enum Route: Hashable {
    case fellow(String)
}

struct MainView: View {
    @Environment(AppStore.self) private var store
    @State private var path = NavigationPath()
    @State private var menu = false

    var body: some View {
        NavigationStack(path: $path) {
            content
                .safeAreaInset(edge: .top, spacing: 0) { header }
                .toolbar(.hidden, for: .navigationBar)
                .navigationDestination(for: Route.self) { route in
                    switch route {
                    case .fellow(let id): FellowProfileView(id: id)
                    }
                }
        }
        .sheet(isPresented: $menu) {
            MenuSheet { section in
                menu = false
                path = NavigationPath()
                store.section = section
            }
            .presentationDetents([.medium])
            .presentationDragIndicator(.visible)
        }
    }

    @ViewBuilder private var content: some View {
        switch store.section {
        case .fellows: FellowsView()
        case .bookmarks: BookmarksView()
        case .settings: SettingsView()
        case .messages:
            ComingSoonView(title: "Messages", symbol: "bubble.left", text: "Chat with your Fellows arrives in the next app update. Use fellowsheap.vercel.app meanwhile.")
        case .bookings:
            ComingSoonView(title: "Bookings", symbol: "calendar", text: "Booking from the app arrives in the next update. Use fellowsheap.vercel.app meanwhile.")
        }
    }

    private var header: some View {
        HStack(spacing: 0) {
            Button { store.section = .fellows; path = NavigationPath() } label: {
                Text("Fellowsheap").font(.body).foregroundStyle(Color.ink)
            }
            .buttonStyle(.plain)
            .accessibilityLabel("Fellowsheap home")
            Spacer()
            headerButton("person", label: "My profile") {
                if let mine = store.myListing { path.append(Route.fellow(mine.id)) }
                else if store.isSignedIn { store.section = .settings }
                else { store.authSheet = true }
            }
            headerButton("bell", label: "Notifications") { store.section = .settings }
            headerButton("line.3.horizontal", label: "Menu") { menu = true }
        }
        .padding(.leading, Metric.gutter)
        .padding(.trailing, 5)
        .padding(.vertical, 4)
        .background(Color.paper)
    }

    private func headerButton(_ symbol: String, label: String, action: @escaping () -> Void) -> some View {
        Button(action: action) {
            Icon(symbol).foregroundStyle(Color.ink).frame(width: Metric.control, height: Metric.control).contentShape(Rectangle())
        }
        .buttonStyle(.plain)
        .accessibilityLabel(label)
    }
}

struct MenuSheet: View {
    @Environment(AppStore.self) private var store
    @Environment(\.dismiss) private var dismiss
    let go: (AppSection) -> Void

    var body: some View {
        VStack(alignment: .leading, spacing: 0) {
            SheetHeader { dismiss() }
            ForEach(AppSection.allCases) { s in
                Button { go(s) } label: {
                    HStack(spacing: 12) {
                        Icon(s.symbol)
                        Text(s.label).font(.body)
                        Spacer()
                    }
                    .foregroundStyle(store.section == s ? Color.ink : Color.muted)
                    .padding(.horizontal, Metric.gutter)
                    .frame(minHeight: Metric.control)
                    .contentShape(Rectangle())
                }
                .buttonStyle(.plain)
                .accessibilityAddTraits(store.section == s ? .isSelected : [])
                if s == .fellows || s == .bookmarks {
                    Divider().overlay(Color.line).padding(.horizontal, Metric.gutter).padding(.vertical, 4)
                }
            }
            if store.isSignedIn {
                Button {
                    dismiss()
                    Task { await store.signOut() }
                } label: {
                    HStack(spacing: 12) {
                        Icon("rectangle.portrait.and.arrow.right")
                        Text("Sign out").font(.body)
                        Spacer()
                    }
                    .foregroundStyle(Color.danger)
                    .padding(.horizontal, Metric.gutter)
                    .frame(minHeight: Metric.control)
                    .contentShape(Rectangle())
                }
                .buttonStyle(.plain)
            }
            Spacer(minLength: 0)
        }
        .padding(.horizontal, 4)
        .background(Color.paper)
    }
}

struct ComingSoonView: View {
    let title: String
    let symbol: String
    let text: String
    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 0) {
                Text(title).font(.largeTitle.bold()).padding(.horizontal, Metric.gutter)
                EmptyState(symbol: symbol, title: "Coming soon", text: text)
            }
        }
    }
}
