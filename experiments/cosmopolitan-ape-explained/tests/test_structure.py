from html.parser import HTMLParser
from pathlib import Path
import re
import unittest

ROOT = Path(__file__).resolve().parents[1]
HTML = (ROOT / "index.html").read_text(encoding="utf-8")


class Structure(HTMLParser):
    def __init__(self):
        super().__init__()
        self.chapters = []
        self.ids = []
        self.hrefs = []
        self.svg_count = 0
        self.svg_desc = 0
        self.figcaptions = 0
        self.in_chapter = False
        self.current = None

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if "id" in a:
            self.ids.append(a["id"])
        if tag == "a" and a.get("href", "").startswith("#"):
            self.hrefs.append(a["href"][1:])
        if tag == "svg":
            self.svg_count += 1
        if tag == "desc":
            self.svg_desc += 1
        if tag == "figcaption":
            self.figcaptions += 1
        if tag == "article" and "chapter" in a.get("class", ""):
            self.chapters.append({"id": a.get("id"), "title": a.get("data-title"), "svg": 0})
            self.current = len(self.chapters) - 1
        elif tag == "svg" and self.current is not None:
            self.chapters[self.current]["svg"] += 1

    def handle_endtag(self, tag):
        if tag == "article":
            self.current = None


class TextbookTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.doc = Structure()
        cls.doc.feed(HTML)

    def test_ten_chapters_each_with_svg_and_caption(self):
        self.assertEqual(len(self.doc.chapters), 10)
        for c in self.doc.chapters:
            self.assertTrue(c["id"] and c["title"], c)
            self.assertGreaterEqual(c["svg"], 1, c)
        self.assertGreaterEqual(self.doc.figcaptions, 10)
        self.assertGreaterEqual(self.doc.svg_desc, 10)

    def test_ids_unique_and_local_links_resolve(self):
        self.assertEqual(len(self.doc.ids), len(set(self.doc.ids)))
        for target in self.doc.hrefs:
            self.assertIn(target, self.doc.ids)

    def test_glossary_defines_every_required_term(self):
        for term_id, word in [
            ("term-kernel", "Kernel"), ("term-syscall", "Syscall"), ("term-libc", "Libc"),
            ("term-linker", "Linker"), ("term-loader", "Loader"), ("term-header", "Header"),
            ("term-segment", "Segment"), ("term-polyglot", "Polyglot"), ("term-bios", "BIOS"),
            ("term-emulator", "Emulator"),
        ]:
            self.assertIn(f'id="{term_id}"', HTML)
            self.assertIn(word, HTML)

    def test_six_labs_exist_with_controls(self):
        for cid in ["lab-format-magic", "lab-polyglot-offset", "lab-assim-step", "lab-syscall-op",
                    "lab-zip-size", "lab-flag", "lab-polyglot-strip"]:
            self.assertIn(f'id="{cid}"', HTML)
        for rid in ["lab-format-result", "lab-polyglot-result", "lab-assim-result",
                    "lab-syscall-result", "lab-zip-result", "lab-flag-result"]:
            self.assertIn(f'id="{rid}"', HTML)

    def test_anchors_on_01_and_labels_later_facts(self):
        self.assertIn("29 January 2021", HTML)
        self.assertIn("196", HTML)
        self.assertIn("post-0.1", HTML)  # current-README facts labelled, not 0.1
        self.assertIn("MZqFpD", HTML)
        self.assertIn("buildFlagExplain", (ROOT / "app.js").read_text(encoding="utf-8"))

    def test_no_external_scripts_or_styles_and_print_css(self):
        self.assertNotIn("http://cdn", HTML.lower())
        self.assertNotIn("https://cdn", HTML.lower())
        css = (ROOT / "styles.css").read_text(encoding="utf-8")
        self.assertIn("@media print", css)
        self.assertIn(".byte-cell", css)
        self.assertTrue((ROOT / "TEXTBOOK.md").exists())
        self.assertTrue((ROOT / "README.md").exists())

    def test_textbook_mirrors_every_chapter_heading_and_key_strings(self):
        textbook = (ROOT / "TEXTBOOK.md").read_text(encoding="utf-8")
        for chapter in self.doc.chapters:
            self.assertIn(f"## {chapter['title']}", textbook)
        for needle in ["MZqFpD", "0x2000004", "ape.lds"]:
            self.assertIn(needle, HTML)
            self.assertIn(needle, textbook)
        self.assertGreater(len(textbook.split()), 3000)


if __name__ == "__main__":
    unittest.main()
