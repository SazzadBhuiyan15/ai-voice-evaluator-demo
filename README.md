# AI Voice Evaluator Demo

A polished front end demo that simulates a speech AI evaluation workflow. It lets an evaluator review a sample transcript, score voice quality with a clear rubric, view the result in a chart, save evaluations locally, and export or copy a summary.

This project is built with plain HTML, CSS, and JavaScript. It needs no build step, no backend, and no API key.

## Features

- Upload placeholder with click, keyboard, and drag and drop support
- Record placeholder with timer and animated waveform
- Play preview placeholder with animated waveform state
- Five built in sample transcripts with reference text and model transcript
- Rubric scoring sliders for accuracy, fluency, naturalness, and pronunciation
- Weighted overall score from 0 to 100
- Verdict text that updates with the overall score
- Canvas score chart with radar and bar views
- Evaluator notes field with quick note buttons
- Evaluation history saved to localStorage
- Delete single history items or clear all history
- Copy summary to clipboard
- Export current evaluation and history as JSON
- Responsive layout for desktop and mobile

## Tech Stack

- HTML5
- CSS3
- Vanilla JavaScript
- Canvas API for charts
- localStorage for saved evaluation history
- Clipboard API with a fallback for copying summaries

## Setup

1. Download or clone this project.
2. Open the project folder.
3. Open `index.html` in a modern browser.

That is all. There is nothing to install.

Optional local server:

```bash
python3 -m http.server 8000
```

Then visit `http://localhost:8000` in your browser.

## How It Works

1. Choose a sample transcript from the dropdown, or select an audio file through the upload placeholder.
2. Compare the reference text with the model transcript.
3. Move the rubric sliders to score accuracy, fluency, naturalness, and pronunciation.
4. The app computes a weighted overall score:
   - Accuracy: 35%
   - Fluency: 25%
   - Naturalness: 20%
   - Pronunciation: 20%
5. The score ring, verdict, summary preview, and canvas chart update in real time.
6. Add evaluator notes if needed.
7. Save the evaluation to history, copy the summary, or export JSON.

Saved history stays in the browser through localStorage. Clearing browser site data will remove it.

## Project Structure

```text
ai-voice-evaluator-demo/
  index.html
  style.css
  app.js
  README.md
  LICENSE
  .gitignore
```

## Future Improvements

- Real microphone recording with the MediaRecorder API
- Real audio playback for uploaded files
- Speech to text integration for live transcription
- Automatic word error rate calculation
- Side by side transcript diff highlighting
- Multiple evaluator support and agreement scoring
- Backend storage with user accounts
- CSV export for spreadsheet review
- Accessibility pass with screen reader testing
- Unit tests for scoring and summary generation

## License

MIT License. See [LICENSE](LICENSE) for details.
