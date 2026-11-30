"""Checks for the generated static reader and the chapter contract."""
from __future__ import annotations
import re
import sys
import unittest
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import unquote, urlsplit

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
import build  # noqa: E402

LABS = {"trace-player", "reliability-cost", "context-budget", "arch-picker", "injection-sim", "interview-drill"}
DIAGRAMS = {
    "agent-loop", "augmented-llm", "react", "plan-execute", "rewoo", "llmcompiler", "reflexion", "tree-search", "codeact",
    "chaining", "routing", "parallelization", "orchestrator-workers", "evaluator-optimizer", "supervisor", "hierarchical",
    "swarm-handoff", "blackboard", "debate", "memory-tiers", "context-window", "rag-vs-agentic-search", "mcp", "a2a",
    "durable-runtime", "hitl-approval", "eval-ladder", "lethal-trifecta", "dual-llm", "camel", "reference-architecture",
}
PARTS = {1: "Part I — Foundations", 2: "Part II — Architectures", 5: "Part III — Making it real", 10: "Part IV — Proof and practice"}
SOURCES = sorted((ROOT / "chapters").glob("[0-9][0-9]-*.md"))


class CollectHTML(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.ids, self.hrefs, self.assets, self.labs, self.diagrams = [], [], [], [], []
    def handle_starttag(self, tag, attrs):
        d = dict(attrs)
        if d.get("id"): self.ids.append(d["id"])
        if tag == "a" and d.get("href"): self.hrefs.append(d["href"])
        if tag in {"link", "script"} and (d.get("href") or d.get("src")): self.assets.append(d.get("href") or d.get("src"))
        if d.get("data-lab"): self.labs.append(d["data-lab"])
        if d.get("data-diagram"): self.diagrams.append(d["data-diagram"])


class BookTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.site = (ROOT / "index.html").read_text(encoding="utf-8")
        cls.book = (ROOT / "TEXTBOOK.md").read_text(encoding="utf-8")
        cls.parser = CollectHTML(); cls.parser.feed(cls.site)

    def test_generated_files_sync(self):
        for path, text in build.render().items():
            self.assertEqual(path.read_text(encoding="utf-8"), text, f"{path.name} out of date: run build.py")

    def test_chapter_files_numbered_and_headed(self):
        self.assertGreaterEqual(len(SOURCES), 14)
        for i, path in enumerate(SOURCES):
            self.assertTrue(path.name.startswith(f"{i:02d}-"), path.name)
            headings = [l for l, fenced in build.lines_outside_fences(path.read_text(encoding="utf-8")) if not fenced and build.MAIN_HEADING.fullmatch(l)]
            self.assertTrue(headings and headings[0].startswith(f"## {i}. "), f"{path.name}: first chapter heading is {headings[:1]}")

    def test_chapters_and_parts_in_page(self):
        nums = [int(n) for n in re.findall(r'<div id="chapter-(\d+)"></div>', self.site)]
        self.assertEqual(nums, list(range(len(SOURCES))))
        toc = self.site[self.site.index('id="chapter-nav"'):self.site.index('<article')]
        last = -1
        for number, label in PARTS.items():
            pos = toc.find(label)
            self.assertGreater(pos, last, label)
            last = pos
            self.assertIn(f'href="#chapter-{number}"', toc[pos:])
        for n in range(len(SOURCES)):
            self.assertIn(f'href="#chapter-{n}"', toc)
        self.assertNotIn("@@CHAPTER", self.site)
        self.assertNotIn("@@CHAPTER", self.book)

    def test_embeds_are_known_and_all_labs_used(self):
        used_labs, used_diagrams = set(), set()
        for path in SOURCES:
            for line, fenced in build.lines_outside_fences(path.read_text(encoding="utf-8")):
                if fenced: continue
                if 'data-lab=' in line:
                    m = build.LAB_EMBED.match(line); self.assertIsNotNone(m, f"{path.name}: malformed lab embed {line!r}")
                    self.assertIn(m.group(1), LABS, f"{path.name}: {m.group(1)}"); used_labs.add(m.group(1))
                if 'data-diagram=' in line:
                    m = build.DIAGRAM_EMBED.match(line); self.assertIsNotNone(m, f"{path.name}: malformed diagram embed {line!r}")
                    self.assertIn(m.group(1), DIAGRAMS, f"{path.name}: {m.group(1)}"); used_diagrams.add(m.group(1))
        self.assertEqual(used_labs, LABS, "every lab must be embedded somewhere")
        self.assertEqual(set(self.parser.labs), LABS)
        self.assertTrue(set(self.parser.diagrams) <= DIAGRAMS)
        mjs = (ROOT / "diagrams.mjs").read_text(encoding="utf-8")
        for name in used_diagrams:
            self.assertIn(f'S["{name}"]', mjs, f"diagrams.mjs has no diagram {name}")

    def test_anchors_and_local_files(self):
        ids = set(self.parser.ids)
        self.assertEqual(len(ids), len(self.parser.ids), "duplicate ids: " + ", ".join(sorted({i for i in self.parser.ids if self.parser.ids.count(i) > 1})))
        for href in self.parser.hrefs:
            if href.startswith("#"):
                self.assertIn(unquote(href[1:]), ids, href)
        boundary = ROOT.parent.parent.resolve()
        for url in self.parser.hrefs + self.parser.assets:
            parsed = urlsplit(url)
            if url.startswith("#") or parsed.scheme or parsed.netloc: continue
            target = (ROOT / unquote(parsed.path)).resolve()
            self.assertTrue(target.is_relative_to(boundary), url)
            self.assertTrue(target.is_file() or (target.is_dir() and (target / "index.html").is_file()), url)

    def test_no_external_assets_or_network_calls(self):
        for url in self.parser.assets:
            self.assertFalse(urlsplit(url).scheme or url.startswith("//"), f"external asset {url}")
        self.assertIn('src="app.mjs"', self.site)
        self.assertIn('src="diagrams.mjs"', self.site)
        css = (ROOT / "styles.css").read_text(encoding="utf-8")
        self.assertNotRegex(css, r"@import|url\(\s*['\"]?https?:")
        for name in ["app.mjs", "logic.mjs", "drill-data.mjs", "diagrams.mjs"]:
            src = (ROOT / name).read_text(encoding="utf-8").replace("http://www.w3.org/2000/svg", "")  # SVG namespace is not a request
            for bad in ["fetch(", "XMLHttpRequest", "WebSocket", "sendBeacon", "import(", "https://", "http://"]:
                self.assertNotIn(bad, src, f"{name} contains {bad}")

    def test_details_bodies_render_markdown(self):
        body = "<details>\n<summary>Q: see chapter 2?</summary>\n\nRead [Chapter 2](#chapter-2), **bold** and `code`.\n\n- item\n</details>\n"
        out = build.render_markdown(body)
        self.assertIn('<a href="#chapter-2">Chapter 2</a>', out)
        self.assertIn("<strong>bold</strong>", out); self.assertIn("<code>code</code>", out); self.assertIn("<li>item</li>", out)
        self.assertIn("<summary>Q: see chapter 2?</summary>", out)
        self.assertNotIn("markdown=", out)
        one = build.render_markdown("<details><summary>Q</summary>\n\nA [link](#x)\n</details>\n")
        self.assertIn('<a href="#x">link</a>', one)

    def test_details_in_code_fences_are_untouched(self):
        out = build.render_markdown("```html\n<details>\n<summary>x</summary>\n</details>\n```\n")
        self.assertIn("&lt;details&gt;", out)
        self.assertNotIn("markdown=", out)

    def test_markdown_in_real_details(self):
        self.assertGreater(self.site.count("<details"), 20)
        self.assertNotIn("**", re.sub(r"<pre.*?</pre>|<code>.*?</code>", "", re.search(r"<details.*?</details>", self.site, re.S).group(0), flags=re.S))

    def test_heading_ids_and_chapter_anchors(self):
        self.assertRegex(self.site, r'<h3 id="[a-z0-9-]+">')
        self.assertIn('<a id="chapter-0"></a>', self.book)
        self.assertNotIn('data-lab="', self.book)

    def test_embeds_inside_fences_are_ignored(self):
        text = "```\n## 9. Not a chapter\n# Not a title\n```\n"
        self.assertTrue(all(fenced for line, fenced in build.lines_outside_fences(text) if line.startswith(("##", "#"))))

    def test_template_values_filled_once(self):
        self.assertNotRegex(self.site.split('<article')[0], r"\{\{[A-Z_]+\}\}")
        self.assertIn('id="book-search"', self.site)
        self.assertIn('id="chapter-nav"', self.site)
        self.assertEqual(len(re.findall(r'class="lab-card"', self.site)), len(LABS))


if __name__ == "__main__":
    unittest.main()
