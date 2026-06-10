import json, os, re

STORY_DIR = os.path.join(os.path.dirname(__file__), '..', 'story')

EMOTION_LEXICON = {
    'joy':      ['smile', 'laugh', 'happy', 'hope', 'proud', 'celebrate', 'laughter', 'warmth', 'joy', 'alive', 'light', 'festival', 'love'],
    'fear':     ['fear', 'afraid', 'dark', 'cold', 'surrounded', 'captured', 'blind', 'alarm', 'gunfire', 'bullets', 'shaking', 'trembling', 'wrong', 'heavy'],
    'trust':    ['trust', 'friend', 'family', 'love', 'real', 'raised', 'together', 'hug', 'steady', 'protect', 'safe', 'brother', 'father', 'mother'],
    'sadness':  ['grief', 'lost', 'tears', 'cry', 'silent', 'alone', 'death', 'broke', 'broken', 'last', 'breath', 'sorrow', 'miss', 'pain', 'never'],
    'anger':    ['refused', 'reject', 'capture', 'forced', 'fight', 'enemy', 'accused', 'claimed', 'twisted', 'opposed', 'soldiers', 'argued'],
    'pride':    ['proud', 'nation', 'India', 'brave', 'courage', 'sacrifice', 'honour', 'strength', 'duty', 'army', 'stood', 'unbreakable', 'steady']
}

def score_text(text):
    words = re.findall(r'\b\w+\b', text.lower())
    scores = {e: 0 for e in EMOTION_LEXICON}
    for w in words:
        for e, kws in EMOTION_LEXICON.items():
            if w in kws:
                scores[e] += 1
    return scores

def get_emotion_data():
    chapters = []
    totals = {e: 0 for e in EMOTION_LEXICON}
    for i in range(1, 7):
        path = os.path.join(STORY_DIR, f'chapter{i}.json')
        if not os.path.exists(path):
            continue
        with open(path) as f:
            data = json.load(f)
        scores = score_text(data.get('content', ''))
        for e, v in scores.items():
            totals[e] += v
        dominant = max(scores, key=scores.get)
        chapters.append({'chapter': i, 'title': data.get('title', f'Chapter {i}'),
                         'scores': scores, 'dominant': dominant})
    return {'chapters': chapters, 'totals': totals}
