// Tetris Game
class TetrisGame {
    constructor() {
        this.width = 10;
        this.height = 20;
        this.grid = Array(this.height).fill(null).map(() => Array(this.width).fill(null));
        this.score = 0;
        this.level = 1;
        this.lines = 0;
        this.isPaused = false;
        this.isGameOver = false;
        this.gameStarted = false;

        // Tetris piece definitions
        this.pieces = {
            I: { shape: [[1, 1, 1, 1]], color: 'I' },
            O: { shape: [[1, 1], [1, 1]], color: 'O' },
            T: { shape: [[0, 1, 0], [1, 1, 1]], color: 'T' },
            S: { shape: [[0, 1, 1], [1, 1, 0]], color: 'S' },
            Z: { shape: [[1, 1, 0], [0, 1, 1]], color: 'Z' },
            J: { shape: [[1, 0, 0], [1, 1, 1]], color: 'J' },
            L: { shape: [[0, 0, 1], [1, 1, 1]], color: 'L' }
        };

        this.currentPiece = null;
        this.nextPiece = null;
        this.currentX = 0;
        this.currentY = 0;

        this.dropSpeed = 500;
        this.dropTimer = null;

        this.initDOM();
        this.setupEventListeners();
        this.spawnNextPiece();
        this.render();
    }

    initDOM() {
        this.gameBoard = document.getElementById('gameBoard');
        this.scoreDisplay = document.getElementById('score');
        this.levelDisplay = document.getElementById('level');
        this.linesDisplay = document.getElementById('lines');
        this.startBtn = document.getElementById('startBtn');
        this.pauseBtn = document.getElementById('pauseBtn');
        this.resetBtn = document.getElementById('resetBtn');
        this.nextPieceCanvas = document.getElementById('nextPieceCanvas');
        this.ctx = this.nextPieceCanvas.getContext('2d');

        // Create cells for game board
        for (let i = 0; i < this.width * this.height; i++) {
            const cell = document.createElement('div');
            cell.className = 'cell';
            cell.id = `cell-${i}`;
            this.gameBoard.appendChild(cell);
        }
    }

    setupEventListeners() {
        this.startBtn.addEventListener('click', () => this.start());
        this.pauseBtn.addEventListener('click', () => this.togglePause());
        this.resetBtn.addEventListener('click', () => this.reset());

        // Touch controls
        document.getElementById('leftBtn').addEventListener('click', () => {
            if (this.gameStarted && !this.isPaused) this.moveLeft();
        });
        document.getElementById('rightBtn').addEventListener('click', () => {
            if (this.gameStarted && !this.isPaused) this.moveRight();
        });
        document.getElementById('downBtn').addEventListener('click', () => {
            if (this.gameStarted && !this.isPaused) this.moveDown();
        });
        document.getElementById('rotateBtn').addEventListener('click', () => {
            if (this.gameStarted && !this.isPaused) this.rotatePiece();
        });

        document.addEventListener('keydown', (e) => this.handleKeyPress(e));
    }

    handleKeyPress(e) {
        if (!this.gameStarted || this.isGameOver) return;

        switch (e.key) {
            case 'ArrowLeft':
                e.preventDefault();
                if (!this.isPaused) this.moveLeft();
                break;
            case 'ArrowRight':
                e.preventDefault();
                if (!this.isPaused) this.moveRight();
                break;
            case 'ArrowDown':
                e.preventDefault();
                if (!this.isPaused) this.moveDown();
                break;
            case ' ':
                e.preventDefault();
                if (!this.isPaused) this.rotatePiece();
                break;
            case 'p':
            case 'P':
                this.togglePause();
                break;
        }
    }

    spawnNextPiece() {
        if (!this.nextPiece) {
            this.nextPiece = this.getRandomPiece();
        }
        this.currentPiece = this.nextPiece;
        this.nextPiece = this.getRandomPiece();
        this.currentX = Math.floor(this.width / 2) - 1;
        this.currentY = 0;

        if (this.collides()) {
            this.endGame();
        }

        this.drawNextPiece();
    }

    getRandomPiece() {
        const keys = Object.keys(this.pieces);
        return JSON.parse(JSON.stringify(this.pieces[keys[Math.floor(Math.random() * keys.length)]]));
    }

    moveLeft() {
        this.currentX--;
        if (this.collides()) {
            this.currentX++;
        }
    }

    moveRight() {
        this.currentX++;
        if (this.collides()) {
            this.currentX--;
        }
    }

    moveDown() {
        this.currentY++;
        if (this.collides()) {
            this.currentY--;
            this.lockPiece();
        }
    }

    rotatePiece() {
        const original = JSON.parse(JSON.stringify(this.currentPiece.shape));
        this.currentPiece.shape = this.rotate(this.currentPiece.shape);

        if (this.collides()) {
            this.currentPiece.shape = original;
        }
    }

    rotate(shape) {
        const n = shape.length;
        const m = shape[0].length;
        const rotated = Array(m).fill(null).map(() => Array(n).fill(0));

        for (let i = 0; i < n; i++) {
            for (let j = 0; j < m; j++) {
                rotated[j][n - 1 - i] = shape[i][j];
            }
        }

        return rotated;
    }

    collides() {
        const shape = this.currentPiece.shape;

        for (let y = 0; y < shape.length; y++) {
            for (let x = 0; x < shape[y].length; x++) {
                if (!shape[y][x]) continue;

                const newX = this.currentX + x;
                const newY = this.currentY + y;

                if (newX < 0 || newX >= this.width || newY >= this.height) {
                    return true;
                }

                if (newY >= 0 && this.grid[newY][newX]) {
                    return true;
                }
            }
        }

        return false;
    }

    lockPiece() {
        const shape = this.currentPiece.shape;
        const color = this.currentPiece.color;

        for (let y = 0; y < shape.length; y++) {
            for (let x = 0; x < shape[y].length; x++) {
                if (!shape[y][x]) continue;

                const newX = this.currentX + x;
                const newY = this.currentY + y;

                if (newY >= 0) {
                    this.grid[newY][newX] = color;
                }
            }
        }

        this.clearLines();
        this.spawnNextPiece();
    }

    clearLines() {
        let linesCleared = 0;

        for (let y = this.height - 1; y >= 0; y--) {
            if (this.grid[y].every(cell => cell !== null)) {
                this.grid.splice(y, 1);
                this.grid.unshift(Array(this.width).fill(null));
                linesCleared++;
                y++;
            }
        }

        if (linesCleared > 0) {
            this.lines += linesCleared;
            const points = [0, 100, 300, 500, 800][linesCleared];
            this.score += points * this.level;
            this.updateLevel();
            this.updateDisplay();
        }
    }

    updateLevel() {
        this.level = Math.floor(this.lines / 10) + 1;
        this.dropSpeed = Math.max(100, 500 - (this.level - 1) * 50);
    }

    updateDisplay() {
        this.scoreDisplay.textContent = this.score;
        this.levelDisplay.textContent = this.level;
        this.linesDisplay.textContent = this.lines;
    }

    drawNextPiece() {
        this.ctx.fillStyle = '#000';
        this.ctx.fillRect(0, 0, this.nextPieceCanvas.width, this.nextPieceCanvas.height);

        const shape = this.nextPiece.shape;
        const cellSize = this.nextPieceCanvas.width / 4;
        const colors = {
            I: '#00ffff',
            O: '#ffff00',
            T: '#ff00ff',
            S: '#00ff00',
            Z: '#ff0000',
            J: '#0000ff',
            L: '#ff8800'
        };

        const color = colors[this.nextPiece.color];

        for (let y = 0; y < shape.length; y++) {
            for (let x = 0; x < shape[y].length; x++) {
                if (shape[y][x]) {
                    const px = x * cellSize + cellSize / 4;
                    const py = y * cellSize + cellSize / 4;
                    this.ctx.fillStyle = color;
                    this.ctx.fillRect(px, py, cellSize * 0.8, cellSize * 0.8);
                    this.ctx.strokeStyle = 'rgba(255, 255, 255, 0.3)';
                    this.ctx.lineWidth = 1;
                    this.ctx.strokeRect(px, py, cellSize * 0.8, cellSize * 0.8);
                }
            }
        }
    }

    render() {
        // Clear all cells
        for (let i = 0; i < this.width * this.height; i++) {
            const cell = document.getElementById(`cell-${i}`);
            cell.className = 'cell';
        }

        // Draw locked pieces
        for (let y = 0; y < this.height; y++) {
            for (let x = 0; x < this.width; x++) {
                if (this.grid[y][x]) {
                    const idx = y * this.width + x;
                    const cell = document.getElementById(`cell-${idx}`);
                    cell.classList.add('filled', this.grid[y][x]);
                }
            }
        }

        // Draw current piece
        if (this.currentPiece && this.gameStarted && !this.isGameOver) {
            const shape = this.currentPiece.shape;
            for (let y = 0; y < shape.length; y++) {
                for (let x = 0; x < shape[y].length; x++) {
                    if (!shape[y][x]) continue;

                    const newX = this.currentX + x;
                    const newY = this.currentY + y;

                    if (newY >= 0 && newY < this.height && newX >= 0 && newX < this.width) {
                        const idx = newY * this.width + newX;
                        const cell = document.getElementById(`cell-${idx}`);
                        cell.classList.add('filled', this.currentPiece.color);
                    }
                }
            }
        }
    }

    start() {
        if (this.isGameOver) {
            this.reset();
        }

        this.gameStarted = true;
        this.isPaused = false;
        this.startBtn.disabled = true;
        this.pauseBtn.disabled = false;

        this.dropTimer = setInterval(() => {
            if (!this.isPaused) {
                this.moveDown();
                this.render();
            }
        }, this.dropSpeed);
    }

    togglePause() {
        if (!this.gameStarted) return;

        this.isPaused = !this.isPaused;
        this.pauseBtn.textContent = this.isPaused ? 'RESUME' : 'PAUSE';
    }

    reset() {
        clearInterval(this.dropTimer);
        this.grid = Array(this.height).fill(null).map(() => Array(this.width).fill(null));
        this.score = 0;
        this.level = 1;
        this.lines = 0;
        this.isPaused = false;
        this.isGameOver = false;
        this.gameStarted = false;
        this.dropSpeed = 500;
        this.spawnNextPiece();
        this.updateDisplay();
        this.startBtn.disabled = false;
        this.pauseBtn.disabled = true;
        this.pauseBtn.textContent = 'PAUSE';
        this.render();
    }

    endGame() {
        this.isGameOver = true;
        this.gameStarted = false;
        clearInterval(this.dropTimer);
        this.startBtn.disabled = false;
        this.pauseBtn.disabled = true;
        this.pauseBtn.textContent = 'PAUSE';
        alert(`Game Over!\nFinal Score: ${this.score}\nLevel: ${this.level}\nLines: ${this.lines}`);
        this.render();
    }
}

// Initialize game when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
    new TetrisGame();
});
