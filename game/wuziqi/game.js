// 游戏常量
const BOARD_SIZE = 15;
const EMPTY = 0;
const BLACK = 1;
const WHITE = 2;

// 游戏状态
let board = [];
let currentPlayer = WHITE; // 我方先下，使用白棋
let gameOver = false;

// DOM 元素
const boardElement = document.getElementById('board');
const currentPlayerElement = document.getElementById('current-player');
const gameStatusElement = document.getElementById('game-status');
const restartBtn = document.getElementById('restart-btn');

// 初始化游戏
function initGame() {
    // 初始化棋盘数组
    board = [];
    for (let i = 0; i < BOARD_SIZE; i++) {
        board[i] = [];
        for (let j = 0; j < BOARD_SIZE; j++) {
            board[i][j] = EMPTY;
        }
    }
    
    // 重置游戏状态
    currentPlayer = WHITE; // 我方先下，使用白棋
    gameOver = false;
    currentPlayerElement.textContent = '白棋';
    gameStatusElement.textContent = '';
    
    // 渲染棋盘
    renderBoard();
}

// 渲染棋盘
function renderBoard() {
    boardElement.innerHTML = '';
    
    // 根据屏幕尺寸调整单元格大小
    const CELL_SIZE = window.innerWidth <= 768 ? 30 : 40;
    
    for (let i = 0; i < BOARD_SIZE; i++) {
        for (let j = 0; j < BOARD_SIZE; j++) {
            const cell = document.createElement('div');
            cell.classList.add('cell');
            cell.dataset.row = i;
            cell.dataset.col = j;
            
            // 计算交叉点位置
            cell.style.left = `${j * CELL_SIZE}px`;
            cell.style.top = `${i * CELL_SIZE}px`;
            cell.style.width = `${CELL_SIZE}px`;
            cell.style.height = `${CELL_SIZE}px`;
            
            // 添加点击事件
            cell.addEventListener('click', handleCellClick);
            
            // 如果有棋子，渲染棋子
            if (board[i][j] === BLACK) {
                const stone = document.createElement('div');
                stone.classList.add('stone', 'black');
                // 调整棋子大小
                const stoneSize = CELL_SIZE * 0.75;
                stone.style.width = `${stoneSize}px`;
                stone.style.height = `${stoneSize}px`;
                cell.appendChild(stone);
            } else if (board[i][j] === WHITE) {
                const stone = document.createElement('div');
                stone.classList.add('stone', 'white');
                // 调整棋子大小
                const stoneSize = CELL_SIZE * 0.75;
                stone.style.width = `${stoneSize}px`;
                stone.style.height = `${stoneSize}px`;
                cell.appendChild(stone);
            }
            
            boardElement.appendChild(cell);
        }
    }
}

// 监听窗口大小变化，重新渲染棋盘
window.addEventListener('resize', renderBoard);

// 处理单元格点击
function handleCellClick(event) {
    if (gameOver || currentPlayer !== WHITE) return; // 只有我方（白棋）可以点击
    
    const cell = event.target;
    const row = parseInt(cell.dataset.row);
    const col = parseInt(cell.dataset.col);
    
    // 检查是否可以落子
    if (board[row][col] !== EMPTY) return;
    
    // 落子
    board[row][col] = currentPlayer;
    
    // 渲染棋子
    const stone = document.createElement('div');
    stone.classList.add('stone', currentPlayer === BLACK ? 'black' : 'white');
    cell.appendChild(stone);
    
    // 检查胜负
    if (checkWin(row, col, currentPlayer)) {
        gameOver = true;
        const winner = currentPlayer === BLACK ? '黑棋' : '白棋';
        gameStatusElement.textContent = `${winner}获胜！`;
        return;
    }
    
    // 检查平局
    if (checkDraw()) {
        gameOver = true;
        gameStatusElement.textContent = '平局！';
        return;
    }
    
    // 切换玩家
    currentPlayer = BLACK;
    currentPlayerElement.textContent = '黑棋';
    
    // 电脑自动下子
    setTimeout(computerMove, 500);
}

// 电脑下子逻辑
function computerMove() {
    if (gameOver) return;
    
    // 简单的AI逻辑：优先占据天元，然后随机落子
    let move = findBestMove();
    
    if (move) {
        const { row, col } = move;
        board[row][col] = BLACK;
        
        // 渲染棋子
        const cell = document.querySelector(`.cell[data-row="${row}"][data-col="${col}"]`);
        if (cell) {
            const stone = document.createElement('div');
            stone.classList.add('stone', 'black');
            cell.appendChild(stone);
            
            // 检查胜负
            if (checkWin(row, col, BLACK)) {
                gameOver = true;
                gameStatusElement.textContent = '黑棋获胜！';
                return;
            }
            
            // 检查平局
            if (checkDraw()) {
                gameOver = true;
                gameStatusElement.textContent = '平局！';
                return;
            }
            
            // 切换回玩家
            currentPlayer = WHITE;
            currentPlayerElement.textContent = '白棋';
        }
    }
}

// 寻找最佳落子位置
function findBestMove() {
    let bestScore = -Infinity;
    let bestMove = null;
    
    // 遍历所有空位
    for (let i = 0; i < BOARD_SIZE; i++) {
        for (let j = 0; j < BOARD_SIZE; j++) {
            if (board[i][j] === EMPTY) {
                // 计算该位置的分数
                const score = evaluateMove(i, j);
                
                // 如果分数更高，更新最佳移动
                if (score > bestScore) {
                    bestScore = score;
                    bestMove = { row: i, col: j };
                }
            }
        }
    }
    
    return bestMove;
}

// 评估落子位置的分数
function evaluateMove(row, col) {
    let score = 0;
    
    // 检查白棋在各个方向上的威胁和黑棋的进攻机会
    const directions = [
        [0, 1],   // 水平
        [1, 0],   // 垂直
        [1, 1],   // 左上到右下
        [1, -1]   // 右上到左下
    ];
    
    // 为每个方向评估威胁和进攻机会
    for (const [dx, dy] of directions) {
        // 检查白棋在该方向上的连续棋子数
        let whiteCount = 0;
        let whiteEmptyEnds = 0;
        
        // 向正方向检查
        for (let i = 1; i < 5; i++) {
            const newRow = row + i * dx;
            const newCol = col + i * dy;
            
            if (newRow < 0 || newRow >= BOARD_SIZE || newCol < 0 || newCol >= BOARD_SIZE) {
                break;
            }
            
            if (board[newRow][newCol] === WHITE) {
                whiteCount++;
            } else if (board[newRow][newCol] === EMPTY) {
                whiteEmptyEnds++;
                break;
            } else {
                break;
            }
        }
        
        // 向反方向检查
        for (let i = 1; i < 5; i++) {
            const newRow = row - i * dx;
            const newCol = col - i * dy;
            
            if (newRow < 0 || newRow >= BOARD_SIZE || newCol < 0 || newCol >= BOARD_SIZE) {
                break;
            }
            
            if (board[newRow][newCol] === WHITE) {
                whiteCount++;
            } else if (board[newRow][newCol] === EMPTY) {
                whiteEmptyEnds++;
                break;
            } else {
                break;
            }
        }
        
        // 根据白棋的威胁程度加分
        if (whiteCount >= 4) {
            score += 1000; // 阻止白棋五连
        } else if (whiteCount === 3 && whiteEmptyEnds >= 2) {
            score += 500; // 阻止白棋活四
        } else if (whiteCount === 3 && whiteEmptyEnds === 1) {
            score += 200; // 阻止白棋冲四
        } else if (whiteCount === 2 && whiteEmptyEnds >= 2) {
            score += 100; // 阻止白棋活三
        } else if (whiteCount === 2 && whiteEmptyEnds === 1) {
            score += 50; // 阻止白棋冲三
        } else if (whiteCount === 1 && whiteEmptyEnds >= 2) {
            score += 20; // 阻止白棋活二
        }
        
        // 检查黑棋在该方向上的连续棋子数（进攻机会）
        let blackCount = 0;
        let blackEmptyEnds = 0;
        
        // 向正方向检查
        for (let i = 1; i < 5; i++) {
            const newRow = row + i * dx;
            const newCol = col + i * dy;
            
            if (newRow < 0 || newRow >= BOARD_SIZE || newCol < 0 || newCol >= BOARD_SIZE) {
                break;
            }
            
            if (board[newRow][newCol] === BLACK) {
                blackCount++;
            } else if (board[newRow][newCol] === EMPTY) {
                blackEmptyEnds++;
                break;
            } else {
                break;
            }
        }
        
        // 向反方向检查
        for (let i = 1; i < 5; i++) {
            const newRow = row - i * dx;
            const newCol = col - i * dy;
            
            if (newRow < 0 || newRow >= BOARD_SIZE || newCol < 0 || newCol >= BOARD_SIZE) {
                break;
            }
            
            if (board[newRow][newCol] === BLACK) {
                blackCount++;
            } else if (board[newRow][newCol] === EMPTY) {
                blackEmptyEnds++;
                break;
            } else {
                break;
            }
        }
        
        // 根据黑棋的进攻机会加分
        if (blackCount >= 4) {
            score += 1200; // 黑棋五连（最高优先级）
        } else if (blackCount === 3 && blackEmptyEnds >= 2) {
            score += 800; // 黑棋活四
        } else if (blackCount === 3 && blackEmptyEnds === 1) {
            score += 400; // 黑棋冲四
        } else if (blackCount === 2 && blackEmptyEnds >= 2) {
            score += 200; // 黑棋活三
        } else if (blackCount === 2 && blackEmptyEnds === 1) {
            score += 100; // 黑棋冲三
        } else if (blackCount === 1 && blackEmptyEnds >= 2) {
            score += 40; // 黑棋活二
        }
    }
    
    // 优先占据天元位置
    const center = Math.floor(BOARD_SIZE / 2);
    if (row === center && col === center) {
        score += 50;
    }
    
    // 优先占据星位
    const starPositions = [
        { row: 3, col: 3 },
        { row: 3, col: 11 },
        { row: 11, col: 3 },
        { row: 11, col: 11 },
        { row: 7, col: 3 },
        { row: 3, col: 7 },
        { row: 11, col: 7 },
        { row: 7, col: 11 }
    ];
    
    for (const pos of starPositions) {
        if (row === pos.row && col === pos.col) {
            score += 30;
            break;
        }
    }
    
    return score;
}

// 检查胜负
function checkWin(row, col, player) {
    // 检查方向：水平、垂直、左上到右下、右上到左下
    const directions = [
        [0, 1],   // 水平
        [1, 0],   // 垂直
        [1, 1],   // 左上到右下
        [1, -1]   // 右上到左下
    ];
    
    for (const [dx, dy] of directions) {
        let count = 1; // 当前位置已经有一个棋子
        
        // 向正方向检查
        for (let i = 1; i < 5; i++) {
            const newRow = row + i * dx;
            const newCol = col + i * dy;
            
            if (newRow < 0 || newRow >= BOARD_SIZE || newCol < 0 || newCol >= BOARD_SIZE) {
                break;
            }
            
            if (board[newRow][newCol] === player) {
                count++;
            } else {
                break;
            }
        }
        
        // 向反方向检查
        for (let i = 1; i < 5; i++) {
            const newRow = row - i * dx;
            const newCol = col - i * dy;
            
            if (newRow < 0 || newRow >= BOARD_SIZE || newCol < 0 || newCol >= BOARD_SIZE) {
                break;
            }
            
            if (board[newRow][newCol] === player) {
                count++;
            } else {
                break;
            }
        }
        
        // 如果有五个连续的棋子，返回胜利
        if (count >= 5) {
            return true;
        }
    }
    
    return false;
}

// 检查平局
function checkDraw() {
    for (let i = 0; i < BOARD_SIZE; i++) {
        for (let j = 0; j < BOARD_SIZE; j++) {
            if (board[i][j] === EMPTY) {
                return false;
            }
        }
    }
    return true;
}

// 重新开始游戏
restartBtn.addEventListener('click', initGame);

// 初始化游戏
initGame();