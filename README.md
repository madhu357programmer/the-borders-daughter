# The Border's Daughter
An interactive story platform with NLP analytics.

## Setup

```bash
pip install -r requirements.txt
python -c "import nltk; nltk.download('punkt')"
python app.py
```

Visit http://localhost:5000

## Deployment on Render

1. Push to GitHub
2. New Web Service → connect repo
3. Build command: `pip install -r requirements.txt`
4. Start command: `gunicorn app:app`
5. Set env var: `SECRET_KEY=your-secret-here`

## Project Structure

```
the-borders-daughter/
├── app.py               # Flask routes + DB logic
├── story/               # Chapter + ending JSON files
│   ├── chapter1–6.json
│   └── endings.json
├── templates/           # Jinja2 HTML templates
│   ├── base.html
│   ├── index.html
│   ├── chapter.html
│   ├── ending.html
│   └── analytics.html
├── static/
│   ├── css/style.css
│   └── js/choices.js    # D3 analytics charts
├── nlp/
│   ├── sentiment.py     # TextBlob polarity per chapter
│   ├── emotions.py      # Lexicon-based emotion detection
│   └── character_graph.py  # NetworkX relationship graph
├── database/app.db      # SQLite (auto-created)
└── requirements.txt
```

## Scores tracked per player

| Score       | Meaning                             |
|-------------|-------------------------------------|
| Patriotism  | How much the player honors duty     |
| Grief       | How deeply the player sits with loss|
| Identity    | How the player shapes Sandhiya's self|

The dominant score at chapter 6 determines which of the 3 endings the player receives.

## Analytics (NLP)
- **Sentiment**: TextBlob polarity score per chapter (-1 to +1)
- **Emotions**: Lexicon-based detection of joy, fear, trust, sadness, anger, pride
- **Character Network**: NetworkX graph of all relationships
- **Endings**: Percentage distribution of which endings players reached
