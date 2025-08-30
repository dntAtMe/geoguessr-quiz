# Bollards Learning Quiz - Anki Style

An interactive learning resource for memorizing bollards from different countries around the world. This quiz uses spaced repetition algorithms similar to Anki to help you learn and retain knowledge about bollards and their geographical locations.

## Features

### 🎯 Three Learning Modes
- **Learning Mode**: New bollards are shown with answers first for initial learning
- **Review Mode**: Test existing knowledge with bollards you've already seen
- **Mixed Mode**: Balanced combination of new and review bollards (70% review, 30% new)

### 🧠 Spaced Repetition System
- **Again (1 day)**: Difficult bollards appear again tomorrow
- **Hard (3 days)**: Challenging bollards reappear in 3 days
- **Good (7 days)**: Well-known bollards reappear in a week
- **Easy (14 days)**: Easy bollards reappear in two weeks

### 📊 Progress Tracking
- **New**: Count of bollards never seen before
- **Learning**: Bollards currently being learned
- **Mastered**: Bollards you've consistently identified correctly
- **Accuracy**: Your success rate in the current session
- **Progress Bar**: Overall completion progress

### 🔀 Smart Randomization
- **Random Order**: Bollards are presented in random order every session
- **Fresh Experience**: Each time you start a quiz, the order is reshuffled
- **Fair Distribution**: Ensures you see different bollards across sessions

### 🔙 Navigation
- **Back Button**: Easy return to mode selection from any quiz
- **Mode Switching**: Switch between learning modes without losing progress
- **Session Reset**: Starting a new mode resets session statistics

### ⌨️ Keyboard Shortcuts
- **Spacebar**: Show answer / Next question
- **Escape**: Go back to menu (when in quiz)
- **1-4**: Rate difficulty (when rating buttons are visible)

## Setup and Usage

### Prerequisites
- A modern web browser
- Python 3.x (for local server)

### Quick Start
1. Make sure you have both files in the same directory:
   - `bollards_quiz.html`
   - `bollards.json`

2. Start a local web server (required for loading JSON data):
   ```bash
   python -m http.server 8000
   ```

3. Open your browser and navigate to:
   ```
   http://localhost:8000/bollards_quiz.html
   ```

4. Choose your learning mode and start learning!

### Data Format
The quiz uses the `bollards.json` file which contains:
```json
{
  "source_url": "https://geohints.com/meta/bollards",
  "total_entries": 907,
  "bollards": [
    {
      "continent": "Africa",
      "country": "Botswana",
      "maps_url": "https://goo.gl/maps/7ZabTGgqoMtcm73aA",
      "image_url": "https://ocsc00skc0wokcs8kw8g8k84.geohints.com/storage/bollards/bollard_2.jpg"
    }
  ]
}
```

## How It Works

### Learning Algorithm
1. **New Bollards**: First appearance shows the answer automatically after 1 second
2. **Review Schedule**: Based on your performance rating:
   - Poor performance → Shorter intervals
   - Good performance → Longer intervals
3. **Mastery**: After 3+ consecutive correct answers, bollards are marked as "mastered"

### Data Persistence
- All progress is saved in your browser's local storage
- Your learning data persists between sessions
- No account required - everything is stored locally

### Statistics
- **Session Stats**: Track your current session performance
- **Overall Progress**: See how many bollards you've learned
- **Learning Categories**: Monitor distribution across learning stages

## Technical Details

### Technologies Used
- **HTML5**: Modern semantic markup
- **CSS3**: Responsive design with gradients and animations
- **Vanilla JavaScript**: No external dependencies
- **Local Storage**: Browser-based data persistence
- **Fetch API**: JSON data loading

### Browser Compatibility
- Chrome/Edge 60+
- Firefox 55+
- Safari 12+
- Mobile browsers supported

### File Structure
```
├── bollards_quiz.html    # Main quiz application
├── bollards.json         # Bollards dataset
└── README.md            # This file
```

## Learning Tips

1. **Start with Learning Mode** to get familiar with new bollards
2. **Use Mixed Mode** for balanced learning once you have some base knowledge
3. **Be honest with difficulty ratings** - it improves the learning algorithm
4. **Regular practice** is more effective than long sessions
5. **Pay attention to continent information** to build geographical context

## Customization

You can modify the quiz by:
- Adjusting spaced repetition intervals in the `intervals` array
- Changing the mix ratio in mixed mode
- Modifying the visual theme in CSS
- Adding more data fields from the JSON structure

## Troubleshooting

### Common Issues
1. **Images not loading**: Check internet connection, images are hosted externally
2. **JSON not loading**: Make sure to serve via HTTP server, not file:// protocol
3. **Progress not saving**: Check if local storage is enabled in your browser

### Performance
- The quiz loads all 907+ bollards data at startup
- Images are loaded on-demand for better performance
- Local storage keeps track of your progress efficiently

## Contributing

To add new features or modify the learning algorithm:
1. The main logic is in the `<script>` section of `bollards_quiz.html`
2. Spaced repetition algorithm is in the `markBollardAsSeen()` function
3. Quiz selection logic is in `getNextBollard()` function

## License

This educational tool is designed for learning purposes. The bollard images and data are sourced from GeoHints.com.
