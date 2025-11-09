const express = require('express');
const cors = require('cors');
const app = express();

app.use(cors());
app.use(express.json());

// In-memory storage (replace with database in production)
let highScore = 0;

// Get high score
app.get('/api/highscore', (req, res) => {
  res.json({ highScore });
});

// Update high score
app.post('/api/highscore', (req, res) => {
  const { score } = req.body;
  if (score > highScore) {
    highScore = score;
    res.json({ highScore, updated: true });
  } else {
    res.json({ highScore, updated: false });
  }
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
