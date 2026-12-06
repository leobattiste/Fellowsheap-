import SwiftUI

/// Photo, or a monotone placeholder with initials (same tones as the website).
struct Portrait: View {
    let fellow: Fellow
    var initialsSize: CGFloat = 44

    private static let tones: [(UInt32, UInt32, UInt32)] = [
        (0x161616, 0x4A4A4A, 0xFFFFFF), (0x6B6B6B, 0xA8A8A8, 0xFFFFFF),
        (0xBDBDBD, 0xE4E4E4, 0x161616), (0x2B2B2B, 0x5E5E5E, 0xE4E4E4),
        (0xD4D4D4, 0xEFEFEF, 0x161616), (0x3A3A3A, 0x8A8A8A, 0xFFFFFF),
        (0x555555, 0x9A9A9A, 0xFFFFFF), (0xA8A8A8, 0xD9D9D9, 0x161616),
    ]

    var body: some View {
        GeometryReader { geo in
            ZStack {
                placeholder(geo.size)
                if let url = fellow.photoURL {
                    AsyncImage(url: url) { phase in
                        if let image = phase.image {
                            image.resizable().scaledToFill()
                        }
                    }
                }
            }
            .frame(width: geo.size.width, height: geo.size.height)
            .clipped()
        }
        .accessibilityLabel(fellow.displayName)
    }

    private func placeholder(_ size: CGSize) -> some View {
        let t = Self.tones[fellow.tone % Self.tones.count]
        let ink = Color(hex: t.2)
        return ZStack {
            RadialGradient(colors: [Color(hex: t.1), Color(hex: t.0)],
                           center: UnitPoint(x: 0.2, y: 0.1), startRadius: 0, endRadius: max(size.width, size.height) * 1.1)
            Circle().fill(ink.opacity(0.18))
                .frame(width: size.width * 0.68, height: size.width * 0.68)
                .position(x: size.width * 0.78, y: size.height * 0.22)
            Circle().fill(ink.opacity(0.18))
                .frame(width: size.width * 0.8, height: size.width * 0.8)
                .position(x: size.width * 0.08, y: size.height * 0.96)
            Text(fellow.initials)
                .font(.system(size: initialsSize, weight: .semibold))
                .foregroundStyle(ink)
        }
    }
}

struct Avatar: View {
    let fellow: Fellow
    var size: CGFloat = 44
    var body: some View {
        Portrait(fellow: fellow, initialsSize: size * 0.36)
            .frame(width: size, height: size)
            .clipShape(RoundedRectangle(cornerRadius: size * 0.22, style: .continuous))
    }
}

struct BookmarkButton: View {
    @Environment(AppStore.self) private var store
    let id: String
    var body: some View {
        let on = store.isSaved(id)
        Button { Task { await store.toggleSave(id) } } label: {
            Image(systemName: on ? "bookmark.fill" : "bookmark")
                .font(.system(size: 18, weight: .light))
                .foregroundStyle(.white)
                .frame(width: Metric.control, height: Metric.control)
                .background(Circle().fill(Color.black.opacity(0.55)))
        }
        .buttonStyle(.plain)
        .accessibilityLabel(on ? "Remove bookmark" : "Bookmark")
        .accessibilityAddTraits(on ? .isSelected : [])
    }
}

struct RatingLabel: View {
    let rating: Double
    var body: some View {
        HStack(spacing: 3) {
            Image(systemName: "star.fill").font(.system(size: 12))
            Text(rating > 0 ? String(format: "%.1f", rating) : "New").font(.subheadline.bold())
        }
    }
}

/// Grid tile: square photo, then name, place, rate and rating under it.
struct FellowTile: View {
    let fellow: Fellow
    var body: some View {
        VStack(alignment: .leading, spacing: 8) {
            Color.clear
                .aspectRatio(1, contentMode: .fit)
                .overlay(Portrait(fellow: fellow))
                .clipShape(RoundedRectangle(cornerRadius: Metric.card, style: .continuous))
                .overlay(alignment: .topTrailing) { BookmarkButton(id: fellow.id).padding(8) }
            VStack(alignment: .leading, spacing: 2) {
                HStack(spacing: 4) {
                    Text(fellow.displayName).font(.headline).lineLimit(1)
                    if fellow.verified { Verified() }
                }
                Text(fellow.place).font(.subheadline).foregroundStyle(Color.muted).lineLimit(1)
                HStack {
                    Text("$\(Int(fellow.lowestRate))").font(.subheadline.bold()) + Text("/hr").font(.subheadline).foregroundColor(.muted)
                    Spacer()
                    RatingLabel(rating: fellow.rating)
                }
                .padding(.top, 2)
            }
        }
        .foregroundStyle(Color.ink)
    }
}

/// Large photo card for the "Near me" row.
struct FellowFeature: View {
    let fellow: Fellow
    var body: some View {
        Portrait(fellow: fellow, initialsSize: 96)
            .frame(width: 250, height: 250)
            .overlay(LinearGradient(colors: [.clear, .black.opacity(0.65)], startPoint: .center, endPoint: .bottom))
            .overlay(alignment: .bottomLeading) {
                VStack(alignment: .leading, spacing: 2) {
                    HStack(spacing: 4) {
                        Text(fellow.displayName).font(.title3.bold()).lineLimit(1)
                        if fellow.verified { Verified(onPhoto: true) }
                    }
                    Text(fellow.activities.prefix(2).map(Activity.name).joined(separator: " and "))
                        .font(.footnote).opacity(0.85).lineLimit(1)
                    HStack {
                        Text("From $\(Int(fellow.lowestRate))/hr").font(.subheadline.bold())
                        Spacer()
                        RatingLabel(rating: fellow.rating)
                    }
                    .padding(.top, 6)
                }
                .foregroundStyle(.white)
                .padding(Metric.pad)
            }
            .overlay(alignment: .topTrailing) { BookmarkButton(id: fellow.id).padding(12) }
            .clipShape(RoundedRectangle(cornerRadius: Metric.card, style: .continuous))
    }
}
