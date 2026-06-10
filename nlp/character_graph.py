import networkx as nx

CHARACTERS = ['Sandhiya', 'Shiva Malhotra', 'Raasya', 'Col. Shreya Shergill', 'Capt. Vinay Shergill', 'Pakistan Officials', 'Indian Army']

RELATIONS = [
    ('Sandhiya', 'Shiva Malhotra',         {'relation': 'godfather / raised her',    'weight': 5}),
    ('Sandhiya', 'Raasya',                 {'relation': 'godmother / raised her',    'weight': 5}),
    ('Sandhiya', 'Col. Shreya Shergill',   {'relation': 'biological mother',         'weight': 5}),
    ('Sandhiya', 'Capt. Vinay Shergill',   {'relation': 'biological father',         'weight': 5}),
    ('Sandhiya', 'Indian Army',            {'relation': 'grew up within',            'weight': 4}),
    ('Sandhiya', 'Pakistan Officials',     {'relation': 'contested her identity',    'weight': 2}),
    ('Col. Shreya Shergill', 'Capt. Vinay Shergill', {'relation': 'husband and wife', 'weight': 5}),
    ('Col. Shreya Shergill', 'Shiva Malhotra', {'relation': 'closest friend',        'weight': 4}),
    ('Capt. Vinay Shergill', 'Shiva Malhotra', {'relation': 'closest friend',        'weight': 4}),
    ('Col. Shreya Shergill', 'Indian Army',    {'relation': 'served and died for',   'weight': 4}),
    ('Capt. Vinay Shergill', 'Indian Army',    {'relation': 'served and died for',   'weight': 4}),
    ('Shiva Malhotra', 'Raasya',               {'relation': 'husband and wife',      'weight': 5}),
    ('Indian Army',  'Pakistan Officials',     {'relation': 'conflict and diplomacy', 'weight': 2}),
]

POSITIONS = {
    'Sandhiya':               [0.0,  0.0],
    'Shiva Malhotra':         [-1.4, 0.6],
    'Raasya':                 [-1.4, -0.6],
    'Col. Shreya Shergill':   [1.1,  1.0],
    'Capt. Vinay Shergill':   [1.1, -1.0],
    'Indian Army':            [-0.2, 1.5],
    'Pakistan Officials':     [0.2, -1.6],
}

def get_graph_data():
    G = nx.Graph()
    for c in CHARACTERS:
        G.add_node(c)
    for u, v, attrs in RELATIONS:
        G.add_edge(u, v, **attrs)
    degree = dict(G.degree())
    nodes = [{'id': c, 'degree': degree[c], 'pos': POSITIONS.get(c, [0, 0])} for c in CHARACTERS]
    edges = [{'source': u, 'target': v,
              'relation': d.get('relation', ''),
              'weight': d.get('weight', 1)} for u, v, d in G.edges(data=True)]
    return {'nodes': nodes, 'edges': edges}
