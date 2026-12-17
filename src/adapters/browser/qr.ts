import qrcode from "qrcode-generator";

// Four white modules around the symbol let cameras find its edges.
export function qrImage(url: string) {
  const code = qrcode(0, "M");
  code.addData(url);
  code.make();
  const svg = code.createSvgTag({ cellSize: 8, margin: 32, scalable: false });
  return "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
}
