import { useUiStore } from '@/store/uiStore';
import { Button } from '@/components/ui/button';

export function WelcomeOverlay() {
  const { isWelcomeOverlayOpen, setWelcomeOverlayOpen } = useUiStore();

  if (!isWelcomeOverlayOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm">
      <div className="bg-card border border-border rounded-2xl shadow-2xl p-8 max-w-md w-full mx-4 flex flex-col items-center gap-5">
        <div className="flex items-center gap-3">
          <span
            className="text-4xl font-bold tracking-tight"
            style={{ fontFamily: "'Caveat', cursive", color: 'hsl(var(--primary))' }}
          >
            Tahta
          </span>
        </div>

        <h2 className="text-xl font-semibold text-center text-foreground">
          Tahta'ya hoş geldiniz!
        </h2>

        <p className="text-muted-foreground text-center text-sm leading-relaxed">
          Üstteki araç çubuğundan araç seçerek çizmeye başlayın.
          Klavye kısayollarıyla hızlıca araç değiştirebilirsiniz.
        </p>

        <div className="grid grid-cols-2 gap-2 w-full text-xs text-muted-foreground">
          <div className="bg-muted rounded-lg p-3">
            <div className="font-medium text-foreground mb-1">Çizim araçları</div>
            <div>V – Seçim</div>
            <div>R – Dikdörtgen</div>
            <div>O – Daire</div>
            <div>P – Kalem</div>
          </div>
          <div className="bg-muted rounded-lg p-3">
            <div className="font-medium text-foreground mb-1">Kısayollar</div>
            <div>Ctrl+Z – Geri Al</div>
            <div>Ctrl+D – Çoğalt</div>
            <div>Boşluk+Sürükle – Pan</div>
            <div>Ctrl+Tekerlek – Zoom</div>
          </div>
        </div>

        <Button
          data-testid="button-welcome-start"
          onClick={() => setWelcomeOverlayOpen(false)}
          className="w-full"
          size="lg"
        >
          Başla
        </Button>
      </div>
    </div>
  );
}
