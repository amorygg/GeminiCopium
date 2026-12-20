import { ChatMessage, MemeAttachment } from '../types/chat';

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const test = current ? `${current} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && current) {
      lines.push(current);
      current = word;
    } else {
      current = test;
    }
  }
  if (current) lines.push(current);
  return lines;
}

/**
 * Stamps classic Impact-style top/bottom meme captions onto any real internet meme
 * while preserving the image's natural aspect ratio (no squishing!).
 */
export async function buildCaptionedMeme(
  baseSrc: string,
  topText: string,
  bottomText: string
): Promise<string> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const targetW = 680;
        const aspect = img.naturalHeight / Math.max(1, img.naturalWidth);
        const targetH = Math.max(360, Math.min(820, Math.round(targetW * aspect)));

        const canvas = document.createElement('canvas');
        canvas.width = targetW;
        canvas.height = targetH;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(baseSrc);
          return;
        }

        ctx.drawImage(img, 0, 0, targetW, targetH);

        // Subtle vignette gradients so Impact font stays super readable
        const topGrad = ctx.createLinearGradient(0, 0, 0, Math.min(140, targetH * 0.28));
        topGrad.addColorStop(0, 'rgba(0,0,0,0.58)');
        topGrad.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = topGrad;
        ctx.fillRect(0, 0, targetW, Math.min(140, targetH * 0.28));

        const botH = Math.min(150, targetH * 0.3);
        const botGrad = ctx.createLinearGradient(0, targetH - botH, 0, targetH);
        botGrad.addColorStop(0, 'rgba(0,0,0,0)');
        botGrad.addColorStop(1, 'rgba(0,0,0,0.66)');
        ctx.fillStyle = botGrad;
        ctx.fillRect(0, targetH - botH, targetW, botH);

        const drawMemeText = (raw: string, isTop: boolean) => {
          const text = raw.toUpperCase().trim();
          if (!text) return;
          const fontSize = text.length > 34 ? 30 : text.length > 22 ? 36 : 42;
          ctx.font = `900 ${fontSize}px Impact, "Arial Black", "Plus Jakarta Sans", sans-serif`;
          ctx.textAlign = 'center';
          ctx.textBaseline = isTop ? 'top' : 'bottom';
          ctx.lineJoin = 'round';
          ctx.lineWidth = Math.max(5, Math.round(fontSize * 0.16));
          ctx.strokeStyle = '#000000';
          ctx.fillStyle = '#ffffff';

          const lines = wrapText(ctx, text, targetW - 44).slice(0, 3);
          const lineHeight = fontSize * 1.12;

          if (isTop) {
            lines.forEach((line, idx) => {
              const y = 16 + idx * lineHeight;
              ctx.strokeText(line, targetW / 2, y);
              ctx.fillText(line, targetW / 2, y);
            });
          } else {
            const total = lines.length;
            lines.forEach((line, idx) => {
              const y = targetH - 18 - (total - 1 - idx) * lineHeight;
              ctx.strokeText(line, targetW / 2, y);
              ctx.fillText(line, targetW / 2, y);
            });
          }
        };

        drawMemeText(topText, true);
        drawMemeText(bottomText, false);

        ctx.font = '600 12px "Inter", sans-serif';
        ctx.textAlign = 'right';
        ctx.textBaseline = 'bottom';
        ctx.fillStyle = 'rgba(255,255,255,0.68)';
        ctx.fillText('gemini copium™', targetW - 10, targetH - 6);

        resolve(canvas.toDataURL('image/png'));
      } catch {
        resolve(baseSrc);
      }
    };
    img.onerror = () => resolve(baseSrc);
    img.src = baseSrc;
  });
}

/**
 * Turns any silly reaction image into the iconic modern Discord/WhatsApp
 * upward-pointing white speech-bubble meme (as if the meme character literally
 * said the user's message above it!).
 */
export async function buildSpeechBubbleMeme(baseSrc: string): Promise<string> {
  // Don't flatten animated GIFs onto a static canvas
  if (baseSrc.toLowerCase().endsWith('.gif')) return baseSrc;

  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const targetW = 640;
        const aspect = img.naturalHeight / Math.max(1, img.naturalWidth);
        const targetH = Math.max(380, Math.min(760, Math.round(targetW * aspect)));

        const canvas = document.createElement('canvas');
        canvas.width = targetW;
        canvas.height = targetH;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(baseSrc);
          return;
        }

        ctx.drawImage(img, 0, 0, targetW, targetH);

        // Classic viral translucent/white Discord speech-bubble cutout at the top edge
        ctx.save();
        ctx.fillStyle = '#131314';
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(targetW, 0);
        ctx.lineTo(targetW, 38);
        // Curved speech-bubble top edge with a pointy tail poking down toward the meme character
        ctx.quadraticCurveTo(targetW * 0.72, 18, targetW * 0.56, 30);
        ctx.lineTo(targetW * 0.48, 86);
        ctx.lineTo(targetW * 0.41, 28);
        ctx.quadraticCurveTo(targetW * 0.2, 18, 0, 38);
        ctx.closePath();
        ctx.fill();

        // Crisp white outline along the speech bubble border so it pops on dark mode!
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.92)';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(0, 38);
        ctx.quadraticCurveTo(targetW * 0.2, 18, targetW * 0.41, 28);
        ctx.lineTo(targetW * 0.48, 86);
        ctx.lineTo(targetW * 0.56, 30);
        ctx.quadraticCurveTo(targetW * 0.72, 18, targetW, 38);
        ctx.stroke();
        ctx.restore();

        resolve(canvas.toDataURL('image/png'));
      } catch {
        resolve(baseSrc);
      }
    };
    img.onerror = () => resolve(baseSrc);
    img.src = baseSrc;
  });
}

/**
 * Generates a cursed fake "IDE / Code Screenshot" PNG when the user asks for code!
 */
export function buildFakeCodeScreenshot(
  language: string,
  userSnippet: string
): MemeAttachment {
  const width = 760;
  const height = 430;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');

  if (!ctx) {
    return {
      id: `code-shot-${Date.now()}`,
      src: '/memes/internet/this-is-fine.jpg',
      alt: 'Cursed code screenshot',
      caption: 'Compiled directly in my imagination.',
    };
  }

  ctx.fillStyle = '#18181b';
  ctx.fillRect(0, 0, width, height);

  ctx.fillStyle = '#242429';
  ctx.fillRect(0, 0, width, 42);
  const dots = ['#ff5f56', '#ffbd2e', '#27c93f'];
  dots.forEach((color, idx) => {
    ctx.beginPath();
    ctx.arc(24 + idx * 22, 21, 6.5, 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.fill();
  });

  const cleanLang = language.toLowerCase();
  const ext =
    cleanLang.includes('python')
      ? 'py'
      : cleanLang.includes('rust')
        ? 'rs'
        : cleanLang.includes('sql')
          ? 'sql'
          : cleanLang.includes('html')
            ? 'html'
            : cleanLang.includes('css')
              ? 'css'
              : 'ts';

  ctx.font = '500 13px "JetBrains Mono", monospace';
  ctx.fillStyle = '#a1a1aa';
  ctx.fillText(`totally_real_solution.${ext}  —  Gemini Copium IDE`, 96, 25);

  const snippetShort = userSnippet.slice(0, 34).replace(/[\r\n]+/g, ' ');
  const codeLines: Array<{ num: string; color: string; text: string }> = [
    { num: '1', color: '#6a9955', text: `// Request: "${snippetShort}..."` },
    { num: '2', color: '#6a9955', text: '// Status: Sent as a non-copyable PNG so you build character' },
    { num: '3', color: '#c586c0', text: 'import { prayers, ductTape, vibes } from "copium/core";' },
    { num: '4', color: '#d4d4d4', text: '' },
    { num: '5', color: '#569cd6', text: 'export async function solveEverything(input: any) {' },
    { num: '6', color: '#ce9178', text: '  if (Math.random() > 0.01) return "works on my machine";' },
    { num: '7', color: '#dcdcaa', text: '  await vibes.manifest({ confidence: Infinity, accuracy: 0 });' },
    { num: '8', color: '#9cdcfe', text: '  // TODO: switch to Copium Ultra Max (it is the exact same)' },
    { num: '9', color: '#f44747', text: '  throw new Error("SyntaxError: Too much copium in stack");' },
    { num: '10', color: '#569cd6', text: '}' },
  ];

  ctx.font = '400 15px "JetBrains Mono", monospace';
  codeLines.forEach((line, idx) => {
    const y = 78 + idx * 30;
    ctx.fillStyle = '#52525b';
    ctx.fillText(line.num.padStart(2, ' '), 18, y);
    ctx.fillStyle = line.color;
    ctx.fillText(line.text, 56, y);
  });

  ctx.fillStyle = '#2d161a';
  ctx.fillRect(0, height - 42, width, 42);
  ctx.fillStyle = '#f87171';
  ctx.font = '600 13px "JetBrains Mono", monospace';
  ctx.fillText('✕ 420 Errors   ⚠ 69 Warnings   ✨ Copium Check: PASSED', 20, height - 16);

  return {
    id: `code-png-${Date.now()}`,
    src: canvas.toDataURL('image/png'),
    alt: 'Non-copyable cursed IDE screenshot',
    caption: `I rendered your ${language} code as an un-copyable PNG so you can type it manually for muscle memory.`,
    isCanvasMeme: true,
  };
}

/**
 * Exports a user+model exchange as a shareable Gemini-styled Meme Card PNG!
 */
export async function exportExchangeAsMemeCard(
  userPrompt: string,
  modelMessage: ChatMessage
): Promise<string> {
  const width = 920;
  const hasMeme = Boolean(modelMessage.meme?.src);
  const height = hasMeme ? 960 : 580;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  ctx.fillStyle = '#131314';
  ctx.fillRect(0, 0, width, height);

  ctx.fillStyle = '#1e1f20';
  ctx.fillRect(0, 0, width, 64);
  ctx.font = '600 22px "Plus Jakarta Sans", sans-serif';
  ctx.fillStyle = '#e3e3e3';
  ctx.fillText('Gemini', 32, 40);

  ctx.fillStyle = '#282a2c';
  ctx.beginPath();
  ctx.roundRect(118, 18, 128, 28, 14);
  ctx.fill();
  ctx.font = '600 13px "Inter", sans-serif';
  ctx.fillStyle = '#a8c7fa';
  ctx.fillText('4.20 COPIUM', 136, 37);

  const promptLines = wrapText(ctx, userPrompt, 540).slice(0, 3);
  ctx.font = '400 18px "Inter", sans-serif';
  const bubbleH = Math.max(54, 28 + promptLines.length * 26);
  const bubbleW = Math.min(580, Math.max(180, ...promptLines.map((l) => ctx.measureText(l).width + 48)));
  const bubbleX = width - bubbleW - 36;
  const bubbleY = 92;

  ctx.fillStyle = '#282a2c';
  ctx.beginPath();
  ctx.roundRect(bubbleX, bubbleY, bubbleW, bubbleH, 22);
  ctx.fill();

  ctx.fillStyle = '#e3e3e3';
  promptLines.forEach((line, i) => {
    ctx.fillText(line, bubbleX + 24, bubbleY + 34 + i * 26);
  });

  const replyStartY = bubbleY + bubbleH + 42;
  const grad = ctx.createLinearGradient(36, replyStartY - 12, 68, replyStartY + 20);
  grad.addColorStop(0, '#ff5252');
  grad.addColorStop(0.5, '#ef233c');
  grad.addColorStop(1, '#990011');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(52, replyStartY + 4, 14, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = '700 15px sans-serif';
  ctx.fillText('✦', 46, replyStartY + 10);

  ctx.font = '400 18px "Inter", sans-serif';
  ctx.fillStyle = '#e3e3e3';
  const cleanText = modelMessage.text.replace(/[*`#]/g, '').replace(/\n+/g, ' ');
  const replyLines = wrapText(ctx, cleanText, width - 140).slice(0, 9);
  replyLines.forEach((line, i) => {
    ctx.fillText(line, 86, replyStartY + 10 + i * 26);
  });

  if (hasMeme && modelMessage.meme?.src) {
    const imgY = replyStartY + 22 + replyLines.length * 26;
    await new Promise<void>((resolve) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        const maxW = 540;
        const maxH = Math.max(180, height - imgY - 68);
        const scale = Math.min(maxW / img.width, maxH / img.height, 1);
        const drawW = img.width * scale;
        const drawH = img.height * scale;

        ctx.save();
        ctx.beginPath();
        ctx.roundRect(86, imgY, drawW, drawH, 16);
        ctx.clip();
        ctx.drawImage(img, 86, imgY, drawW, drawH);
        ctx.restore();
        resolve();
      };
      img.onerror = () => resolve();
      img.src = modelMessage.meme!.src;
    });
  }

  ctx.font = '400 13px "Inter", sans-serif';
  ctx.fillStyle = '#8e918f';
  ctx.fillText(
    'Gemini Copium makes stuff up on purpose. Double-check literally everything, bro.',
    36,
    height - 24
  );

  return canvas.toDataURL('image/png');
}
