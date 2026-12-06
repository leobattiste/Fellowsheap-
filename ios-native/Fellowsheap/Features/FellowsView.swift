import SwiftUI

enum SortOption: String, CaseIterable, Identifiable {
    case recommended, nearest, recent, low, high, top
    var id: String { rawValue }
    var label: String {
        switch self {
        case .recommended: return "Recommended"
        case .nearest: return "Nearest"
        case .recent: return "Recently joined"
        case .low: return "Lowest rate"
        case .high: return "Highest rate"
        case .top: return "Top rated"
        }
    }
}

enum ModeFilter: String, CaseIterable, Identifiable {
    case all, inPerson, online
    var id: String { rawValue }
    var label: String {
        switch self { case .all: return "All"; case .inPerson: return "In person"; case .online: return "Online" }
    }
}

enum WhenFilter: String, CaseIterable, Identifiable {
    case any, today, tomorrow
    var id: String { rawValue }
    var label: String {
        switch self { case .any: return "Any time"; case .today: return "Today"; case .tomorrow: return "Tomorrow" }
    }
}

struct Filters: Equatable {
    var sort: SortOption = .recommended
    var mode: ModeFilter = .all
    var activity: String? = nil
    var distance: Int? = nil
    var when: WhenFilter = .any
    var maxRate: Double = 60
    var ageMin: Double = 18
    var ageMax: Double = 80
    var languages: Set<String> = []
    var verifiedOnly = false
    var minRating: Double? = nil

    var activeCount: Int {
        var n = 0
        if sort != .recommended { n += 1 }
        if mode != .all { n += 1 }
        if activity != nil { n += 1 }
        if distance != nil { n += 1 }
        if when != .any { n += 1 }
        if maxRate < 60 { n += 1 }
        if ageMin > 18 || ageMax < 80 { n += 1 }
        n += languages.count
        if verifiedOnly { n += 1 }
        if minRating != nil { n += 1 }
        return n
    }

    func apply(_ fellows: [Fellow], query: String) -> [Fellow] {
        let today = Calendar.current.component(.weekday, from: .now) - 1 // 0 = Sunday, like JS
        let needle = query.trimmingCharacters(in: .whitespaces).lowercased()
        let r = fellows.filter { f in
            if mode == .inPerson && !f.meeting.contains(.inPerson) { return false }
            if mode == .online && !f.isOnline { return false }
            if let activity, !f.activities.contains(activity) { return false }
            if !needle.isEmpty {
                let hay = ([f.displayName, f.city, f.about] + f.interests + f.languages).joined(separator: " ").lowercased()
                if !hay.contains(needle) { return false }
            }
            if let distance, (f.distanceMi ?? .infinity) > Double(distance) { return false }
            if f.lowestRate > maxRate { return false }
            if when == .today && !f.availability.contains(today) { return false }
            if when == .tomorrow && !f.availability.contains((today + 1) % 7) { return false }
            if !languages.isEmpty && languages.isDisjoint(with: f.languages) { return false }
            if verifiedOnly && !f.verified { return false }
            if let minRating, f.rating < minRating { return false }
            if f.age > 0 && (Double(f.age) < ageMin || Double(f.age) > ageMax) { return false }
            return true
        }
        switch sort {
        case .recommended:
            return r.sorted { $0.rating * log(Double($0.reviewCount + 2)) > $1.rating * log(Double($1.reviewCount + 2)) }
        case .nearest: return r.sorted { ($0.distanceMi ?? 999) < ($1.distanceMi ?? 999) }
        case .recent: return r.sorted { $0.joined > $1.joined }
        case .low: return r.sorted { $0.lowestRate < $1.lowestRate }
        case .high: return r.sorted { $0.lowestRate > $1.lowestRate }
        case .top: return r.sorted { $0.rating != $1.rating ? $0.rating > $1.rating : $0.reviewCount > $1.reviewCount }
        }
    }
}

struct FellowsView: View {
    @Environment(AppStore.self) private var store
    @State private var query = ""
    @State private var filters = Filters()
    @State private var showFilters = false

    private var list: [Fellow] { filters.apply(store.fellows, query: query) }

    /// Closest first: real distance when known, same city next, then rating.
    private var nearMe: [Fellow] {
        let myCity = store.myCity.split(separator: ",").first.map(String.init) ?? ""
        func rank(_ f: Fellow) -> Double { f.distanceMi ?? (f.city == myCity ? 500 : 1000) }
        return Array(store.fellows.sorted { rank($0) != rank($1) ? rank($0) < rank($1) : $0.rating > $1.rating }.prefix(6))
    }

    private let columns = [GridItem(.flexible(), spacing: 12), GridItem(.flexible(), spacing: 12)]

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 24) {
                VStack(alignment: .leading, spacing: 12) {
                    Text("Fellows").font(.largeTitle.bold())
                    searchRow
                }
                .padding(.horizontal, Metric.gutter)

                if store.loadingFellows {
                    ProgressView().frame(maxWidth: .infinity).padding(.vertical, 60)
                } else {
                    if query.isEmpty && filters.activeCount == 0 && !nearMe.isEmpty {
                        VStack(alignment: .leading, spacing: 12) {
                            SectionTitle(text: "Near me", trailing: store.myCity).padding(.horizontal, Metric.gutter)
                            ScrollView(.horizontal, showsIndicators: false) {
                                HStack(spacing: 12) {
                                    ForEach(nearMe) { f in
                                        NavigationLink(value: Route.fellow(f.id)) { FellowFeature(fellow: f) }.buttonStyle(.plain)
                                    }
                                }
                                .padding(.horizontal, Metric.gutter)
                            }
                        }
                    }

                    VStack(alignment: .leading, spacing: 12) {
                        SectionTitle(text: filters.activeCount > 0 || !query.isEmpty ? "\(list.count) Fellows" : "All Fellows")
                        if list.isEmpty {
                            EmptyState(symbol: "person.2", title: "No Fellows match",
                                       text: "Try fewer filters or a different search.",
                                       actionTitle: "Reset filters") { filters = Filters(); query = "" }
                        } else {
                            LazyVGrid(columns: columns, spacing: 20) {
                                ForEach(list) { f in
                                    NavigationLink(value: Route.fellow(f.id)) { FellowTile(fellow: f) }.buttonStyle(.plain)
                                }
                            }
                        }
                    }
                    .padding(.horizontal, Metric.gutter)
                }
            }
            .padding(.top, 4)
            .padding(.bottom, 32)
        }
        .refreshable { await store.refresh() }
        .sheet(isPresented: $showFilters) {
            FilterSheet(filters: $filters, fellows: store.fellows, query: query)
                .presentationDragIndicator(.visible)
        }
    }

    private var searchRow: some View {
        HStack(spacing: 8) {
            HStack(spacing: 10) {
                Image(systemName: "magnifyingglass").font(.system(size: 18, weight: .light)).foregroundStyle(Color.muted)
                TextField("Interests, places, languages", text: $query)
                    .textInputAutocapitalization(.never)
                    .autocorrectionDisabled()
                    .submitLabel(.search)
                if !query.isEmpty {
                    Button { query = "" } label: { Image(systemName: "xmark.circle.fill").foregroundStyle(Color.muted) }
                        .buttonStyle(.plain)
                        .accessibilityLabel("Clear search")
                }
            }
            .padding(.horizontal, 16)
            .frame(height: Metric.control)
            .overlay(Capsule().strokeBorder(Color.line, lineWidth: 1))

            CircleIconButton(symbol: "slider.horizontal.3", label: "Filters", filled: filters.activeCount > 0) { showFilters = true }
                .overlay(alignment: .topTrailing) {
                    if filters.activeCount > 0 {
                        Text("\(filters.activeCount)")
                            .font(.caption2.bold())
                            .foregroundStyle(Color.ink)
                            .frame(minWidth: 18, minHeight: 18)
                            .background(Circle().fill(Color.white))
                            .overlay(Circle().strokeBorder(Color.ink, lineWidth: 1))
                            .offset(x: 4, y: -4)
                    }
                }
        }
    }
}

struct FilterSheet: View {
    @Binding var filters: Filters
    let fellows: [Fellow]
    let query: String
    @Environment(\.dismiss) private var dismiss
    @State private var draft = Filters()

    private var languages: [String] { Array(Set(fellows.flatMap(\.languages))).sorted() }

    var body: some View {
        VStack(spacing: 0) {
            SheetHeader(title: "Filters") { dismiss() }
            ScrollView {
                VStack(alignment: .leading, spacing: 28) {
                    group("Sort by") {
                        FlowLayout {
                            ForEach(SortOption.allCases) { o in Chip(text: o.label, active: draft.sort == o) { draft.sort = o } }
                        }
                    }
                    group("Meeting type") {
                        HStack(spacing: 8) {
                            ForEach(ModeFilter.allCases) { m in
                                Button(m.label) { draft.mode = m }
                                    .buttonStyle(.pill(draft.mode == m ? .primary : .secondary))
                            }
                        }
                    }
                    group("Activity") {
                        FlowLayout {
                            ForEach(Activity.all) { a in
                                Chip(text: a.name, symbol: a.symbol, active: draft.activity == a.id) {
                                    draft.activity = draft.activity == a.id ? nil : a.id
                                }
                            }
                        }
                    }
                    group("Distance") {
                        FlowLayout {
                            Chip(text: "Any", active: draft.distance == nil) { draft.distance = nil }
                            ForEach([5, 10, 25, 50], id: \.self) { d in
                                Chip(text: "\(d) mi", active: draft.distance == d) { draft.distance = d }
                            }
                        }
                    }
                    group("Availability") {
                        HStack(spacing: 8) {
                            ForEach(WhenFilter.allCases) { w in
                                Button(w.label) { draft.when = w }.buttonStyle(.pill(draft.when == w ? .primary : .secondary))
                            }
                        }
                    }
                    group("Rate", trailing: draft.maxRate >= 60 ? "Any" : "Up to $\(Int(draft.maxRate))/hr") {
                        Slider(value: $draft.maxRate, in: 10...60, step: 5)
                    }
                    group("Age", trailing: "\(Int(draft.ageMin)) to \(Int(draft.ageMax))\(draft.ageMax >= 80 ? "+" : "")") {
                        VStack(spacing: 4) {
                            Slider(value: $draft.ageMin, in: 18...80, step: 1)
                                .onChange(of: draft.ageMin) { _, v in if v > draft.ageMax { draft.ageMax = v } }
                            Slider(value: $draft.ageMax, in: 18...80, step: 1)
                                .onChange(of: draft.ageMax) { _, v in if v < draft.ageMin { draft.ageMin = v } }
                        }
                    }
                    if !languages.isEmpty {
                        group("Languages") {
                            FlowLayout {
                                ForEach(languages, id: \.self) { l in
                                    Chip(text: l, active: draft.languages.contains(l)) {
                                        if draft.languages.contains(l) { draft.languages.remove(l) } else { draft.languages.insert(l) }
                                    }
                                }
                            }
                        }
                    }
                    group("Trust") {
                        VStack(spacing: 10) {
                            RowCard(symbol: "checkmark.seal", label: "Verified only", chevron: false) {
                                Toggle("", isOn: $draft.verifiedOnly).labelsHidden().tint(.ink)
                            }
                            FlowLayout {
                                Chip(text: "Any rating", active: draft.minRating == nil) { draft.minRating = nil }
                                ForEach([4.0, 4.5, 4.8], id: \.self) { r in
                                    Chip(text: String(format: "%.1f+", r), symbol: "star", active: draft.minRating == r) { draft.minRating = r }
                                }
                            }
                        }
                    }
                }
                .padding(Metric.gutter)
            }
            HStack(spacing: 8) {
                Button("Reset") { draft = Filters() }.buttonStyle(.pill(.secondary))
                Button("Show \(draft.apply(fellows, query: query).count) Fellows") {
                    filters = draft
                    dismiss()
                }
                .buttonStyle(.primary)
            }
            .padding(Metric.gutter)
            .background(Color.paper)
            .overlay(alignment: .top) { Divider().overlay(Color.line) }
        }
        .background(Color.paper)
        .onAppear { draft = filters }
    }

    private func group<C: View>(_ title: String, trailing: String? = nil, @ViewBuilder content: () -> C) -> some View {
        VStack(alignment: .leading, spacing: 12) {
            SectionTitle(text: title, trailing: trailing)
            content()
        }
    }
}
