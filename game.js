const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const WIDTH = canvas.width;
const HEIGHT = canvas.height;

function drawTitleScreen() {
  // Ocean background gradient
  const gradient = ctx.createLinearGradient(0, 0, 0, HEIGHT);
  gradient.addColorStop(0, "#124e78");
  gradient.addColorStop(0.55, "#0d3b66");
  gradient.addColorStop(1, "#072038");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  // Subtle decorative horizontal wave lines
  ctx.strokeStyle = "rgba(255, 255, 255, 0.08)";
  ctx.lineWidth = 3;
  for (let row = 0; row < 5; row++) {
    const baseY = 470 + row * 48;
    ctx.beginPath();
    for (let x = 0; x <= WIDTH; x += 20) {
      const y = baseY + Math.sin(x * 0.012 + row * 1.4) * 10;
      if (x === 0) {
        ctx.moveTo(x, y);
      } else {
        ctx.lineTo(x, y);
      }
    }
    ctx.stroke();
  }

  // Title text
  ctx.save();
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  ctx.font = 'bold 92px "Segoe UI", system-ui, -apple-system, sans-serif';
  ctx.shadowColor = "rgba(0, 0, 0, 0.45)";
  ctx.shadowBlur = 18;
  ctx.shadowOffsetY = 6;
  ctx.fillStyle = "#f4f9ff";
  ctx.fillText("RESCUE BOAT", WIDTH / 2, HEIGHT / 2 - 20);

  // Accent bar below title
  ctx.shadowColor = "transparent";
  ctx.fillStyle = "#f95738";
  ctx.fillRect(WIDTH / 2 - 140, HEIGHT / 2 + 44, 280, 6);
  ctx.restore();
}

drawTitleScreen();
