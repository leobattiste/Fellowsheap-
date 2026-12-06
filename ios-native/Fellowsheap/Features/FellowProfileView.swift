import SwiftUI

struct FellowProfileView: View {
    @Environment(AppStore.self) private var store
    @Environment(\.dismiss) private var dismiss
    let id: String
    @State private var reviews: [Review] = []
    @State private var booking = false

    private var fellow: Fellow? { store.fellow(id) ?? (store.myListing?.id == id ? store.myListing : nil) }
    private var isMine: Bool { store.myListing?.id == id }

    var body: some View {
        Group {
            if let f = fellow { content(f) } else {
                EmptyState(symbol: "person.crop.circle.badge.questionmark", title: "Fellow not found",
                           text: "This listing may be hidden or no longer available.", actionTitle: "Back") { dismiss() }
            }
        }
        .navigationBarTitleDisplayMode(.inline)
        .toolbar(.visible, for: .navigationBar)
        .toolbar {
            ToolbarItem(placement: .topBarTrailing) {
                ShareLink(item: Config.webURL.appendingPathComponent("fellow/\(id)")) { Icon("square.and.arrow.up") }
            }
        }
        .task { reviews = await store.reviews(for: id) }
        .sheet(isPresented: $booking) {
            if let f = fellow { BookingSheet(fellow: f).presentationDragIndicator(.visible) }
        }
    }

    private func content(_ f: Fellow) -> some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 24) {
                Color.clear
                    .aspectRatio(1, contentMode: .fit)
                    .overlay(Portrait(fellow: f, initialsSize: 120))
                    .clipShape(RoundedRectangle(cornerRadius: Metric.card, style: .continuous))
                    .overlay(alignment: .topTrailing) { if !isMine { BookmarkButton(id: f.id).padding(12) } }

                VStack(alignment: .leading, spacing: 6) {
                    HStack(spacing: 6) {
                        Text(f.displayName).font(.title.bold())
                        if f.verified { Verified() }
                    }
                    Text([f.place, f.age > 0 ? "\(f.age)" : nil].compactMap { $0 }.joined(separator: ", "))
                        .font(.subheadline).foregroundStyle(Color.muted)
                    HStack(spacing: 6) {
                        RatingLabel(rating: f.rating)
                        Text(f.reviewCount == 1 ? "1 review" : "\(f.reviewCount) reviews").font(.subheadline).foregroundStyle(Color.muted)
                    }
                }

                ratesCard(f)

                if !f.about.isEmpty { block("About") { Text(f.about).font(.body) } }

                if !f.activities.isEmpty {
                    block("Activities") {
                        FlowLayout {
                            ForEach(f.activities, id: \.self) { a in
                                tag(Activity.name(a), symbol: Activity.all.first { $0.id == a }?.symbol)
                            }
                        }
                    }
                }

                block("Availability") {
                    VStack(alignment: .leading, spacing: 10) {
                        HStack(spacing: 6) {
                            ForEach(0..<7, id: \.self) { d in
                                let on = f.availability.contains(d)
                                Text(["S", "M", "T", "W", "T", "F", "S"][d])
                                    .font(.subheadline)
                                    .frame(maxWidth: .infinity, minHeight: Metric.control)
                                    .foregroundStyle(on ? Color.white : Color.muted)
                                    .background(Capsule().fill(on ? Color.ink : .clear))
                                    .overlay(Capsule().strokeBorder(on ? Color.ink : Color.line, lineWidth: 1))
                                    .accessibilityLabel(Calendar.current.weekdaySymbols[d] + (on ? ", available" : ", unavailable"))
                            }
                        }
                        Text(f.hoursLabel + ", at least \(f.noticeHours) hours notice").font(.subheadline).foregroundStyle(Color.muted)
                    }
                }

                if !f.languages.isEmpty {
                    block("Languages") { FlowLayout { ForEach(f.languages, id: \.self) { tag($0) } } }
                }
                if !f.interests.isEmpty {
                    block("Interests") { FlowLayout { ForEach(f.interests, id: \.self) { tag($0) } } }
                }
                if !f.boundaries.isEmpty {
                    block("Boundaries") { Text(f.boundaries).font(.body).card() }
                }

                block("Reviews") {
                    if !store.isSignedIn {
                        Text("Sign in to read reviews.").font(.subheadline).foregroundStyle(Color.muted)
                    } else if reviews.isEmpty {
                        Text("No reviews yet.").font(.subheadline).foregroundStyle(Color.muted)
                    } else {
                        VStack(spacing: 10) { ForEach(reviews) { reviewCard($0) } }
                    }
                }

                Text("Platonic companionship only. Meet in public places first.")
                    .font(.footnote).foregroundStyle(Color.muted)
            }
            .padding(Metric.gutter)
            .padding(.bottom, 90)
        }
        .safeAreaInset(edge: .bottom) { if !isMine { bookBar(f) } }
    }

    private func ratesCard(_ f: Fellow) -> some View {
        VStack(spacing: 0) {
            if f.meeting.contains(.inPerson) { rateRow("In person", f.rateInPerson, symbol: "figure.walk") }
            if f.meeting.contains(.inPerson) && f.isOnline { Divider().overlay(Color.line).padding(.vertical, 12) }
            if f.isOnline {
                rateRow(f.meeting.filter { $0 != .inPerson }.map(\.label).joined(separator: " or "), f.rateOnline, symbol: "video")
            }
            Text("Minimum \(f.minHours) hour\(f.minHours == 1 ? "" : "s")" + (f.meeting.contains(.inPerson) ? ", travels up to \(f.travelMiles) mi" : ""))
                .font(.footnote).foregroundStyle(Color.muted)
                .frame(maxWidth: .infinity, alignment: .leading)
                .padding(.top, 12)
        }
        .card()
    }

    private func rateRow(_ label: String, _ rate: Double, symbol: String) -> some View {
        HStack(spacing: 12) {
            Icon(symbol)
            Text(label).font(.body)
            Spacer()
            Text("$\(Int(rate))").font(.headline) + Text("/hr").font(.subheadline).foregroundColor(.muted)
        }
    }

    private func reviewCard(_ r: Review) -> some View {
        VStack(alignment: .leading, spacing: 8) {
            HStack {
                Text(r.author).font(.headline)
                Spacer()
                HStack(spacing: 2) {
                    ForEach(0..<5, id: \.self) { i in
                        Image(systemName: i < r.rating ? "star.fill" : "star").font(.system(size: 11))
                    }
                }
                .accessibilityLabel("\(r.rating) out of 5 stars")
            }
            Text(r.body).font(.body)
            if let d = r.date {
                Text([r.activity.map(Activity.name), d.formatted(.dateTime.month(.abbreviated).year())].compactMap { $0 }.joined(separator: ", "))
                    .font(.footnote).foregroundStyle(Color.muted)
            }
        }
        .card()
    }

    private func bookBar(_ f: Fellow) -> some View {
        HStack(spacing: 12) {
            VStack(alignment: .leading, spacing: 0) {
                Text("From $\(Int(f.lowestRate))/hr").font(.headline)
                Text("\(f.minHours) hr minimum").font(.footnote).foregroundStyle(Color.muted)
            }
            Spacer()
            Button("Book") {
                if store.isSignedIn { booking = true } else { store.authSheet = true }
            }
            .buttonStyle(.pill(.primary, fullWidth: false))
            .frame(width: 160)
        }
        .padding(.horizontal, Metric.gutter)
        .padding(.vertical, 10)
        .background(Color.paper)
        .overlay(alignment: .top) { Divider().overlay(Color.line) }
    }

    private func block<C: View>(_ title: String, @ViewBuilder content: () -> C) -> some View {
        VStack(alignment: .leading, spacing: 12) {
            SectionTitle(text: title)
            content()
        }
    }

    private func tag(_ text: String, symbol: String? = nil) -> some View {
        HStack(spacing: 6) {
            if let symbol { Image(systemName: symbol).font(.system(size: 15, weight: .light)) }
            Text(text).font(.body)
        }
        .padding(.horizontal, 16)
        .frame(height: Metric.control)
        .overlay(Capsule().strokeBorder(Color.line, lineWidth: 1))
    }
}

/// Booking request form. Sending is wired up in the next milestone.
struct BookingSheet: View {
    let fellow: Fellow
    @Environment(\.dismiss) private var dismiss
    @Environment(AppStore.self) private var store
    @State private var meeting: MeetingType = .inPerson
    @State private var date = Calendar.current.date(byAdding: .day, value: 1, to: .now) ?? .now
    @State private var hours = 1
    @State private var activity: String = ""
    @State private var note = ""

    private var rate: Double { meeting == .inPerson ? fellow.rateInPerson : fellow.rateOnline }

    var body: some View {
        VStack(spacing: 0) {
            SheetHeader(title: "Book \(fellow.displayName)") { dismiss() }
            ScrollView {
                VStack(alignment: .leading, spacing: 24) {
                    section("How") {
                        HStack(spacing: 8) {
                            ForEach(fellow.meeting) { m in
                                Button(m.label) { meeting = m }.buttonStyle(.pill(meeting == m ? .primary : .secondary))
                            }
                        }
                    }
                    section("When") {
                        DatePicker("Date and time", selection: $date,
                                   in: Date.now.addingTimeInterval(Double(fellow.noticeHours) * 3600)...,
                                   displayedComponents: [.date, .hourAndMinute])
                            .labelsHidden()
                            .frame(maxWidth: .infinity, alignment: .leading)
                    }
                    section("How long") {
                        HStack {
                            Text("\(hours) hour\(hours == 1 ? "" : "s")").font(.body)
                            Spacer()
                            Stepper("Hours", value: $hours, in: fellow.minHours...8).labelsHidden()
                        }
                        .card(radius: Metric.row)
                    }
                    section("Activity") {
                        FlowLayout {
                            ForEach(fellow.activities, id: \.self) { a in
                                Chip(text: Activity.name(a), active: activity == a) { activity = a }
                            }
                        }
                    }
                    section("Note") {
                        TextField("What would you like to do?", text: $note, axis: .vertical)
                            .lineLimit(3...6)
                            .card()
                    }
                    HStack {
                        Text("Total").font(.body)
                        Spacer()
                        Text("$\(Int(rate * Double(hours)))").font(.title3.bold())
                    }
                    .card()
                }
                .padding(Metric.gutter)
            }
            VStack(spacing: 8) {
                Button("Send request") {}.buttonStyle(.primary).disabled(true).opacity(0.4)
                Text("Booking from the app arrives in the next update. You can book on fellowsheap.vercel.app now.")
                    .font(.footnote).foregroundStyle(Color.muted).multilineTextAlignment(.center)
            }
            .padding(Metric.gutter)
        }
        .background(Color.paper)
        .onAppear {
            meeting = fellow.meeting.first ?? .inPerson
            hours = fellow.minHours
            activity = fellow.activities.first ?? ""
        }
    }

    private func section<C: View>(_ title: String, @ViewBuilder content: () -> C) -> some View {
        VStack(alignment: .leading, spacing: 12) {
            SectionTitle(text: title)
            content()
        }
    }
}
