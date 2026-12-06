import SwiftUI

// Monotone palette, matching the website.
extension Color {
    init(hex: UInt32, opacity: Double = 1) {
        self.init(.sRGB,
                  red: Double((hex >> 16) & 0xFF) / 255,
                  green: Double((hex >> 8) & 0xFF) / 255,
                  blue: Double(hex & 0xFF) / 255,
                  opacity: opacity)
    }
    static let ink = Color(hex: 0x161616)
    static let paper = Color.white
    static let line = Color(hex: 0xDCDCDC)
    static let muted = Color(hex: 0x1A1A1A, opacity: 0.6)
    static let faint = Color(hex: 0xF1F1F1)
    static let danger = Color(hex: 0xD92D20)
}

enum Metric {
    static let control: CGFloat = 46
    static let card: CGFloat = 20
    static let row: CGFloat = 28
    static let pad: CGFloat = 16
    static let gutter: CGFloat = 16
}

// MARK: Icons

/// SF Symbols at 24pt, light weight to echo the thin web icon set.
struct Icon: View {
    let name: String
    var size: CGFloat = 22
    init(_ name: String, size: CGFloat = 22) { self.name = name; self.size = size }
    var body: some View {
        Image(systemName: name)
            .font(.system(size: size, weight: .light))
            .frame(width: 24, height: 24)
    }
}

// MARK: Buttons

struct PillButtonStyle: ButtonStyle {
    enum Kind { case primary, secondary, plain, danger }
    var kind: Kind = .primary
    var fullWidth = true

    func makeBody(configuration: Configuration) -> some View {
        configuration.label
            .font(.body)
            .lineLimit(1)
            .padding(.horizontal, 20)
            .frame(maxWidth: fullWidth ? .infinity : nil, minHeight: Metric.control)
            .foregroundStyle(fg)
            .background(Capsule().fill(bg))
            .overlay(Capsule().strokeBorder(border, lineWidth: 1))
            .opacity(configuration.isPressed ? 0.7 : 1)
            .contentShape(Capsule())
    }
    private var fg: Color {
        switch kind { case .primary: return .white; case .danger: return .danger; default: return .ink }
    }
    private var bg: Color { kind == .primary ? .ink : .clear }
    private var border: Color {
        switch kind { case .primary: return .ink; case .secondary: return .line; default: return .clear }
    }
}

extension ButtonStyle where Self == PillButtonStyle {
    static var primary: PillButtonStyle { .init(kind: .primary) }
    static var secondary: PillButtonStyle { .init(kind: .secondary) }
    static func pill(_ kind: PillButtonStyle.Kind, fullWidth: Bool = true) -> PillButtonStyle { .init(kind: kind, fullWidth: fullWidth) }
}

/// Round 46pt bordered icon button (filter, close, bookmark).
struct CircleIconButton: View {
    let symbol: String
    var label: String
    var bordered = true
    var filled = false
    let action: () -> Void
    var body: some View {
        Button(action: action) {
            Icon(symbol)
                .frame(width: Metric.control, height: Metric.control)
                .foregroundStyle(filled ? Color.white : Color.ink)
                .background(Circle().fill(filled ? Color.ink : Color.clear))
                .overlay(Circle().strokeBorder(bordered && !filled ? Color.line : .clear, lineWidth: 1))
                .contentShape(Circle())
        }
        .buttonStyle(.plain)
        .accessibilityLabel(label)
    }
}

// MARK: Chips

struct Chip: View {
    let text: String
    var symbol: String? = nil
    var active: Bool
    let action: () -> Void
    var body: some View {
        Button(action: action) {
            HStack(spacing: 6) {
                if let symbol { Image(systemName: symbol).font(.system(size: 16, weight: .light)) }
                Text(text).font(.body)
            }
            .padding(.horizontal, 16)
            .frame(height: Metric.control)
            .foregroundStyle(active ? Color.white : Color.ink)
            .background(Capsule().fill(active ? Color.ink : .clear))
            .overlay(Capsule().strokeBorder(active ? Color.ink : Color.line, lineWidth: 1))
            .contentShape(Capsule())
        }
        .buttonStyle(.plain)
        .accessibilityAddTraits(active ? .isSelected : [])
    }
}

/// Wrapping row of views (chips).
struct FlowLayout: Layout {
    var spacing: CGFloat = 8

    func sizeThatFits(proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) -> CGSize {
        let width = proposal.width ?? .infinity
        var x: CGFloat = 0, y: CGFloat = 0, rowH: CGFloat = 0, maxX: CGFloat = 0
        for v in subviews {
            let s = v.sizeThatFits(.unspecified)
            if x > 0 && x + s.width > width { x = 0; y += rowH + spacing; rowH = 0 }
            x += s.width + spacing
            rowH = max(rowH, s.height)
            maxX = max(maxX, x - spacing)
        }
        return CGSize(width: proposal.width ?? maxX, height: y + rowH)
    }

    func placeSubviews(in bounds: CGRect, proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) {
        var x = bounds.minX, y = bounds.minY, rowH: CGFloat = 0
        for v in subviews {
            let s = v.sizeThatFits(.unspecified)
            if x > bounds.minX && x + s.width > bounds.maxX { x = bounds.minX; y += rowH + spacing; rowH = 0 }
            v.place(at: CGPoint(x: x, y: y), proposal: ProposedViewSize(s))
            x += s.width + spacing
            rowH = max(rowH, s.height)
        }
    }
}

// MARK: Cards and rows

struct CardModifier: ViewModifier {
    var radius: CGFloat = Metric.card
    func body(content: Content) -> some View {
        content
            .padding(Metric.pad)
            .frame(maxWidth: .infinity, alignment: .leading)
            .overlay(RoundedRectangle(cornerRadius: radius, style: .continuous).strokeBorder(Color.line, lineWidth: 1))
    }
}

extension View {
    func card(radius: CGFloat = Metric.card) -> some View { modifier(CardModifier(radius: radius)) }
}

/// A settings-style row: its own bordered card.
struct RowCard<Trailing: View>: View {
    var symbol: String?
    let label: String
    var sub: String? = nil
    var tint: Color = .ink
    var chevron = true
    @ViewBuilder var trailing: () -> Trailing

    var body: some View {
        HStack(spacing: 12) {
            if let symbol { Icon(symbol).foregroundStyle(tint) }
            VStack(alignment: .leading, spacing: 2) {
                Text(label).font(.body).foregroundStyle(tint)
                if let sub { Text(sub).font(.footnote).foregroundStyle(Color.muted) }
            }
            Spacer(minLength: 8)
            trailing()
            if chevron { Image(systemName: "chevron.right").font(.system(size: 14, weight: .medium)).foregroundStyle(Color.muted) }
        }
        .padding(Metric.pad)
        .frame(minHeight: Metric.control)
        .overlay(RoundedRectangle(cornerRadius: Metric.row, style: .continuous).strokeBorder(Color.line, lineWidth: 1))
        .contentShape(RoundedRectangle(cornerRadius: Metric.row, style: .continuous))
    }
}

extension RowCard where Trailing == EmptyView {
    init(symbol: String? = nil, label: String, sub: String? = nil, tint: Color = .ink, chevron: Bool = true) {
        self.init(symbol: symbol, label: label, sub: sub, tint: tint, chevron: chevron) { EmptyView() }
    }
}

struct SectionTitle: View {
    let text: String
    var trailing: String? = nil
    var body: some View {
        HStack(alignment: .firstTextBaseline) {
            Text(text).font(.title3.bold())
            Spacer()
            if let trailing { Text(trailing).font(.subheadline).foregroundStyle(Color.muted) }
        }
    }
}

struct Verified: View {
    var onPhoto = false
    var body: some View {
        Image(systemName: "checkmark.seal")
            .font(.system(size: 17, weight: .regular))
            .foregroundStyle(onPhoto ? Color.white : Color.ink)
            .accessibilityLabel("Verified")
    }
}

struct EmptyState: View {
    let symbol: String
    let title: String
    let text: String
    var actionTitle: String? = nil
    var action: (() -> Void)? = nil
    var body: some View {
        VStack(spacing: 12) {
            Icon(symbol)
                .frame(width: 64, height: 64)
                .overlay(Circle().strokeBorder(Color.line, lineWidth: 1))
            Text(title).font(.headline)
            Text(text).font(.subheadline).foregroundStyle(Color.muted).multilineTextAlignment(.center)
            if let actionTitle, let action {
                Button(actionTitle, action: action).buttonStyle(.pill(.secondary, fullWidth: false)).padding(.top, 4)
            }
        }
        .frame(maxWidth: .infinity)
        .padding(.horizontal, 32)
        .padding(.vertical, 48)
    }
}

/// Title + X close for sheets.
struct SheetHeader: View {
    var title: String? = nil
    let close: () -> Void
    var body: some View {
        ZStack {
            if let title { Text(title).font(.headline) }
            HStack {
                Spacer()
                Button(action: close) { Icon("xmark").frame(width: Metric.control, height: Metric.control) }
                    .buttonStyle(.plain)
                    .accessibilityLabel("Close")
            }
        }
        .padding(.horizontal, 6)
        .padding(.top, 8)
    }
}

struct ToastView: View {
    let text: String
    var body: some View {
        Text(text)
            .font(.subheadline)
            .foregroundStyle(.white)
            .padding(.horizontal, 18)
            .frame(minHeight: 44)
            .background(Capsule().fill(Color.ink))
            .transition(.move(edge: .bottom).combined(with: .opacity))
    }
}
