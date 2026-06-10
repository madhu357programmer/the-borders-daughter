import json, os
from textblob import TextBlob

STORY_DIR = os.path.join(os.path.dirname(__file__), '..', 'story')

def get_sentiment_data():
    results = []
    for i in range(1, 7):
        path = os.path.join(STORY_DIR, f'chapter{i}.json')
        if not os.path.exists(path):
            continue
        with open(path) as f:
            data = json.load(f)
        blob = TextBlob(data.get('content', ''))
        s = round(blob.sentiment.polarity, 3)
        results.append({
            'chapter': i,
            'title': data.get('title', f'Chapter {i}'),
            'sentiment': s,
            'label': 'Positive' if s > 0.05 else ('Negative' if s < -0.05 else 'Neutral')
        })
    return results
