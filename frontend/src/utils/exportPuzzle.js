import { BOARD_SIZE } from "./board";

function getCssColor(variableName, fallback) {
  if (typeof window === "undefined") {
    return fallback;
  }

  const rootStyle = getComputedStyle(document.documentElement);
  const rawValue = rootStyle.getPropertyValue(variableName).trim();
  return rawValue ? `rgb(${rawValue})` : fallback;
}

function drawCenteredText(context, text, x, y, size, color, weight = 700) {
  context.fillStyle = color;
  context.font = `${weight} ${size}px Inter, Arial, sans-serif`;
  context.textAlign = "center";
  context.textBaseline = "middle";
  context.fillText(text, x, y);
}

export function exportBoardAsPng(board, filename = "ai-sudoku-puzzle.png") {
  const cellSize = 72;
  const padding = 48;
  const headerHeight = 84;
  const boardSize = cellSize * BOARD_SIZE;
  const canvasSize = boardSize + padding * 2;
  const canvas = document.createElement("canvas");

  canvas.width = canvasSize;
  canvas.height = canvasSize + headerHeight;

  const context = canvas.getContext("2d");
  const background = getCssColor("--color-background", "rgb(246 248 252)");
  const foreground = getCssColor("--color-foreground", "rgb(15 23 42)");
  const panel = getCssColor("--color-panel", "rgb(255 255 255)");
  const primary = getCssColor("--color-primary", "rgb(37 99 235)");
  const muted = getCssColor("--color-muted", "rgb(226 232 240)");

  context.fillStyle = background;
  context.fillRect(0, 0, canvas.width, canvas.height);

  context.fillStyle = panel;
  context.roundRect(padding - 16, padding - 16 + headerHeight, boardSize + 32, boardSize + 32, 18);
  context.fill();

  drawCenteredText(context, "AI Sudoku Solver", canvas.width / 2, 46, 28, foreground, 800);
  drawCenteredText(context, "Exported puzzle grid", canvas.width / 2, 78, 15, primary, 700);

  const originX = padding;
  const originY = padding + headerHeight;

  for (let rowIndex = 0; rowIndex < BOARD_SIZE; rowIndex += 1) {
    for (let columnIndex = 0; columnIndex < BOARD_SIZE; columnIndex += 1) {
      const x = originX + columnIndex * cellSize;
      const y = originY + rowIndex * cellSize;
      const boxTint = (Math.floor(rowIndex / 3) + Math.floor(columnIndex / 3)) % 2;

      context.fillStyle = boxTint ? "rgba(37, 99, 235, 0.045)" : panel;
      context.fillRect(x, y, cellSize, cellSize);

      context.strokeStyle = muted;
      context.lineWidth = 1;
      context.strokeRect(x, y, cellSize, cellSize);

      if (board[rowIndex][columnIndex]) {
        drawCenteredText(
          context,
          String(board[rowIndex][columnIndex]),
          x + cellSize / 2,
          y + cellSize / 2 + 2,
          34,
          foreground,
          800,
        );
      }
    }
  }

  context.strokeStyle = foreground;
  context.lineCap = "square";

  for (let index = 0; index <= BOARD_SIZE; index += 1) {
    context.lineWidth = index % 3 === 0 ? 5 : 1.5;
    context.beginPath();
    context.moveTo(originX + index * cellSize, originY);
    context.lineTo(originX + index * cellSize, originY + boardSize);
    context.stroke();

    context.beginPath();
    context.moveTo(originX, originY + index * cellSize);
    context.lineTo(originX + boardSize, originY + index * cellSize);
    context.stroke();
  }

  const link = document.createElement("a");
  link.download = filename;
  link.href = canvas.toDataURL("image/png");
  link.click();
}
