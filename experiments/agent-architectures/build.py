#!/usr/bin/env python3
"""Build the single page reader (index.html) and printable TEXTBOOK.md from chapters/*.md.

Chapter contract:
- chapters/NN-*.md, numbered consecutively from 00.
- The first file may open with the book title as a single '# Title' line.
- '# Part X — Name' lines group the chapters that follow them.
- The first '## N. Title' line in each file is the chapter heading and gets the anchor #chapter-N.
- Interactive embeds are raw HTML blocks on their own lines (labs, diagrams); <details> bodies
  are rendered as Markdown.
"""
from __future__ import annotations
import argparse
import html
import re
import sys
from pathlib import Path

try:
    import markdown
    from markdown.extensions.toc import slugify
except ImportError as exc:
    raise SystemExit("Install build dependencies: python -m pip install -r requirements-build.txt") from exc

ROOT = Path(__file__).resolve().parent
SOURCES = sorted((ROOT / "chapters").glob("[0-9][0-9]-*.md"))
MAIN_HEADING = re.compile(r"^## (\d+)\. (.+)$")
FENCE = re.compile(r"^\s{0,3}(`{3,}|~{3,})")
LAB_EMBED = re.compile(r'^<div class="lab" data-lab="([a-z0-9-]+)"></div>\s*$')
DIAGRAM_EMBED = re.compile(r'^<figure class="diagram" data-diagram="([a-z0-9-]+)"></figure>\s*$')
DETAILS_OPEN = re.compile(r"^<details(?![^>]*markdown=)([^>]*)>")

LABS = {
    "trace-player": ("Trace player", "Replay one multi hop task under ReAct, Plan and Execute, ReWOO, LLMCompiler, Reflexion and tree search. Inject a failure."),
    "reliability-cost": ("Reliability and cost", "Per step success, retries, verifiers, pass@k versus pass^k, and single agent versus orchestrator cost and latency."),
    "context-budget": ("Context budget", "Thirty turns of context growth against the window, with compaction, tool search, offload, clearing and prompt caching."),
    "arch-picker": ("Architecture picker", "Eight questions about your task produce a ranked shortlist with the main risk of each pick."),
    "injection-sim": ("Injection simulator", "Toggle the lethal trifecta and the defences, and see whether an exfiltration attack succeeds and why."),
    "interview-drill": ("Interview drill", "Ten prompts, a 45 minute phase timer, cues, a saved staff signal checklist and a model outline."),
}
Group = tuple[str, list[tuple[int, str]]]


def lines_outside_fences(text: str):
    """Yield (line, in_fence) so structural markers inside code blocks are ignored."""
    fence = None
    for line in text.splitlines():
        m = FENCE.match(line)
        if m and (fence is None or (m.group(1)[0] == fence[0] and len(m.group(1)) >= len(fence))):
            fence = None if fence else m.group(1)
            yield line, True
        else:
            yield line, fence is not None


def structure(parts: list[str]) -> tuple[str, list[str], list[Group]]:
    """Return (book title, per file bodies with chapter markers, chapter groups)."""
    title = "AI Agent Architectures"
    groups: list[Group] = [("Start here", [])]
    current = groups[0][1]
    seen: list[int] = []
    bodies: list[str] = []
    for index, part in enumerate(parts):
        name = SOURCES[index].name
        chapter_seen = False
        out: list[str] = []
        for line_no, (line, fenced) in enumerate(lines_outside_fences(part)):
            if not fenced and line.startswith("# ") and not line.startswith("# Part "):
                if index == 0 and line_no == 0:
                    title = line[2:].strip()
                    continue
                raise ValueError(f"{name}: unexpected top level heading {line!r} (only '# Part ...' lines allowed)")
            if not fenced and line.startswith("# Part "):
                current = []
                groups.append((line[2:].strip(), current))
            match = None if fenced else MAIN_HEADING.fullmatch(line)
            if match and not chapter_seen:
                number = int(match.group(1))
                if number != len(seen):
                    raise ValueError(f"{name}: expected chapter {len(seen)}, found {number}")
                seen.append(number)
                chapter_seen = True
                current.append((number, match.group(2)))
                out.extend([f"@@CHAPTER-{number}@@", "", line])
            else:
                out.append(line)
        if not chapter_seen:
            raise ValueError(f"{name}: no '## N. Title' chapter heading")
        bodies.append("\n".join(out).strip("\n"))
    if not groups[0][1] or groups[0][1][0][0] != 0:
        raise ValueError("Chapter 0 must come before the first Part line")
    return title, bodies, groups


def used_embeds(parts: list[str]):
    labs: dict[str, int] = {}
    diagrams: set[str] = set()
    for i, part in enumerate(parts):
        for line, fenced in lines_outside_fences(part):
            if fenced:
                continue
            if (m := LAB_EMBED.match(line)):
                labs.setdefault(m.group(1), i)
            elif (m := DIAGRAM_EMBED.match(line)):
                diagrams.add(m.group(1))
    return labs, diagrams


def transform(body: str, fn) -> str:
    """Apply fn(line) to lines outside code fences."""
    return "\n".join(line if fenced else fn(line) for line, fenced in lines_outside_fences(body))


def make_toc(groups: list[Group]) -> str:
    out = ["## Contents", ""]
    for group, chapters in groups:
        out.append(f"**{group}**")
        out.append("")
        out.extend(f"- [{n}. {t}](#chapter-{n})" for n, t in chapters)
        out.append("")
    return "\n".join(out)


def make_nav(groups: list[Group]) -> str:
    entries = []
    for group, chapters in groups:
        links = "\n".join(
            f'<a class="toc-link" href="#chapter-{n}"><span class="toc-num">{n:02d}</span><span>{html.escape(t)}</span></a>'
            for n, t in chapters
        )
        entries.append(f'<div class="toc-group"><p>{html.escape(group)}</p>\n{links}</div>')
    return "\n".join(entries)


def chapter_pager(number: int, flat: list[tuple[int, str]]) -> str:
    prev = f'<a class="prev" href="#chapter-{number - 1}"><span>Previous</span>{html.escape(flat[number - 1][1])}</a>' if number > 0 else "<span></span>"
    nxt = f'<a class="next" href="#chapter-{number + 1}"><span>Next</span>{html.escape(flat[number + 1][1])}</a>' if number + 1 < len(flat) else '<a class="next" href="#page-top"><span>End</span>Back to top</a>'
    return f'<nav class="chapter-pager" aria-label="Chapter navigation">{prev}{nxt}</nav>'


def lab_cards(labs: dict[str, int]) -> str:
    cards = []
    for name, (title, blurb) in LABS.items():
        if name not in labs:
            continue
        cards.append(f'        <a class="lab-card" href="#lab-{name}"><strong>{html.escape(title)}</strong><p>{html.escape(blurb)}</p><span>Chapter {labs[name]}</span></a>')
    return "\n".join(cards)


def make_converter() -> markdown.Markdown:
    return markdown.Markdown(
        extensions=["fenced_code", "tables", "toc", "sane_lists", "md_in_html"],
        extension_configs={"toc": {"slugify": slugify}},
        output_format="html5",
    )


def mark_details(line: str) -> str:
    """Ask Python-Markdown to render Markdown inside <details> bodies."""
    m = DETAILS_OPEN.match(line)
    return f'<details{m.group(1)} markdown="1">' + line[m.end():] if m else line


def render_markdown(md: str) -> str:
    return make_converter().convert(transform(md, mark_details))


def render() -> dict[Path, str]:
    if not SOURCES:
        raise ValueError("No chapter sources found")
    parts = [p.read_text(encoding="utf-8").strip() for p in SOURCES]
    title, bodies, groups = structure(parts)
    flat = [c for _, chapters in groups for c in chapters]
    labs, diagrams = used_embeds(parts)

    # printable Markdown: swap interactive embeds for a one line pointer
    def pointer(line: str) -> str:
        if (m := LAB_EMBED.match(line)):
            return f"> **Interactive lab: {LABS.get(m.group(1), (m.group(1),))[0]}.** Available in the web reader."
        if (m := DIAGRAM_EMBED.match(line)):
            return f"> **Diagram: {m.group(1)}.** Available in the web reader."
        return line
    md_parts = []
    for body in bodies:
        text = transform(body, pointer)
        text = re.sub(r"@@CHAPTER-(\d+)@@", r'<a id="chapter-\1"></a>', text)
        md_parts.append(text)
    textbook = f"# {title}\n\n{make_toc(groups)}\n\n" + "\n\n".join(md_parts) + "\n"

    # web reader
    seen_labs: set[str] = set()

    def web(line: str) -> str:
        if (m := LAB_EMBED.match(line)) and m.group(1) not in seen_labs:
            seen_labs.add(m.group(1))
            return f'<div class="lab" data-lab="{m.group(1)}" id="lab-{m.group(1)}"></div>'
        return line
    web_parts = []
    for number, body in enumerate(bodies):
        text = transform(body, web)
        text = text.replace(f"@@CHAPTER-{number}@@", f'<div id="chapter-{number}"></div>')
        web_parts.append(text + "\n\n" + chapter_pager(number, flat))
    book_html = render_markdown("\n\n".join(web_parts))

    values = {
        "BOOK_TITLE": html.escape(title),
        "BOOK_CONTENT": book_html,
        "CHAPTER_NAV": make_nav(groups),
        "CHAPTER_COUNT": str(len(flat)),
        "LAB_COUNT": str(len(labs)),
        "DIAGRAM_COUNT": str(len(diagrams)),
        "WORD_COUNT": f"{len(' '.join(parts).split()):,}",
        "LAB_CARDS": lab_cards(labs),
    }
    template = (ROOT / "template.html").read_text(encoding="utf-8")
    page = re.sub(r"\{\{([A-Z_]+)\}\}", lambda m: values[m.group(1)], template)  # one pass: chapter text is never rescanned
    return {ROOT / "TEXTBOOK.md": textbook, ROOT / "index.html": page.rstrip() + "\n"}


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--check", action="store_true", help="Fail if generated files are out of date")
    args = parser.parse_args()
    expected = render()
    dirty = [p for p, t in expected.items() if not p.exists() or p.read_text(encoding="utf-8") != t]
    if args.check:
        if dirty:
            print("Out of date: " + ", ".join(str(p.relative_to(ROOT)) for p in dirty), file=sys.stderr)
            return 1
        print("Generated textbook and reader are up to date")
        return 0
    for path, text in expected.items():
        path.write_text(text, encoding="utf-8")
        print(f"Wrote {path.relative_to(ROOT)} ({len(text):,} characters)")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
