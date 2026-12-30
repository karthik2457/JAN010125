
import {
  AfterViewInit,
  Component,
  ElementRef,
  Input,
  OnChanges,
  SimpleChanges,
  ViewChild
} from '@angular/core';

@Component({
  selector: 'app-multilingual-portrait',
  standalone: false,
  templateUrl: './multilingual-portrait.component.html',
  styleUrls: ['./multilingual-portrait.component.scss']
})
export class MultilingualPortraitComponent
  implements AfterViewInit, OnChanges {

  @Input() imageSrc = 'assets/memories/college-roses.png';
  @Input() portraitTitle = 'A Thousand Wishes, One Manju';

  @ViewChild('portraitCanvas')
  canvasRef!: ElementRef<HTMLCanvasElement>;

  isLoading = true;
  imageError = false;
  isReady = false;

  private readonly canvasWidth = 3000;
  private readonly canvasHeight = 3600;

  // 60 New Year greetings in different languages.
  private readonly greetings: string[] = [
    'Happy New Year',
    'Feliz Año Nuevo',
    'Bonne Année',
    'Frohes Neues Jahr',
    'Buon Anno',
    'Feliz Ano Novo',
    'Gelukkig Nieuwjaar',
    'Godt Nytår',
    'Gott Nytt År',
    'Hyvää Uutta Vuotta',
    'С Новым годом',
    'Срећна Нова година',
    'Среќна Нова година',
    'Καλή Χρονιά',
    'Yeni Yılınız Kutlu Olsun',
    'Mutlu Yıllar',
    'عام سعيد',
    'كل عام وأنتم بخير',
    '新年快乐',
    '明けましておめでとう',
    '새해 복 많이 받으세요',
    'Chúc Mừng Năm Mới',
    'Selamat Tahun Baru',
    'Selamat Tahun Baru',
    'Manigong Bagong Taon',
    'สวัสดีปีใหม่',
    'สุขสันต์วันปีใหม่',
    'Chúc Mừng Năm Mới',
    'শুভ নববর্ষ',
    'নববর্ষের শুভেচ্ছা',
    'नव वर्ष की शुभकामनाएँ',
    'नयाँ वर्षको शुभकामना',
    'ਨਵਾਂ ਸਾਲ ਮੁਬਾਰਕ',
    'નવું વર્ષ મુબારક',
    'નવા વર્ષની શુભેચ્છાઓ',
    'ந புத்தாண்டு வாழ்த்துகள்',
    'இனிய புத்தாண்டு வாழ்த்துகள்',
    'నూతన సంవత్సర శుభాకాంక్షలు',
    'నూతన సంవత్సర శుభాకాంక్షలు',
    'ಹೊಸ ವರ್ಷದ ಶುಭಾಶಯಗಳು',
    'പുതുവത്സരാശംസകൾ',
    'പുതുവത്സര ആശംസകൾ',
    'ନବବର୍ଷର ଶୁଭେଚ୍ଛା',
    'নৱবৰ্ষৰ শুভেচ্ছা',
    'ਨਵੇਂ ਸਾਲ ਦੀਆਂ ਵਧਾਈਆਂ',
    'Շնորհավոր Նոր տարի',
    'Շնորհավոր Ամանոր',
    'გილოცავთ ახალ წელს',
    'Соли нав муборак',
    'ปีใหม่มีความสุข',
    'Heri ya Mwaka Mpya',
    'Feliz Año Nuevo',
    'Bon any nou',
    'Bonne année',
    'Szczęśliwego Nowego Roku',
    'Šťastný nový rok',
    'Šťastný Nový Rok',
    'Boldog új évet',
    'La mulți ani',
    'Καλή Πρωτοχρονιά',
    'Feliz Ano Novo',
    'Bon any nou',                    // Catalan
    'Urte berri on',                  // Basque
    'Feliz aninovo',                  // Galician
    'La mulți ani',                   // Romanian
    'Boldog új évet',                 // Hungarian
    'Šťastný nový rok',               // Czech
    'Srečno novo leto',               // Slovenian
    'Laimingų Naujųjų metų',          // Lithuanian
    'Laimīgu Jauno gadu',             // Latvian
    'Head uut aastat',                // Estonian
    'Gëzuar Vitin e Ri',              // Albanian
    'Среќна Нова година',             // Macedonian
    'З Новым годам',                  // Belarusian
    'Kia hari te tau hou',            // Māori
    'Hauʻoli makahiki hou',           // Hawaiian
    'Manuia le Tausaga Fou',          // Samoan
    'Tratry ny taona',                // Malagasy
    'መልካም አዲስ ዓመት',              // Amharic
    'Sannad cusub oo wanaagsan',      // Somali
    'Afọ ọhụrụ ọma'
  ];

  ngAfterViewInit(): void {
    this.renderPortrait();
  }


  ngOnChanges(changes: SimpleChanges): void {
    if (changes['imageSrc'] && !changes['imageSrc'].firstChange) {
      this.renderPortrait();
    }
  }

  private renderPortrait(): void {
    if (!this.canvasRef) {
      return;
    }

    this.isLoading = true;
    this.imageError = false;
    this.isReady = false;

    const image = new Image();

    image.onload = () => {
      try {
        this.drawTextPortrait(image);
        this.isLoading = false;
        this.isReady = true;
      } catch (error) {
        console.error('Portrait rendering failed:', error);
        this.imageError = true;
        this.isLoading = false;
      }
    };

    image.onerror = () => {
      this.imageError = true;
      this.isLoading = false;
      this.isReady = false;
    };

    // Local Angular assets are same-origin; no CORS setting is needed.
    image.src = this.imageSrc;
  }

  private drawTextPortrait(image: HTMLImageElement): void {
    const canvas = this.canvasRef.nativeElement;
    const ctx = canvas.getContext('2d', {
      alpha: false
    });

    if (!ctx) {
      console.error('Canvas context unavailable');
      return;
    }

    canvas.width = this.canvasWidth;
    canvas.height = this.canvasHeight;

    // Use a smaller sampling canvas for better performance.
    const sampleCanvas = document.createElement('canvas');
    sampleCanvas.width = 1500;
    sampleCanvas.height = 1800;

    const sampleCtx = sampleCanvas.getContext('2d');

    if (!sampleCtx) {
      console.error('Sampling context unavailable');
      return;
    }

    // Cover the canvas while preserving the photograph's proportions.
    const scale = Math.max(
      sampleCanvas.width / image.width,
      sampleCanvas.height / image.height
    );

    const drawWidth = image.width * scale;
    const drawHeight = image.height * scale;

    const offsetX = (sampleCanvas.width - drawWidth) / 2;
    const offsetY = (sampleCanvas.height - drawHeight) / 2;

    sampleCtx.fillStyle = '#000000';
    sampleCtx.fillRect(
      0, 0, sampleCanvas.width, sampleCanvas.height
    );

    sampleCtx.filter = 'grayscale(1) contrast(1.35)';

    sampleCtx.drawImage(
      image,
      offsetX,
      offsetY,
      drawWidth,
      drawHeight
    );

    sampleCtx.filter = 'none';

    const pixels = sampleCtx.getImageData(
      0,
      0,
      sampleCanvas.width,
      sampleCanvas.height
    ).data;

    // Create the final black background.
    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, this.canvasWidth, this.canvasHeight);

    // Dense typography configuration.
    const fontSize = 10;
    const lineHeight = 11;

    ctx.font =
      `${fontSize}px "Noto Sans", "Noto Sans Devanagari", ` +
      `"Noto Sans Telugu", "Noto Sans Tamil", ` +
      `"Noto Sans Bengali", "Noto Sans Arabic", ` +
      `"Noto Sans CJK JP", sans-serif`;

    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';

    // Use all available multilingual greetings.
    const characters = Array.from(
      this.greetings.join('   •   ') + '   •   '
    );

    let characterIndex = 0;

    for (
      let y = 4;
      y < this.canvasHeight - 4;
      y += lineHeight
    ) {
      let x = 4;

      while (x < this.canvasWidth - 4) {

        const character =
          characters[characterIndex % characters.length];

        characterIndex++;

        const charWidth = Math.max(
          ctx.measureText(character).width,
          1
        );

        // Find the centre of the current character.
        const outputX = Math.floor(x + charWidth / 2);
        const outputY = Math.floor(y);

        // Convert output coordinates to sampling coordinates.
        const sx = Math.max(
          0,
          Math.min(
            sampleCanvas.width - 1,
            Math.floor(outputX * sampleCanvas.width /
              this.canvasWidth)
          )
        );

        const sy = Math.max(
          0,
          Math.min(
            sampleCanvas.height - 1,
            Math.floor(outputY * sampleCanvas.height /
              this.canvasHeight)
          )
        );

        // Sample a 3x3 neighbourhood for smoother details.
        let totalBrightness = 0;
        let count = 0;

        for (let dy = -1; dy <= 1; dy++) {
          for (let dx = -1; dx <= 1; dx++) {

            const px = Math.max(
              0,
              Math.min(sampleCanvas.width - 1, sx + dx)
            );

            const py = Math.max(
              0,
              Math.min(sampleCanvas.height - 1, sy + dy)
            );

            const index =
              (py * sampleCanvas.width + px) * 4;

            const r = pixels[index];
            const g = pixels[index + 1];
            const b = pixels[index + 2];

            const luminance =
              0.2126 * r +
              0.7152 * g +
              0.0722 * b;

            totalBrightness += luminance;
            count++;
          }
        }

        const average = totalBrightness / count / 255;

        // Increase contrast while retaining midtone detail.
        const enhanced = Math.pow(
          Math.max(0, Math.min(1, average)),
          0.68
        );

        // Map image brightness to text brightness.
        const brightness = Math.round(
          4 + enhanced * 251
        );

        ctx.fillStyle =
          `rgb(${brightness}, ${brightness}, ${brightness})`;

        ctx.fillText(character, x, y);

        x += charWidth + 0.15;
      }
    }

    console.log('Multilingual portrait generated successfully.');
  }


  downloadPortrait(): void {
    if (!this.isReady) return;

    const canvas = this.canvasRef.nativeElement;

    canvas.toBlob((blob) => {
      if (!blob) {
        console.error('Unable to export portrait');
        return;
      }

      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');

      link.href = url;
      link.download = 'Manju-Multilingual-Typography-Portrait.png';

      link.click();

      setTimeout(() => URL.revokeObjectURL(url), 1000);
    }, 'image/png');
  }


  retry(): void {
    this.renderPortrait();
  }
}
