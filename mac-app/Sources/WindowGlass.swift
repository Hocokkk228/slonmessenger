import AppKit
import QuartzCore

// Один системный источник цвета для всего окна. AppKit сам смешивает
// фон за окном. Приложение не читает экран или файлы рабочего стола.
@MainActor
final class WindowGlass:NSView {
    private let air=NSVisualEffectView()
    private let canvas=CAShapeLayer()
    private let shade=CALayer()
    private let reflection=CAGradientLayer()
    private var openings:[CGRect]=[]
    private var radius:CGFloat=0
    private var lastTint:[Int]=[]

    override init(frame:NSRect) {
        super.init(frame:frame)
        wantsLayer=true
        air.blendingMode = .behindWindow
        air.material = .underWindowBackground
        air.state = .active
        air.autoresizingMask=[.width,.height]
        air.frame=bounds
        addSubview(air)
        let surface=NSView(frame:bounds)
        surface.wantsLayer=true
        surface.autoresizingMask=[.width,.height]
        surface.layer?.addSublayer(shade)
        reflection.startPoint=CGPoint(x:0.04,y:0.03)
        reflection.endPoint=CGPoint(x:0.93,y:0.81)
        reflection.locations=[0,0.077,0.17,0.32,0.48,0.57,0.75,0.87,0.95,1]
        surface.layer?.addSublayer(reflection)
        surface.layer?.addSublayer(canvas)
        canvas.fillRule = .evenOdd
        addSubview(surface)
        setAccessibilityElement(false)
    }
    required init?(coder:NSCoder) { nil }
    override func hitTest(_ point:NSPoint) -> NSView? { nil }

    func update(side:NSRect?,corner:CGFloat,header:NSRect?,composer:NSRect?,palette:GlassScene.Palette,
                light:Bool,backing:CGFloat) {
        let rects=[side,header,composer].map { $0 ?? .null }
        let dense=NSWorkspace.shared.accessibilityDisplayShouldReduceTransparency
        air.isHidden=dense
        let base=NSColor(rgb:palette.base)
        let mix = min(0.68,max(0.06,(light ? 0.32 : 0.24)+palette.adjustment))
        shade.frame=bounds
        shade.backgroundColor=base.withAlphaComponent(dense ? 1 : mix).cgColor
        // На ровном фоне тоже нужен перепад света, который может
        // преломить линза. Один неподвижный слой цвета темы под всеми
        // вырезами. Поверх текста нет фильтров, бликов или градиентов.
        reflection.isHidden=dense
        reflection.frame=bounds
        let key=[palette.base,palette.accent,light ? 1 : 0]
        if lastTint != key {
            lastTint=key
            let accent=NSColor(rgb:palette.accent)
            let deep=base.withAlphaComponent(light ? 0.40 : 0.62).cgColor
            let tint=accent.withAlphaComponent(light ? 0.22 : 0.34).cgColor
            let clear=base.withAlphaComponent(0.04).cgColor
            let soft=(accent.blended(withFraction:0.55,of:base) ?? base).withAlphaComponent(0.48).cgColor
            reflection.colors=[deep,tint,deep,soft,clear,tint,deep,clear,soft,deep]
        }
        canvas.fillColor=base.cgColor
        guard bounds != canvas.frame || rects != openings || corner != radius || canvas.contentsScale != backing else {return}
        canvas.frame=bounds
        canvas.contentsScale=backing
        openings=rects
        radius=corner
        let path=CGMutablePath()
        path.addRect(bounds)
        for (i,rect) in rects.enumerated() where !rect.isNull {
            let r=i==0 ? corner : i==1 ? rect.height/2 : min(rect.height/2,(header?.height ?? 48)*26/48)
            path.addRoundedRect(in:rect,cornerWidth:r,cornerHeight:r)
        }
        canvas.path=path
    }
}
