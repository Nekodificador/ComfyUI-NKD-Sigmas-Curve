/**
 * NKD Sigmas Compare - canvas widget that draws two SIGMAS schedules
 * superimposed. Series differ by luminance AND shape (solid+circle vs
 * dashed+square), never by hue alone.
 */
import { app } from "../../scripts/app.js";

const NODE_NAME = "NKDSigmasCompare";
const W = 400, H = 220, AR = H / W;
const PAD = { l: 44, r: 12, t: 12, b: 24 };
const BG = "#111318";

type Series = { v: number[]; color: string; dash: number[]; width: number; shape: "circle" | "square"; name: string };

function draw(canvas: HTMLCanvasElement, a: number[] | null, b: number[] | null) {
  const ctx = canvas.getContext("2d")!;
  const S = 2;
  canvas.width = W * S; canvas.height = H * S;
  ctx.setTransform(S, 0, 0, S, 0, 0);
  ctx.fillStyle = BG; ctx.fillRect(0, 0, W, H);
  const iw = W - PAD.l - PAD.r, ih = H - PAD.t - PAD.b;
  const series: Series[] = [];
  if (a?.length) series.push({ v: a, name: "A", color: "#f2f2f2", dash: [], width: 2.5, shape: "circle" });
  if (b?.length) series.push({ v: b, name: "B", color: "#4a9fe8", dash: [7, 4], width: 2, shape: "square" });
  const max = Math.max(1e-6, ...series.flatMap(s => s.v));
  const X = (t: number) => PAD.l + t * iw, Y = (s: number) => PAD.t + (1 - s / max) * ih;

  ctx.strokeStyle = "rgba(255,255,255,0.08)"; ctx.fillStyle = "rgba(255,255,255,0.45)";
  ctx.font = "10px monospace"; ctx.lineWidth = 1;
  for (let i = 0; i <= 4; i++) {
    const y = PAD.t + (i / 4) * ih;
    ctx.beginPath(); ctx.moveTo(PAD.l, y); ctx.lineTo(W - PAD.r, y); ctx.stroke();
    ctx.textAlign = "right"; ctx.fillText((max * (1 - i / 4)).toFixed(2), PAD.l - 4, y + 3);
  }
  ctx.textAlign = "center";
  ctx.fillText("0", X(0), H - 8); ctx.fillText("progress", X(0.5), H - 8); ctx.fillText("1", X(1), H - 8);

  if (!series.length) { ctx.fillText("run the node", X(0.5), Y(max / 2)); return; }
  for (const s of series) {
    const n = s.v.length;
    ctx.strokeStyle = s.color; ctx.fillStyle = s.color; ctx.lineWidth = s.width;
    ctx.setLineDash(s.dash); ctx.lineJoin = "round"; ctx.beginPath();
    s.v.forEach((val, i) => { const x = X(n > 1 ? i / (n - 1) : 0), y = Y(val); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); });
    ctx.stroke(); ctx.setLineDash([]);
    s.v.forEach((val, i) => {
      const x = X(n > 1 ? i / (n - 1) : 0), y = Y(val);
      if (s.shape === "circle") { ctx.beginPath(); ctx.arc(x, y, 3, 0, Math.PI * 2); ctx.fill(); }
      else { ctx.strokeRect(x - 3, y - 3, 6, 6); }
    });
  }
  // legend
  let lx = W - PAD.r - 8 - series.length * 78;
  ctx.textAlign = "left";
  for (const s of series) {
    ctx.strokeStyle = s.color; ctx.fillStyle = s.color; ctx.lineWidth = s.width; ctx.setLineDash(s.dash);
    ctx.beginPath(); ctx.moveTo(lx, PAD.t + 10); ctx.lineTo(lx + 22, PAD.t + 10); ctx.stroke(); ctx.setLineDash([]);
    ctx.fillText(`${s.name} (${s.v.length - 1} st)`, lx + 26, PAD.t + 13);
    lx += 78;
  }
}

app.registerExtension({
  name: "NKD.SigmasCompare",
  async beforeRegisterNodeDef(nodeType: any, nodeData: any) {
    if (nodeData.name !== NODE_NAME) return;
    if (nodeType.prototype.__nkdWrapped) return;
    nodeType.prototype.__nkdWrapped = true;
    const origCreated = nodeType.prototype.onNodeCreated;
    nodeType.prototype.onNodeCreated = function (this: any) {
      const r = origCreated?.apply(this, arguments as any);
      const canvas = document.createElement("canvas");
      canvas.style.cssText = `width:100%;aspect-ratio:${W}/${H};display:block`;
      draw(canvas, null, null);
      const h = () => Math.round((this.size?.[0] || W) * AR);
      this.addDOMWidget("sigmas_compare", "NKD_SIGMAS_COMPARE", canvas, {
        serialize: false, hideOnZoom: false, getMinHeight: h, getMaxHeight: h, getHeight: h,
      });
      this.setSize([Math.max(this.size[0], 360), this.computeSize()[1] + h()]);
      const origExec = this.onExecuted;
      this.onExecuted = function (this: any, msg: any) {
        origExec?.apply(this, arguments as any);
        draw(canvas, msg?.sigmas_a ?? null, msg?.sigmas_b ?? null);
      };
      return r;
    };
  },
});
