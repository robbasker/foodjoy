import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Dimensions,
  PanResponder,
  TouchableOpacity,
} from 'react-native';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

const PADDLE_WIDTH = 12;
const PADDLE_HEIGHT = 80;
const BALL_SIZE = 14;
const PADDLE_MARGIN = 20;
const AI_SPEED = 3.5;
const INITIAL_BALL_SPEED = 5;
const SPEED_INCREMENT = 0.3;

const initialState = () => ({
  ball: {
    x: SCREEN_WIDTH / 2 - BALL_SIZE / 2,
    y: SCREEN_HEIGHT / 2 - BALL_SIZE / 2,
    vx: INITIAL_BALL_SPEED * (Math.random() > 0.5 ? 1 : -1),
    vy: INITIAL_BALL_SPEED * (Math.random() > 0.5 ? 1 : -1),
  },
  playerY: SCREEN_HEIGHT / 2 - PADDLE_HEIGHT / 2,
  aiY: SCREEN_HEIGHT / 2 - PADDLE_HEIGHT / 2,
  playerScore: 0,
  aiScore: 0,
  running: false,
  gameOver: false,
  winner: null,
});

export default function PongGame() {
  const [state, setState] = useState(initialState());
  const stateRef = useRef(state);
  const loopRef = useRef(null);

  useEffect(() => {
    stateRef.current = state;
  }, [state]);

  const resetBall = useCallback((scorer) => {
    const direction = scorer === 'player' ? -1 : 1;
    return {
      x: SCREEN_WIDTH / 2 - BALL_SIZE / 2,
      y: SCREEN_HEIGHT / 2 - BALL_SIZE / 2,
      vx: INITIAL_BALL_SPEED * direction,
      vy: INITIAL_BALL_SPEED * (Math.random() > 0.5 ? 1 : -1),
    };
  }, []);

  const tick = useCallback(() => {
    setState((prev) => {
      if (!prev.running || prev.gameOver) return prev;

      let { ball, playerY, aiY, playerScore, aiScore } = prev;
      let { x, y, vx, vy } = ball;

      // Move ball
      x += vx;
      y += vy;

      // Bounce off top/bottom
      if (y <= 0) {
        y = 0;
        vy = Math.abs(vy);
      } else if (y + BALL_SIZE >= SCREEN_HEIGHT) {
        y = SCREEN_HEIGHT - BALL_SIZE;
        vy = -Math.abs(vy);
      }

      // AI paddle movement
      const aiCenter = aiY + PADDLE_HEIGHT / 2;
      const ballCenter = y + BALL_SIZE / 2;
      if (aiCenter < ballCenter - 5) {
        aiY = Math.min(aiY + AI_SPEED, SCREEN_HEIGHT - PADDLE_HEIGHT);
      } else if (aiCenter > ballCenter + 5) {
        aiY = Math.max(aiY - AI_SPEED, 0);
      }

      // Player paddle (left side)
      const playerPaddleX = PADDLE_MARGIN;
      const playerPaddleRight = playerPaddleX + PADDLE_WIDTH;

      // AI paddle (right side)
      const aiPaddleX = SCREEN_WIDTH - PADDLE_MARGIN - PADDLE_WIDTH;

      // Collision with player paddle
      if (
        vx < 0 &&
        x <= playerPaddleRight &&
        x >= playerPaddleX &&
        y + BALL_SIZE >= playerY &&
        y <= playerY + PADDLE_HEIGHT
      ) {
        x = playerPaddleRight;
        vx = Math.abs(vx) + SPEED_INCREMENT;
        const hitPos = (y + BALL_SIZE / 2 - playerY) / PADDLE_HEIGHT;
        vy = (hitPos - 0.5) * 10;
      }

      // Collision with AI paddle
      if (
        vx > 0 &&
        x + BALL_SIZE >= aiPaddleX &&
        x + BALL_SIZE <= aiPaddleX + PADDLE_WIDTH + 5 &&
        y + BALL_SIZE >= aiY &&
        y <= aiY + PADDLE_HEIGHT
      ) {
        x = aiPaddleX - BALL_SIZE;
        vx = -(Math.abs(vx) + SPEED_INCREMENT);
        const hitPos = (y + BALL_SIZE / 2 - aiY) / PADDLE_HEIGHT;
        vy = (hitPos - 0.5) * 10;
      }

      // Scoring
      let newPlayerScore = playerScore;
      let newAiScore = aiScore;
      let newBall = { x, y, vx, vy };
      let gameOver = false;
      let winner = null;

      if (x + BALL_SIZE < 0) {
        newAiScore += 1;
        if (newAiScore >= 7) {
          gameOver = true;
          winner = 'AI';
        } else {
          newBall = resetBall('ai');
        }
      } else if (x > SCREEN_WIDTH) {
        newPlayerScore += 1;
        if (newPlayerScore >= 7) {
          gameOver = true;
          winner = 'Player';
        } else {
          newBall = resetBall('player');
        }
      }

      return {
        ...prev,
        ball: newBall,
        playerY,
        aiY,
        playerScore: newPlayerScore,
        aiScore: newAiScore,
        gameOver,
        winner,
        running: !gameOver,
      };
    });
  }, [resetBall]);

  useEffect(() => {
    if (state.running) {
      loopRef.current = setInterval(tick, 16);
    } else {
      clearInterval(loopRef.current);
    }
    return () => clearInterval(loopRef.current);
  }, [state.running, tick]);

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderMove: (_, gestureState) => {
        setState((prev) => {
          const newY = Math.max(
            0,
            Math.min(
              gestureState.moveY - PADDLE_HEIGHT / 2,
              SCREEN_HEIGHT - PADDLE_HEIGHT
            )
          );
          return { ...prev, playerY: newY };
        });
      },
    })
  ).current;

  const startGame = () => {
    setState({ ...initialState(), running: true });
  };

  const { ball, playerY, aiY, playerScore, aiScore, running, gameOver, winner } = state;

  return (
    <View style={styles.container} {...panResponder.panHandlers}>
      {/* Score */}
      <View style={styles.scoreContainer}>
        <Text style={styles.scoreText}>{playerScore}</Text>
        <Text style={styles.divider}>|</Text>
        <Text style={styles.scoreText}>{aiScore}</Text>
      </View>

      {/* Labels */}
      <Text style={styles.labelLeft}>YOU</Text>
      <Text style={styles.labelRight}>AI</Text>

      {/* Center line */}
      {Array.from({ length: 15 }).map((_, i) => (
        <View
          key={i}
          style={[
            styles.dashLine,
            { top: i * (SCREEN_HEIGHT / 15) + SCREEN_HEIGHT / 30 },
          ]}
        />
      ))}

      {/* Player paddle (left) */}
      <View
        style={[
          styles.paddle,
          {
            left: PADDLE_MARGIN,
            top: playerY,
          },
        ]}
      />

      {/* AI paddle (right) */}
      <View
        style={[
          styles.paddle,
          {
            right: PADDLE_MARGIN,
            top: aiY,
          },
        ]}
      />

      {/* Ball */}
      <View
        style={[
          styles.ball,
          {
            left: ball.x,
            top: ball.y,
          },
        ]}
      />

      {/* Overlay */}
      {!running && (
        <View style={styles.overlay}>
          {gameOver ? (
            <>
              <Text style={styles.overlayTitle}>
                {winner === 'Player' ? 'You Win!' : 'AI Wins!'}
              </Text>
              <Text style={styles.overlayScore}>
                {playerScore} - {aiScore}
              </Text>
            </>
          ) : (
            <Text style={styles.overlayTitle}>PONG</Text>
          )}
          <TouchableOpacity style={styles.startButton} onPress={startGame}>
            <Text style={styles.startButtonText}>
              {gameOver ? 'Play Again' : 'Start Game'}
            </Text>
          </TouchableOpacity>
          {!gameOver && (
            <Text style={styles.instructions}>
              Drag anywhere to move your paddle{'\n'}First to 7 points wins
            </Text>
          )}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
  },
  scoreContainer: {
    position: 'absolute',
    top: 50,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 10,
  },
  scoreText: {
    color: '#fff',
    fontSize: 48,
    fontWeight: 'bold',
    width: 80,
    textAlign: 'center',
    fontFamily: 'monospace',
  },
  divider: {
    color: '#555',
    fontSize: 48,
    fontWeight: 'bold',
  },
  labelLeft: {
    position: 'absolute',
    top: 110,
    left: PADDLE_MARGIN + PADDLE_WIDTH + 10,
    color: '#555',
    fontSize: 12,
    fontFamily: 'monospace',
    letterSpacing: 2,
  },
  labelRight: {
    position: 'absolute',
    top: 110,
    right: PADDLE_MARGIN + PADDLE_WIDTH + 10,
    color: '#555',
    fontSize: 12,
    fontFamily: 'monospace',
    letterSpacing: 2,
  },
  dashLine: {
    position: 'absolute',
    left: SCREEN_WIDTH / 2 - 2,
    width: 4,
    height: SCREEN_HEIGHT / 22,
    backgroundColor: '#333',
    borderRadius: 2,
  },
  paddle: {
    position: 'absolute',
    width: PADDLE_WIDTH,
    height: PADDLE_HEIGHT,
    backgroundColor: '#fff',
    borderRadius: 6,
  },
  ball: {
    position: 'absolute',
    width: BALL_SIZE,
    height: BALL_SIZE,
    backgroundColor: '#fff',
    borderRadius: BALL_SIZE / 2,
  },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.75)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  overlayTitle: {
    color: '#fff',
    fontSize: 52,
    fontWeight: 'bold',
    fontFamily: 'monospace',
    letterSpacing: 6,
    marginBottom: 10,
  },
  overlayScore: {
    color: '#aaa',
    fontSize: 28,
    fontFamily: 'monospace',
    marginBottom: 30,
  },
  startButton: {
    borderWidth: 2,
    borderColor: '#fff',
    paddingHorizontal: 40,
    paddingVertical: 14,
    borderRadius: 4,
    marginBottom: 24,
  },
  startButtonText: {
    color: '#fff',
    fontSize: 20,
    fontFamily: 'monospace',
    letterSpacing: 2,
  },
  instructions: {
    color: '#666',
    fontSize: 13,
    fontFamily: 'monospace',
    textAlign: 'center',
    lineHeight: 22,
  },
});
