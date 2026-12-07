import type { Sport } from "./venues";

const grounds = {
  basketball: { length: 28, width: 15, edge: "#533327", surface: "#ba6c43" },
  football: { length: 105, width: 68, edge: "#446941", surface: "#52884d" },
  volleyball: { length: 18, width: 9, edge: "#80684b", surface: "#c19869" },
  tennis: { length: 23.77, width: 10.97, edge: "#4b6755", surface: "#477ca1" },
  hockey: { length: 60, width: 30, edge: "#68808a", surface: "#cce8ef" },
};

export function courtDiagram(sport: Sport) {
  const { length, width, edge, surface } = grounds[sport];
  const padding = 2;
  const scale = 12;
  const canvas = document.createElement("canvas");
  canvas.width = Math.ceil((length + padding * 2) * scale);
  canvas.height = Math.ceil((width + padding * 2) * scale);
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;

  ctx.scale(scale, scale);
  ctx.translate(padding, padding);
  ctx.fillStyle = edge;
  ctx.beginPath();
  ctx.roundRect(-padding, -padding, length + padding * 2, width + padding * 2, sport === "hockey" ? 9 : 1);
  ctx.fill();
  ctx.fillStyle = surface;
  ctx.strokeStyle = "#fff9e9";
  ctx.lineWidth = sport === "football" ? .5 : .19;
  ctx.beginPath();
  ctx.roundRect(0, 0, length, width, sport === "hockey" ? 7 : 0);
  ctx.fill();
  ctx.stroke();

  const half = width / 2;
  const line = (x1: number, y1: number, x2: number, y2: number) => {
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
  };
  const arc = (x: number, y: number, radius: number, from = 0, to = Math.PI * 2) => {
    ctx.beginPath();
    ctx.arc(x, y, radius, from, to);
    ctx.stroke();
  };

  switch (sport) {
    case "football":
      line(length / 2, 0, length / 2, width);
      arc(length / 2, half, 9.15);
      for (const x of [0, length - 16.5]) ctx.strokeRect(x, half - 20.15, 16.5, 40.3);
      for (const x of [0, length - 5.5]) ctx.strokeRect(x, half - 9.16, 5.5, 18.32);
      break;
    case "basketball":
      line(length / 2, 0, length / 2, width);
      arc(length / 2, half, 1.8);
      for (const x of [0, length - 5.8]) ctx.strokeRect(x, half - 2.45, 5.8, 4.9);
      arc(1.6, half, 6.3, -Math.PI / 2, Math.PI / 2);
      arc(length - 1.6, half, 6.3, Math.PI / 2, 3 * Math.PI / 2);
      break;
    case "volleyball":
      for (const x of [length / 2 - 3, length / 2 + 3]) line(x, 0, x, width);
      ctx.strokeStyle = "#fff";
      ctx.lineWidth = .32;
      line(length / 2, -.8, length / 2, width + .8);
      break;
    case "tennis": {
      const alley = 1.37;
      for (const y of [alley, width - alley]) line(0, y, length, y);
      for (const x of [length / 2 - 6.4, length / 2 + 6.4]) line(x, alley, x, width - alley);
      line(length / 2 - 6.4, half, length / 2 + 6.4, half);
      line(length / 2, -.8, length / 2, width + .8);
      break;
    }
    case "hockey":
      ctx.lineWidth = .3;
      ctx.strokeStyle = "#3b659e";
      for (const x of [length * .375, length * .625]) line(x, 0, x, width);
      arc(length / 2, half, 4.5);
      ctx.strokeStyle = "#ad4550";
      line(length / 2, 0, length / 2, width);
      for (const x of [10, length - 10]) {
        for (const y of [8, width - 8]) arc(x, y, 4.5);
      }
      break;
  }

  return { src: canvas.toDataURL(), length: length + padding * 2, width: width + padding * 2 };
}
