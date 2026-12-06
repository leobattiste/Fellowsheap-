import Foundation

enum MeetingType: String, Codable, CaseIterable, Identifiable, Hashable {
    case inPerson = "in_person"
    case video
    case voice

    var id: String { rawValue }
    var label: String {
        switch self {
        case .inPerson: return "In person"
        case .video: return "Video call"
        case .voice: return "Voice call"
        }
    }
    var symbol: String {
        switch self {
        case .inPerson: return "figure.walk"
        case .video: return "video"
        case .voice: return "phone"
        }
    }
}

struct Activity: Identifiable, Hashable {
    let id: String
    let name: String
    let symbol: String

    static let all: [Activity] = [
        .init(id: "conversation", name: "Conversation", symbol: "bubble.left.and.bubble.right"),
        .init(id: "food", name: "Food & Drinks", symbol: "cup.and.saucer"),
        .init(id: "exploration", name: "Local Exploration", symbol: "safari"),
        .init(id: "events", name: "Events", symbol: "ticket"),
        .init(id: "fitness", name: "Sports & Fitness", symbol: "dumbbell"),
        .init(id: "outdoors", name: "Outdoors", symbol: "tree"),
        .init(id: "arts", name: "Arts & Culture", symbol: "paintpalette"),
        .init(id: "gaming", name: "Gaming", symbol: "gamecontroller"),
        .init(id: "language", name: "Language & Culture", symbol: "character.bubble"),
        .init(id: "learning", name: "Learning", symbol: "book"),
        .init(id: "shopping", name: "Shopping", symbol: "bag"),
        .init(id: "everyday", name: "Everyday Companionship", symbol: "sun.max"),
    ]
    static func name(_ id: String) -> String { all.first { $0.id == id }?.name ?? id }
}

/// Postgres `numeric` can arrive as a JSON number or string.
struct FlexDouble: Decodable, Hashable {
    let value: Double
    init(from decoder: Decoder) throws {
        let c = try decoder.singleValueContainer()
        if let v = try? c.decode(Double.self) { value = v }
        else if let s = try? c.decode(String.self), let v = Double(s) { value = v }
        else { value = 0 }
    }
}

/// Row shape returned by `fellow_directory()` and the listing inside `my_account()`.
struct ListingRow: Decodable {
    let id: String
    let display_name: String?
    let age: Int?
    let city: String?
    let state: String?
    let photo_url: String?
    let gallery: [String]?
    let about: String?
    let languages: [String]?
    let interests: [String]?
    let activities: [String]?
    let meeting_types: [String]?
    let rate_in_person: FlexDouble?
    let rate_online: FlexDouble?
    let min_hours: Int?
    let notice_hours: Int?
    let travel_miles: Int?
    let boundaries: String?
    let verified: Bool?
    let rating: FlexDouble?
    let review_count: Int?
    let created_at: String?
    let available_days: [Int]?
    let start_hour: Int?
    let end_hour: Int?
    let approved: Bool?
    let hidden: Bool?
}

struct Fellow: Identifiable, Hashable {
    let id: String
    var displayName: String
    var age: Int
    var city: String
    var state: String
    var photoURL: URL?
    var tone: Int
    var about: String
    var languages: [String]
    var interests: [String]
    var activities: [String]
    var meeting: [MeetingType]
    var rateInPerson: Double
    var rateOnline: Double
    var minHours: Int
    var noticeHours: Int
    var travelMiles: Int
    var boundaries: String
    var verified: Bool
    var rating: Double
    var reviewCount: Int
    var joined: Date
    var distanceMi: Double?
    var availability: [Int]
    var startHour: Int
    var endHour: Int

    init(row r: ListingRow) {
        id = r.id
        displayName = r.display_name ?? ""
        age = r.age ?? 0
        city = r.city ?? "Online"
        state = r.state ?? ""
        photoURL = r.photo_url.flatMap(URL.init(string:))
        tone = Fellow.hashTone(r.id)
        about = r.about ?? ""
        languages = r.languages ?? []
        interests = r.interests ?? []
        activities = r.activities ?? []
        meeting = (r.meeting_types ?? []).compactMap(MeetingType.init(rawValue:))
        rateInPerson = r.rate_in_person?.value ?? 0
        rateOnline = r.rate_online?.value ?? 0
        minHours = r.min_hours ?? 1
        noticeHours = r.notice_hours ?? 12
        travelMiles = r.travel_miles ?? 10
        boundaries = r.boundaries ?? ""
        verified = r.verified ?? false
        rating = r.rating?.value ?? 0
        reviewCount = r.review_count ?? 0
        joined = r.created_at.flatMap(Fellow.parseDate) ?? .distantPast
        distanceMi = nil
        availability = r.available_days ?? []
        startHour = r.start_hour ?? 9
        endHour = r.end_hour ?? 21
    }

    var isOnline: Bool { meeting.contains { $0 != .inPerson } }
    var lowestRate: Double {
        var rates: [Double] = []
        if meeting.contains(.inPerson) { rates.append(rateInPerson) }
        if isOnline { rates.append(rateOnline) }
        return rates.filter { $0 > 0 }.min() ?? max(rateInPerson, rateOnline)
    }
    var place: String { city == "Online" ? "Online" : [city, state].filter { !$0.isEmpty }.joined(separator: ", ") }
    var initials: String {
        displayName.split(separator: " ").compactMap { $0.first }.map(String.init).joined().replacingOccurrences(of: ".", with: "")
    }
    var hoursLabel: String { "\(Fellow.hourText(startHour)) to \(Fellow.hourText(endHour))" }

    /// Same as the website's hashTone so placeholders match across platforms.
    static func hashTone(_ id: String) -> Int {
        var h: Int32 = 0
        for u in id.utf16 { h = h &* 31 &+ Int32(u) }
        return Int(Int64(h).magnitude % 8)
    }
    static func hourText(_ h: Int) -> String {
        let hr = h % 24
        let suffix = hr < 12 ? "am" : "pm"
        let twelve = hr % 12 == 0 ? 12 : hr % 12
        return "\(twelve)\(suffix)"
    }
    static func parseDate(_ s: String) -> Date? {
        let f = ISO8601DateFormatter()
        f.formatOptions = [.withInternetDateTime, .withFractionalSeconds]
        if let d = f.date(from: s) { return d }
        f.formatOptions = [.withInternetDateTime]
        return f.date(from: s)
    }
}

struct Review: Identifiable, Decodable, Hashable {
    let id: String
    let author: String
    let rating: Int
    let body: String
    let activity: String?
    let created_at: String

    var date: Date? { Fellow.parseDate(created_at) }
}

struct Membership: Decodable, Hashable {
    let plan: String
    let since: String?
    let renews: String?
}

struct Account: Decodable {
    let id: String
    let first_name: String?
    let last_initial: String?
    let city: String?
    let state: String?
    let verified: Bool?
    let is_admin: Bool?
    let membership: Membership?
    let listing: ListingRow?
    let saved: [String]?
    let blocked: [String]?

    var name: String { [first_name, last_initial].compactMap { $0 }.filter { !$0.isEmpty }.joined(separator: " ") }
    var place: String { [city, state].compactMap { $0 }.filter { !$0.isEmpty }.joined(separator: ", ") }
}
