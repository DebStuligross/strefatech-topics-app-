import json, re
from html.parser import HTMLParser

# Load all three batches with explicit UTF-8
all_posts = []
for offset in [0, 50, 100]:
    with open(f'C:/Users/dasad/Projects/strefatech-topics-app/st_offset{offset}.json', encoding='utf-8') as f:
        posts = json.load(f)
    all_posts.extend(posts)

def get_issue_num(title):
    m = re.match(r'^(\d+)\s*[|\-]', title)
    if m:
        return int(m.group(1))
    return None

target_posts = {}
for p in all_posts:
    n = get_issue_num(p['title'])
    if n and 81 <= n <= 148:
        target_posts[n] = p

# Strip HTML to get text
class MLStripper(HTMLParser):
    def __init__(self):
        super().__init__()
        self.reset()
        self.fed = []
    def handle_data(self, d):
        self.fed.append(d)
    def get_data(self):
        return ' '.join(self.fed)

def strip_tags(html):
    s = MLStripper()
    s.feed(html)
    return s.get_data()

# App definitions: (canonical_name, [regex_patterns])
apps = [
    ('Adobe Express', [r'adobe\s+express']),
    ('Adobe Firefly', [r'adobe\s+firefly']),
    ('Airgram', [r'\bairgram\b']),
    ('Airtable', [r'\bairtable\b']),
    ('Alexa', [r'\balexa\b']),
    ('Articulate 360', [r'articulate\s+360', r'\barticulate\b']),
    ('Asana', [r'\basana\b']),
    ('Ask Maps', [r'\bask\s+maps\b']),
    ('Beautiful.AI', [r'beautiful\.?ai', r'beautiful\s+ai']),
    ('Beehiiv', [r'\bbeehiiv\b']),
    ('Bing', [r'\bbing\b']),
    ('Bloomerang', [r'\bbloomerang\b']),
    ('Bubble', [r'\bbubble\b']),
    ('Calendly', [r'\bcalendly\b']),
    ('Candid', [r'\bcandid\b']),
    ('Canva', [r'\bcanva\b']),
    ('Catchafire', [r'\bcatchafire\b']),
    ('Character.AI', [r'character\.?ai', r'character\s+ai']),
    ('ChatGPT', [r'\bchatgpt\b', r'\bgpt-4\b', r'\bgpt-4o\b', r'\bgpt-3\.5\b', r'\bgpt\s+4\b', r'\bgpt4\b']),
    ('Claude', [r'\bclaude\s+3\b', r'\bclaude\s+opus\b', r'\bclaude\s+sonnet\b', r'\bclaude\s+haiku\b', r"anthropic.s\s+claude\b", r'\bclaude\b']),
    ('Cohere', [r'\bcohere\b']),
    ('Comet', [r'\bperplexity\s+comet\b', r'\bcomet\b']),
    ('Constant Contact', [r'constant\s+contact']),
    ('Copilot', [r'microsoft\s+copilot', r'github\s+copilot', r'\bcopilot\b']),
    ('Cursor', [r'\bcursor\b']),
    ('D-ID', [r'\bd-id\b', r'\bd\.id\b']),
    ('DALL-E', [r'dall-?[e\xb7]', r'\bdalle\b']),
    ('DeepSeek', [r'\bdeepseek\b', r'deep\s+seek']),
    ('Descript', [r'\bdescript\b']),
    ('Dify', [r'\bdify\b']),
    ('Dropbox', [r'\bdropbox\b']),
    ('ElevenLabs', [r'eleven\s*labs', r'\belevenlab']),
    ('Elicit', [r'\belicit\b']),
    ('Evernote', [r'\bevernote\b']),
    ('Fathom', [r'\bfathom\b']),
    ('Figma', [r'\bfigma\b']),
    ('Fireflies.ai', [r'fireflies\.ai', r'\bfireflies\b']),
    ('Flux', [r'\bflux\b']),
    ('Gamma', [r'\bgamma\b']),
    ('Gemini', [r'\bgemini\b', r'\bgoogle\s+gemini\b', r'\bbard\b']),
    ('GitHub', [r'\bgithub\b']),
    ('Google AI Studio', [r'google\s+ai\s+studio']),
    ('Google Maps', [r'google\s+maps']),
    ('Google Search', [r'google\s+search']),
    ('Google Translate', [r'google\s+translate']),
    ('Google Workspace', [r'google\s+workspace', r'google\s+docs', r'google\s+sheets', r'google\s+slides', r'google\s+drive', r'google\s+forms', r'google\s+meet', r'\bgmail\b']),
    ('Grain', [r'\bgrain\b']),
    ('Grammarly', [r'\bgrammarly\b']),
    ('Grantable', [r'\bgrantable\b']),
    ('Grok', [r'\bgrok\b']),
    ('Guidde', [r'\bguidde\b']),
    ('HeyGen', [r'\bheygen\b']),
    ('HubSpot', [r'\bhubspot\b']),
    ('Hugging Face', [r'hugging\s+face']),
    ('Ideogram', [r'\bideogram\b']),
    ('Jasper', [r'\bjasper\b']),
    ('Kayak', [r'\bkayak\b']),
    ('Kling', [r'\bkling\b']),
    ('Krea.ai', [r'krea\.?ai', r'\bkrea\b']),
    ('Le Chat', [r'\ble\s+chat\b']),
    ('Leonardo.AI', [r'leonardo\.?ai', r'leonardo\s+ai']),
    ('Linear', [r'\blinear\b']),
    ('Loom', [r'\bloom\b']),
    ('Lucidchart', [r'\blucidchart\b']),
    ('Mailchimp', [r'\bmailchimp\b']),
    ('Make', [r'\bmake\.com\b']),
    ('MeetGeek', [r'\bmeetgeek\b']),
    ('Meta AI', [r'meta\s+ai', r'\bllama\b']),
    ('Microsoft 365', [r'microsoft\s+365', r'microsoft\s+office', r'\bword\b', r'\bexcel\b', r'\bpowerpoint\b', r'\boutlook\b']),
    ('Microsoft Image Creator', [r'microsoft\s+image\s+creator']),
    ('Microsoft Teams', [r'microsoft\s+teams', r'\bms\s+teams\b']),
    ('Midjourney', [r'\bmidjourney\b']),
    ('Monday.com', [r'monday\.com', r'\bmonday\b']),
    ('NotebookLM', [r'notebooklm', r'notebook\s+lm']),
    ('Notion', [r'\bnotion\b']),
    ('Notta', [r'\bnotta\b']),
    ('OpenClaw', [r'\bopenclaw\b']),
    ('Otter.ai', [r'otter\.ai', r'\botter\s+ai\b', r'\botter\b']),
    ('Perplexity', [r'\bperplexity\b']),
    ('Photoshop', [r'\bphotoshop\b']),
    ('Pi', [r'\bpi\b']),
    ('Pitch', [r'\bpitch\b']),
    ('Replit', [r'\breplit\b']),
    ('Rewatch', [r'\brewatch\b']),
    ('Rewind', [r'\brewind\b']),
    ('Runway', [r'\brunway\b']),
    ('Salesforce', [r'\bsalesforce\b']),
    ('Screencastify', [r'\bscreencastify\b']),
    ('SharePoint', [r'\bsharepoint\b']),
    ('Siri', [r'\bsiri\b']),
    ('Slack', [r'\bslack\b']),
    ('Sora', [r'\bsora\b']),
    ('Stable Diffusion', [r'stable\s+diffusion', r'stability\s+ai']),
    ('Substack', [r'\bsubstack\b']),
    ('Suno', [r'\bsuno\b']),
    ('SurveyMonkey', [r'\bsurveymonkey\b', r'survey\s+monkey']),
    ('Tally', [r'\btally\b']),
    ('Tana', [r'\btana\b']),
    ('TechSoup', [r'\btechsoup\b']),
    ('Toggl', [r'\btoggl\b']),
    ('Tome', [r'\btome\b']),
    ('Trello', [r'\btrello\b']),
    ('Typeform', [r'\btypeform\b']),
    ('Unsplash', [r'\bunsplash\b']),
    ('Whimsical', [r'\bwhimsical\b']),
    ('WordPress', [r'\bwordpress\b']),
    ('You.com', [r'you\.com']),
    ('Zapier', [r'\bzapier\b']),
    ('Zoom', [r'\bzoom\b']),
]

# Compile patterns
compiled = []
for name, patterns in apps:
    compiled_pats = [re.compile(p, re.IGNORECASE) for p in patterns]
    compiled.append((name, compiled_pats))

results = {}  # issue_num -> set of app names

for n in sorted(target_posts.keys()):
    p = target_posts[n]
    html = p.get('body_html', '') or ''
    text = strip_tags(html)
    # Also include title
    text = p['title'] + ' ' + text

    found_apps = set()
    for app_name, pats in compiled:
        for pat in pats:
            if pat.search(text):
                found_apps.add(app_name)
                break

    results[n] = found_apps

# Print results for review
for n in sorted(results.keys()):
    apps_found = sorted(results[n])
    print(f"{n}: {', '.join(apps_found) if apps_found else '(none)'}")
