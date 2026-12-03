/** Lecture de code-barres par la caméra. Renvoie une fonction d'arrêt ; échoue si la caméra est indisponible. */
export async function startScan(video: HTMLVideoElement, onCode: (code: string) => void): Promise<() => void> {
  if (!navigator.mediaDevices?.getUserMedia) throw new Error('no-camera');
  const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' }, audio: false });
  video.srcObject = stream;
  video.setAttribute('playsinline', 'true');
  await video.play();
  let stopped = false;
  const stopStream = () => stream.getTracks().forEach(t => t.stop());

  const Native = (globalThis as any).BarcodeDetector;
  if (Native) {
    const det = new Native({ formats: ['ean_13', 'ean_8', 'upc_a'] });
    const loop = async () => {
      if (stopped) return;
      try { const r = await det.detect(video); if (r[0]?.rawValue) { onCode(r[0].rawValue); return; } } catch { /* image suivante */ }
      setTimeout(loop, 250);
    };
    loop();
  } else {
    const { BrowserMultiFormatReader, BarcodeFormat, DecodeHintType } = await import('@zxing/library');
    const hints = new Map();
    hints.set(DecodeHintType.POSSIBLE_FORMATS, [BarcodeFormat.EAN_13, BarcodeFormat.EAN_8, BarcodeFormat.UPC_A]);
    const reader = new BrowserMultiFormatReader(hints, 250);
    reader.decodeContinuously(video, (result: any) => { if (result && !stopped) onCode(result.getText()); });
    return () => { stopped = true; try { reader.reset(); } catch { /* déjà arrêté */ } stopStream(); };
  }
  return () => { stopped = true; stopStream(); };
}
