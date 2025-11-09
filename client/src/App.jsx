import { useState, useEffect, useCallback, useRef } from 'react';
import './App.css';

const GRID_SIZE = 20;
const CELL_SIZE = 20;
const INITIAL_SNAKE = [{ x: 10, y: 10 }];
const INITIAL_DIRECTION = { x: 1, y: 0 };
const GAME_SPEED = 150;

function App() {
  const [snake, setSnake] = useState(INITIAL_SNAKE);
  const [food, setFood] = useState({ x: 15, y: 15 });
  const [direction, setDirection] = useState(INITIAL_DIRECTION);
  const [gameOver, setGameOver] = useState(false);
  const [score, setScore] = useState(0);
  const [highScore, setHighScore] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [gameStarted, setGameStarted] = useState(false);

  const directionRef = useRef(direction);
  const eatSoundRef = useRef(null);
  const gameOverSoundRef = useRef(null);

  // Initialize audio
  useEffect(() => {
    // Create eat sound (simple beep)
    const audioContext = new (window.AudioContext || window.webkitAudioContext)();
    
    eatSoundRef.current = () => {
      const oscillator = audioContext.createOscillator();
      const gainNode = audioContext.createGain();
      oscillator.connect(gainNode);
      gainNode.connect(audioContext.destination);
      oscillator.frequency.value = 800;
      oscillator.type = 'sine';
      gainNode.gain.setValueAtTime(0.3, audioContext.currentTime);
      gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.1);
      oscillator.start(audioContext.currentTime);
      oscillator.stop(audioContext.currentTime + 0.1);
    };

    gameOverSoundRef.current = () => {
      const oscillator = audioContext.createOscillator();
      const gainNode = audioContext.createGain();
      oscillator.connect(gainNode);
      gainNode.connect(audioContext.destination);
      oscillator.frequency.value = 200;
      oscillator.type = 'sawtooth';
      gainNode.gain.setValueAtTime(0.3, audioContext.currentTime);
      gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.3);
      oscillator.start(audioContext.currentTime);
      oscillator.stop(audioContext.currentTime + 0.3);
    };
  }, []);

  // Load high score from localStorage and backend
  useEffect(() => {
    const localHighScore = localStorage.getItem('snakeHighScore');
    if (localHighScore) {
      setHighScore(parseInt(localHighScore));
    }

    // Fetch from backend
    fetch('http://localhost:5000/api/highscore')
      .then(res => res.json())
      .then(data => {
        if (data.highScore > (localHighScore || 0)) {
          setHighScore(data.highScore);
          localStorage.setItem('snakeHighScore', data.highScore);
        }
      })
      .catch(err => console.log('Backend not available, using localStorage only'));
  }, []);

  // Generate random food position
  const generateFood = useCallback(() => {
    const newFood = {
      x: Math.floor(Math.random() * GRID_SIZE),
      y: Math.floor(Math.random() * GRID_SIZE)
    };
    return newFood;
  }, []);

  // Check collision
  const checkCollision = useCallback((head) => {
    // Wall collision
    if (head.x < 0 || head.x >= GRID_SIZE || head.y < 0 || head.y >= GRID_SIZE) {
      return true;
    }
    // Self collision
    for (let segment of snake) {
      if (head.x === segment.x && head.y === segment.y) {
        return true;
      }
    }
    return false;
  }, [snake]);

  // Update high score
  const updateHighScore = useCallback((newScore) => {
    if (newScore > highScore) {
      setHighScore(newScore);
      localStorage.setItem('snakeHighScore', newScore);
      
      // Update backend
      fetch('http://localhost:5000/api/highscore', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ score: newScore })
      }).catch(err => console.log('Could not update backend'));
    }
  }, [highScore]);

  // Game loop
  useEffect(() => {
    if (gameOver || isPaused || !gameStarted) return;

    const moveSnake = () => {
      const newSnake = [...snake];
      const head = {
        x: newSnake[0].x + directionRef.current.x,
        y: newSnake[0].y + directionRef.current.y
      };

      if (checkCollision(head)) {
        setGameOver(true);
        if (gameOverSoundRef.current) gameOverSoundRef.current();
        updateHighScore(score);
        return;
      }

      newSnake.unshift(head);

      // Check if food is eaten
      if (head.x === food.x && head.y === food.y) {
        setScore(prev => prev + 10);
        setFood(generateFood());
        if (eatSoundRef.current) eatSoundRef.current();
      } else {
        newSnake.pop();
      }

      setSnake(newSnake);
    };

    const gameInterval = setInterval(moveSnake, GAME_SPEED);
    return () => clearInterval(gameInterval);
  }, [snake, food, gameOver, isPaused, gameStarted, checkCollision, generateFood, score, updateHighScore]);

  // Handle keyboard input
  useEffect(() => {
    const handleKeyPress = (e) => {
      if (!gameStarted && e.key.startsWith('Arrow')) {
        setGameStarted(true);
      }

      if (e.key === ' ') {
        e.preventDefault();
        setIsPaused(prev => !prev);
      }

      const newDirection = { ...directionRef.current };

      switch (e.key) {
        case 'ArrowUp':
          if (directionRef.current.y === 0) {
            newDirection.x = 0;
            newDirection.y = -1;
          }
          break;
        case 'ArrowDown':
          if (directionRef.current.y === 0) {
            newDirection.x = 0;
            newDirection.y = 1;
          }
          break;
        case 'ArrowLeft':
          if (directionRef.current.x === 0) {
            newDirection.x = -1;
            newDirection.y = 0;
          }
          break;
        case 'ArrowRight':
          if (directionRef.current.x === 0) {
            newDirection.x = 1;
            newDirection.y = 0;
          }
          break;
        default:
          break;
      }

      directionRef.current = newDirection;
      setDirection(newDirection);
    };

    window.addEventListener('keydown', handleKeyPress);
    return () => window.removeEventListener('keydown', handleKeyPress);
  }, [gameStarted]);

  // Reset game
  const resetGame = () => {
    setSnake(INITIAL_SNAKE);
    setFood(generateFood());
    setDirection(INITIAL_DIRECTION);
    directionRef.current = INITIAL_DIRECTION;
    setGameOver(false);
    setScore(0);
    setIsPaused(false);
    setGameStarted(false);
  };

  return (
    <div className="App">
      <h1>Snake Game</h1>
      
      <div className="score-board">
        <div className="score">Score: {score}</div>
        <div className="high-score">High Score: {highScore}</div>
      </div>

      <div 
        className="game-board"
        style={{
          width: GRID_SIZE * CELL_SIZE,
          height: GRID_SIZE * CELL_SIZE,
        }}
      >
        {/* Render snake */}
        {snake.map((segment, index) => (
          <div
            key={index}
            className="snake-segment"
            style={{
              left: segment.x * CELL_SIZE,
              top: segment.y * CELL_SIZE,
              width: CELL_SIZE,
              height: CELL_SIZE,
            }}
          />
        ))}

        {/* Render food */}
        <div
          className="food"
          style={{
            left: food.x * CELL_SIZE,
            top: food.y * CELL_SIZE,
            width: CELL_SIZE,
            height: CELL_SIZE,
          }}
        />

        {/* Game Over overlay */}
        {gameOver && (
          <div className="game-over-overlay">
            <div className="game-over-message">
              <h2>Game Over!</h2>
              <p>Final Score: {score}</p>
              <p>High Score: {highScore}</p>
              <button onClick={resetGame}>Play Again</button>
            </div>
          </div>
        )}

        {/* Start screen */}
        {!gameStarted && !gameOver && (
          <div className="start-overlay">
            <p>Press any Arrow key to start</p>
          </div>
        )}

        {/* Pause screen */}
        {isPaused && gameStarted && (
          <div className="pause-overlay">
            <p>Paused</p>
            <p>Press Space to continue</p>
          </div>
        )}
      </div>

      <div className="controls">
        <p>Use Arrow Keys to control the snake</p>
        <p>Press Space to pause/resume</p>
        <button onClick={resetGame}>Restart Game</button>
      </div>
    </div>
  );
}

export default App;
