import AppKit
import CoreGraphics
import Foundation

struct SplashSpec {
    let filename: String
    let width: Int
    let height: Int
    let dpr: Int
}

let specs: [SplashSpec] = [
    SplashSpec(filename: "apple-splash-1320x2868.png", width: 1320, height: 2868, dpr: 3),
    SplashSpec(filename: "apple-splash-1206x2622.png", width: 1206, height: 2622, dpr: 3),
    SplashSpec(filename: "apple-splash-1290x2796.png", width: 1290, height: 2796, dpr: 3),
    SplashSpec(filename: "apple-splash-1179x2556.png", width: 1179, height: 2556, dpr: 3),
    SplashSpec(filename: "apple-splash-1170x2532.png", width: 1170, height: 2532, dpr: 3),
    SplashSpec(filename: "apple-splash-1284x2778.png", width: 1284, height: 2778, dpr: 3),
    SplashSpec(filename: "apple-splash-1125x2436.png", width: 1125, height: 2436, dpr: 3),
    SplashSpec(filename: "apple-splash-1242x2688.png", width: 1242, height: 2688, dpr: 3),
    SplashSpec(filename: "apple-splash-828x1792.png", width: 828, height: 1792, dpr: 2),
    SplashSpec(filename: "apple-splash-750x1334.png", width: 750, height: 1334, dpr: 2),
    SplashSpec(filename: "apple-splash-1242x2208.png", width: 1242, height: 2208, dpr: 3),
    SplashSpec(filename: "apple-splash-640x1136.png", width: 640, height: 1136, dpr: 2),
    SplashSpec(filename: "apple-splash-1536x2048.png", width: 1536, height: 2048, dpr: 2),
    SplashSpec(filename: "apple-splash-1620x2160.png", width: 1620, height: 2160, dpr: 2),
    SplashSpec(filename: "apple-splash-1640x2360.png", width: 1640, height: 2360, dpr: 2),
    SplashSpec(filename: "apple-splash-1668x2388.png", width: 1668, height: 2388, dpr: 2),
    SplashSpec(filename: "apple-splash-2048x2732.png", width: 2048, height: 2732, dpr: 2),
]

let fm = FileManager.default
let cwd = fm.currentDirectoryPath
let logoPath = "\(cwd)/logo2.jpg"
let outDir = "\(cwd)/public/splash"

try fm.createDirectory(atPath: outDir, withIntermediateDirectories: true)

guard let logoImage = NSImage(contentsOfFile: logoPath),
      let logoCG = logoImage.cgImage(forProposedRect: nil, context: nil, hints: nil) else {
    fputs("Failed to load logo.jpg\n", stderr)
    exit(1)
}

// Match the exact sampled background color of logo2.jpg (#13342B)
let bgColor = NSColor(srgbRed: 19.0/255.0, green: 52.0/255.0, blue: 43.0/255.0, alpha: 1.0)
let goldColor = NSColor(srgbRed: 197.0/255.0, green: 166.0/255.0, blue: 106.0/255.0, alpha: 1.0)
let goldBorder = NSColor(srgbRed: 197.0/255.0, green: 166.0/255.0, blue: 106.0/255.0, alpha: 0.55)
let textColor = NSColor(srgbRed: 248.0/255.0, green: 246.0/255.0, blue: 239.0/255.0, alpha: 1.0)
let subTextColor = NSColor(srgbRed: 229.0/255.0, green: 207.0/255.0, blue: 160.0/255.0, alpha: 0.90)

func pickArabicFont(size: CGFloat, weight: NSFont.Weight) -> NSFont {
    if let f = NSFont(name: "GeezaPro-Bold", size: size), weight == .bold {
        return f
    }
    if let f = NSFont(name: "GeezaPro", size: size) {
        return f
    }
    return NSFont.systemFont(ofSize: size, weight: weight)
}

for spec in specs {
    let w = spec.width
    let h = spec.height
    let rep = NSBitmapImageRep(
        bitmapDataPlanes: nil,
        pixelsWide: w,
        pixelsHigh: h,
        bitsPerSample: 8,
        samplesPerPixel: 4,
        hasAlpha: true,
        isPlanar: false,
        colorSpaceName: .deviceRGB,
        bytesPerRow: 0,
        bitsPerPixel: 0
    )!
    rep.size = NSSize(width: w, height: h)

    NSGraphicsContext.saveGraphicsState()
    let ctx = NSGraphicsContext(bitmapImageRep: rep)!
    NSGraphicsContext.current = ctx
    let cg = ctx.cgContext

    // Solid forest green background matching logo edges seamlessly
    cg.setFillColor(bgColor.cgColor)
    cg.fill(CGRect(x: 0, y: 0, width: w, height: h))

    // Subtle radial spotlight centered behind the logo
    let colors = [
        NSColor(srgbRed: 39.0/255.0, green: 107.0/255.0, blue: 85.0/255.0, alpha: 0.28).cgColor,
        NSColor(srgbRed: 20.0/255.0, green: 53.0/255.0, blue: 44.0/255.0, alpha: 0.0).cgColor,
    ] as CFArray
    if let grad = CGGradient(colorsSpace: CGColorSpaceCreateDeviceRGB(), colors: colors, locations: [0, 1]) {
        let center = CGPoint(x: CGFloat(w) / 2.0, y: CGFloat(h) * 0.56)
        cg.drawRadialGradient(
            grad,
            startCenter: center,
            startRadius: 0,
            endCenter: center,
            endRadius: CGFloat(min(w, h)) * 0.58,
            options: []
        )
    }

    // Scale relative to CSS viewport width for identical proportions across devices
    let cssScale = CGFloat(spec.dpr)
    let logoSize = min(CGFloat(w) * 0.42, 168.0 * cssScale)
    let cornerRadius = logoSize * 0.16
    let centerX = CGFloat(w) / 2.0
    let logoCenterY = CGFloat(h) * 0.56
    let logoRect = CGRect(
        x: centerX - logoSize / 2.0,
        y: logoCenterY - logoSize / 2.0,
        width: logoSize,
        height: logoSize
    )

    // Draw rounded-square logo with crisp hairline gold frame
    cg.saveGState()
    let clipPath = CGPath(roundedRect: logoRect, cornerWidth: cornerRadius, cornerHeight: cornerRadius, transform: nil)
    cg.addPath(clipPath)
    cg.clip()
    cg.interpolationQuality = .high
    cg.draw(logoCG, in: logoRect)
    cg.restoreGState()

    cg.saveGState()
    cg.setStrokeColor(goldBorder.cgColor)
    cg.setLineWidth(1.5 * cssScale)
    cg.addPath(clipPath)
    cg.strokePath()
    cg.restoreGState()

    // Arabic dedication caption directly below the logo
    let paragraph = NSMutableParagraphStyle()
    paragraph.alignment = .center
    paragraph.baseWritingDirection = .rightToLeft

    let mainFontSize = min(CGFloat(w) * 0.056, 21.0 * cssScale)
    let mainAttrs: [NSAttributedString.Key: Any] = [
        .font: pickArabicFont(size: mainFontSize, weight: .bold),
        .foregroundColor: textColor,
        .paragraphStyle: paragraph,
    ]
    let mainText = NSAttributedString(string: "صدقة جارية على روح ماما حليمة", attributes: mainAttrs)
    let mainBox = mainText.boundingRect(with: NSSize(width: CGFloat(w) - 48.0 * cssScale, height: 120 * cssScale), options: [.usesLineFragmentOrigin, .usesFontLeading])
    let textTopY = logoRect.minY - (26.0 * cssScale)
    let mainRect = NSRect(
        x: 24.0 * cssScale,
        y: textTopY - ceil(mainBox.height),
        width: CGFloat(w) - 48.0 * cssScale,
        height: ceil(mainBox.height) + 8.0 * cssScale
    )
    mainText.draw(in: mainRect)

    // Subtle secondary line
    let subFontSize = min(CGFloat(w) * 0.036, 13.0 * cssScale)
    let subAttrs: [NSAttributedString.Key: Any] = [
        .font: pickArabicFont(size: subFontSize, weight: .regular),
        .foregroundColor: subTextColor,
        .paragraphStyle: paragraph,
    ]
    let subText = NSAttributedString(string: "جاري التحميل...", attributes: subAttrs)
    let subBox = subText.boundingRect(with: NSSize(width: CGFloat(w) - 48.0 * cssScale, height: 80 * cssScale), options: [.usesLineFragmentOrigin, .usesFontLeading])
    let subRect = NSRect(
        x: 24.0 * cssScale,
        y: mainRect.minY - (6.0 * cssScale) - ceil(subBox.height),
        width: CGFloat(w) - 48.0 * cssScale,
        height: ceil(subBox.height) + 4.0 * cssScale
    )
    subText.draw(in: subRect)

    // Subtle matching circular loading arc indicator (seamlessly continues into CSS spinner)
    let spinnerRadius = 12.0 * cssScale
    let spinnerCenter = CGPoint(x: centerX, y: subRect.minY - (28.0 * cssScale))
    cg.saveGState()
    cg.setLineWidth(2.4 * cssScale)
    cg.setLineCap(.round)
    cg.setStrokeColor(goldColor.withAlphaComponent(0.22).cgColor)
    cg.addArc(center: spinnerCenter, radius: spinnerRadius, startAngle: 0, endAngle: CGFloat.pi * 2.0, clockwise: false)
    cg.strokePath()
    cg.setStrokeColor(goldColor.cgColor)
    cg.addArc(center: spinnerCenter, radius: spinnerRadius, startAngle: CGFloat.pi * 0.25, endAngle: CGFloat.pi * 0.9, clockwise: false)
    cg.strokePath()
    cg.restoreGState()

    NSGraphicsContext.restoreGraphicsState()

    let outPath = "\(outDir)/\(spec.filename)"
    guard let pngData = rep.representation(using: .png, properties: [:]) else {
        fputs("Failed to encode \(spec.filename)\n", stderr)
        exit(1)
    }
    try pngData.write(to: URL(fileURLWithPath: outPath))
}

print("Generated \(specs.count) iOS startup splash screens in public/splash/")
