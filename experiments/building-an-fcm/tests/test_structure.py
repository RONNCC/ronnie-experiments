from html.parser import HTMLParser
from pathlib import Path
import unittest

ROOT = Path(__file__).resolve().parents[1]
HTML = (ROOT / "index.html").read_text(encoding="utf-8")


class Structure(HTMLParser):
    def __init__(self):
        super().__init__()
        self.ids = []
        self.links = []
        self.chapters = []
        self.current = None
        self.svg_depth = 0
        self.svg_titles = 0
        self.svg_descs = 0

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if "id" in attrs:
            self.ids.append(attrs["id"])
        if tag == "a" and attrs.get("href", "").startswith("#"):
            self.links.append(attrs["href"][1:])
        if tag == "article" and "chapter" in attrs.get("class", "").split():
            self.current = {"id": attrs.get("id"), "figures": 0, "captions": 0, "title": attrs.get("data-title"), "unlabelled": 0}
            self.chapters.append(self.current)
        if tag == "svg":
            self.svg_depth += 1
            if self.current is not None:
                self.current["figures"] += 1
                if not attrs.get("aria-labelledby"):
                    self.current["unlabelled"] += 1
        if self.svg_depth and tag == "title":
            self.svg_titles += 1
        if self.svg_depth and tag == "desc":
            self.svg_descs += 1
        if tag == "figcaption" and self.current is not None:
            self.current["captions"] += 1

    def handle_endtag(self, tag):
        if tag == "svg":
            self.svg_depth -= 1
        if tag == "article":
            self.current = None


class TextbookTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.doc = Structure()
        cls.doc.feed(HTML)

    def test_thirteen_chapters_each_with_svg_and_caption(self):
        self.assertEqual(len(self.doc.chapters), 13)
        self.assertEqual(len({c["id"] for c in self.doc.chapters}), 13)
        for c in self.doc.chapters:
            with self.subTest(chapter=c["id"]):
                self.assertTrue(c["title"])
                self.assertGreaterEqual(c["figures"], 1)
                self.assertGreaterEqual(c["captions"], 1)
                self.assertEqual(c["unlabelled"], 0)

    def test_links_resolve_and_ids_unique(self):
        self.assertEqual(len(self.doc.ids), len(set(self.doc.ids)))
        self.assertEqual(sorted(set(self.doc.links) - set(self.doc.ids)), [])
        for t in ["c00-map", "c12-economics", "glossary", "sources"]:
            self.assertIn(t, self.doc.ids)

    def test_four_labs_present(self):
        for cid in ["seg-credits", "seg-result", "anc-risk", "anc-result", "col-side", "col-result", "fee-price", "fee-result"]:
            self.assertIn(f'id="{cid}"', HTML)
        self.assertIn('aria-live="polite"', HTML)

    def test_glossary_at_least_40_terms(self):
        self.assertGreaterEqual(sum(1 for i in self.doc.ids if i.startswith("term-")), 40)

    def test_unverified_claims_stay_labeled(self):
        low = HTML.lower()
        self.assertIn("unverified", low)
        self.assertIn("not ledgerx", low)
        self.assertIn("not polymarket", low)
        self.assertIn("illustrative", low)

    def test_print_css_and_mobile_scroll(self):
        css = (ROOT / "styles.css").read_text(encoding="utf-8")
        self.assertIn("@media print", css)
        self.assertIn(".chapter-svg-scroll{max-width:100%;overflow-x:auto", css)
        self.assertNotIn("width:100vw", css)

    def test_no_external_frameworks(self):
        self.assertNotIn("https://cdn.", HTML)
        self.assertNotIn("tailwind", HTML.lower())

    def test_textbook_md_exists_with_chapters(self):
        md = (ROOT / "TEXTBOOK.md").read_text(encoding="utf-8")
        self.assertGreater(len(md), 20000)
        self.assertIn("Segregation", md)


if __name__ == "__main__":
    unittest.main()
