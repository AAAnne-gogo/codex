#!/usr/bin/env python3

"""
Fetch Cursor updates from the changelog, blog, and official X account.

The script keeps a small "seen ids" state so a scheduled workflow can report
only newly discovered entries across runs.
"""

from __future__ import annotations

import argparse
import hashlib
import json
import re
import sys
from dataclasses import asdict, dataclass
from datetime import UTC, datetime
from email.utils import parsedate_to_datetime
from html import unescape
from html.parser import HTMLParser
from pathlib import Path
from typing import Any
from urllib.error import HTTPError, URLError
from urllib.parse import urljoin
from urllib.request import Request, urlopen
import xml.etree.ElementTree as ET


USER_AGENT = (
    "Mozilla/5.0 (X11; Linux x86_64) "
    "AppleWebKit/537.36 (KHTML, like Gecko) "
    "Chrome/133.0.0.0 Safari/537.36"
)
REQUEST_TIMEOUT_SECONDS = 20
DEFAULT_ITEM_LIMIT = 10
MAX_SEEN_IDS = 250


@dataclass(frozen=True)
class FeedItem:
    item_id: str
    title: str
    url: str
    published: str | None
    published_sort_key: str


@dataclass(frozen=True)
class SourceResult:
    key: str
    name: str
    page_url: str
    items: list[FeedItem]
    new_items: list[FeedItem]
    fetch_url: str | None
    error: str | None


class BlogLinkParser(HTMLParser):
    """Collect blog article links from the rendered blog page."""

    def __init__(self, base_url: str) -> None:
        super().__init__(convert_charrefs=True)
        self.base_url = base_url
        self.links: dict[str, str] = {}
        self._current_href: str | None = None
        self._current_parts: list[str] = []

    def handle_starttag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        if tag != "a":
            return
        href = dict(attrs).get("href")
        if not href:
            return
        absolute_href = urljoin(self.base_url, href)
        normalized_href = absolute_href.rstrip("/")
        if "/blog/" not in normalized_href:
            return
        self._current_href = normalized_href
        self._current_parts = []

    def handle_data(self, data: str) -> None:
        if self._current_href is not None:
            self._current_parts.append(data)

    def handle_endtag(self, tag: str) -> None:
        if tag != "a" or self._current_href is None:
            return
        text = clean_text(" ".join(self._current_parts))
        if text:
            previous = self.links.get(self._current_href)
            if previous is None or len(text) > len(previous):
                self.links[self._current_href] = text
        self._current_href = None
        self._current_parts = []


def clean_text(value: str) -> str:
    text = unescape(value or "")
    return re.sub(r"\s+", " ", text).strip()


def local_name(tag: str) -> str:
    return tag.split("}", 1)[-1]


def parse_datetime_to_sort_key(value: str | None) -> str:
    if not value:
        return ""
    raw = value.strip()
    parsers = (
        lambda v: parsedate_to_datetime(v),
        lambda v: datetime.fromisoformat(v.replace("Z", "+00:00")),
    )
    for parser in parsers:
        try:
            dt = parser(raw)
        except (TypeError, ValueError, IndexError):
            continue
        if dt.tzinfo is None:
            dt = dt.replace(tzinfo=UTC)
        return dt.astimezone(UTC).isoformat()
    return raw


def format_published(value: str | None) -> str | None:
    sort_key = parse_datetime_to_sort_key(value)
    if not sort_key:
        return None
    try:
        dt = datetime.fromisoformat(sort_key)
    except ValueError:
        return value
    return dt.strftime("%Y-%m-%d %H:%M UTC")


def make_item_id(*parts: str) -> str:
    digest = hashlib.sha256("||".join(parts).encode("utf-8")).hexdigest()
    return digest[:24]


def fetch_url(url: str) -> bytes:
    request = Request(
        url,
        headers={
            "User-Agent": USER_AGENT,
            "Accept": "application/rss+xml, application/xml, text/xml, text/html;q=0.9, */*;q=0.8",
        },
    )
    with urlopen(request, timeout=REQUEST_TIMEOUT_SECONDS) as response:
        return response.read()


def xml_child_text(element: ET.Element, *candidate_names: str) -> str | None:
    candidate_set = set(candidate_names)
    for child in list(element):
        if local_name(child.tag) in candidate_set:
            text = clean_text("".join(child.itertext()))
            if text:
                return text
    return None


def xml_entry_link(entry: ET.Element) -> str | None:
    for child in list(entry):
        if local_name(child.tag) != "link":
            continue
        href = child.attrib.get("href")
        rel = child.attrib.get("rel", "alternate")
        if href and rel == "alternate":
            return href
        if href:
            return href
        text = clean_text("".join(child.itertext()))
        if text:
            return text
    return None


def parse_feed_items(xml_bytes: bytes, default_base_url: str) -> list[FeedItem]:
    root = ET.fromstring(xml_bytes)
    root_name = local_name(root.tag)
    items: list[FeedItem] = []

    if root_name == "rss":
        channel = next((child for child in root if local_name(child.tag) == "channel"), root)
        for entry in channel:
            if local_name(entry.tag) != "item":
                continue
            title = xml_child_text(entry, "title") or "(untitled)"
            url = xml_child_text(entry, "link") or default_base_url
            guid = xml_child_text(entry, "guid") or url
            published_raw = (
                xml_child_text(entry, "pubDate", "published", "updated", "dc:date")
                or None
            )
            items.append(
                FeedItem(
                    item_id=make_item_id(guid, url),
                    title=title,
                    url=urljoin(default_base_url, url),
                    published=format_published(published_raw),
                    published_sort_key=parse_datetime_to_sort_key(published_raw),
                )
            )
    elif root_name == "feed":
        for entry in root:
            if local_name(entry.tag) != "entry":
                continue
            title = xml_child_text(entry, "title") or "(untitled)"
            url = xml_entry_link(entry) or default_base_url
            guid = xml_child_text(entry, "id") or url
            published_raw = xml_child_text(entry, "updated", "published") or None
            items.append(
                FeedItem(
                    item_id=make_item_id(guid, url),
                    title=title,
                    url=urljoin(default_base_url, url),
                    published=format_published(published_raw),
                    published_sort_key=parse_datetime_to_sort_key(published_raw),
                )
            )
    else:
        raise ValueError(f"Unsupported feed root element: {root.tag}")

    items.sort(key=lambda item: (item.published_sort_key, item.url), reverse=True)
    return dedupe_items(items)


def dedupe_items(items: list[FeedItem]) -> list[FeedItem]:
    seen_urls: set[str] = set()
    deduped: list[FeedItem] = []
    for item in items:
        normalized_url = item.url.rstrip("/")
        if normalized_url in seen_urls:
            continue
        seen_urls.add(normalized_url)
        deduped.append(item)
    return deduped


def parse_blog_html_items(html_bytes: bytes, base_url: str) -> list[FeedItem]:
    parser = BlogLinkParser(base_url)
    parser.feed(html_bytes.decode("utf-8", errors="ignore"))

    items = [
        FeedItem(
            item_id=make_item_id(url, title),
            title=title,
            url=url,
            published=None,
            published_sort_key="",
        )
        for url, title in parser.links.items()
    ]
    return dedupe_items(items)


def load_state(path: Path | None) -> dict[str, Any]:
    if path is None or not path.exists():
        return {"seen_ids": []}
    try:
        return json.loads(path.read_text(encoding="utf-8"))
    except json.JSONDecodeError as exc:
        raise ValueError(f"Invalid state file {path}: {exc}") from exc


def write_json(path: Path | None, payload: dict[str, Any]) -> None:
    if path is None:
        return
    path.write_text(json.dumps(payload, indent=2, sort_keys=True) + "\n", encoding="utf-8")


def limit_items(items: list[FeedItem], item_limit: int) -> list[FeedItem]:
    return items[:item_limit]


def get_changelog_items(item_limit: int) -> tuple[list[FeedItem], str]:
    urls = [
        "https://cursor.com/changelog/rss.xml",
        "https://www.cursor.com/changelog/rss.xml",
    ]
    errors: list[str] = []
    for url in urls:
        try:
            return limit_items(parse_feed_items(fetch_url(url), "https://cursor.com/changelog"), item_limit), url
        except (ET.ParseError, HTTPError, URLError, TimeoutError, ValueError) as exc:
            errors.append(f"{url}: {exc}")
    raise RuntimeError("; ".join(errors))


def get_blog_items(item_limit: int) -> tuple[list[FeedItem], str]:
    feed_urls = [
        "https://cursor.com/rss.xml",
        "https://cursor.sh/rss.xml",
        "https://cursor.sh/atom.xml",
    ]
    errors: list[str] = []
    for url in feed_urls:
        try:
            items = limit_items(parse_feed_items(fetch_url(url), "https://cursor.com/blog"), item_limit)
            if items:
                return items, url
        except (ET.ParseError, HTTPError, URLError, TimeoutError, ValueError) as exc:
            errors.append(f"{url}: {exc}")

    html_url = "https://cursor.com/blog"
    try:
        items = limit_items(parse_blog_html_items(fetch_url(html_url), html_url), item_limit)
        if items:
            return items, html_url
    except (HTTPError, URLError, TimeoutError, ValueError) as exc:
        errors.append(f"{html_url}: {exc}")

    raise RuntimeError("; ".join(errors) or "No blog items found")


def get_x_items(item_limit: int) -> tuple[list[FeedItem], str]:
    urls = [
        "https://rsshub.app/twitter/user/cursor_ai",
        "https://xcancel.com/cursor_ai/rss",
        "https://nitter.poast.org/cursor_ai/rss",
        "https://nitter.privacydev.net/cursor_ai/rss",
    ]
    errors: list[str] = []
    for url in urls:
        try:
            items = limit_items(parse_feed_items(fetch_url(url), "https://x.com/cursor_ai"), item_limit)
            if items:
                return items, url
        except (ET.ParseError, HTTPError, URLError, TimeoutError, ValueError) as exc:
            errors.append(f"{url}: {exc}")
    raise RuntimeError("; ".join(errors))


def collect_results(seen_ids: set[str], item_limit: int) -> list[SourceResult]:
    source_specs = [
        ("changelog", "Changelog", "https://cursor.com/changelog", get_changelog_items),
        ("blog", "Blog", "https://cursor.com/blog", get_blog_items),
        ("x", "Official X (@cursor_ai)", "https://x.com/cursor_ai", get_x_items),
    ]
    results: list[SourceResult] = []
    for key, name, page_url, loader in source_specs:
        try:
            items, fetch_url_used = loader(item_limit)
            new_items = [item for item in items if item.item_id not in seen_ids]
            results.append(
                SourceResult(
                    key=key,
                    name=name,
                    page_url=page_url,
                    items=items,
                    new_items=new_items,
                    fetch_url=fetch_url_used,
                    error=None,
                )
            )
        except RuntimeError as exc:
            results.append(
                SourceResult(
                    key=key,
                    name=name,
                    page_url=page_url,
                    items=[],
                    new_items=[],
                    fetch_url=None,
                    error=str(exc),
                )
            )
    return results


def render_items(items: list[FeedItem]) -> list[str]:
    lines: list[str] = []
    for item in items:
        title = item.title.replace("[", "\\[").replace("]", "\\]")
        suffix = f" - {item.published}" if item.published else ""
        lines.append(f"- [{title}]({item.url}){suffix}")
    return lines


def render_report(results: list[SourceResult], generated_at: str) -> str:
    total_new_items = sum(len(source.new_items) for source in results)
    lines = [
        "# Cursor daily watch",
        "",
        f"Generated at: {generated_at}",
        "",
        "## Summary",
        f"- Total new items: {total_new_items}",
    ]

    for source in results:
        if source.error:
            lines.append(f"- {source.name}: unavailable ({source.error})")
        else:
            lines.append(
                f"- {source.name}: {len(source.new_items)} new / {len(source.items)} checked"
            )

    for source in results:
        lines.extend(["", f"## {source.name}"])
        lines.append(f"Source: {source.page_url}")
        if source.fetch_url:
            lines.append(f"Fetched via: {source.fetch_url}")
        if source.error:
            lines.extend(["", f"Unavailable: {source.error}"])
            continue
        if source.new_items:
            lines.extend(["", "### New items"])
            lines.extend(render_items(source.new_items))
        else:
            lines.extend(["", "### New items", "- No new items detected."])
        if source.items:
            lines.extend(["", "### Latest observed"])
            lines.extend(render_items(source.items[:3]))

    return "\n".join(lines) + "\n"


def build_state(previous_state: dict[str, Any], results: list[SourceResult], generated_at: str) -> dict[str, Any]:
    preserved_seen_ids = [
        item_id for item_id in previous_state.get("seen_ids", []) if isinstance(item_id, str)
    ]
    seen_ids = list(dict.fromkeys(preserved_seen_ids))
    for source in results:
        for item in source.items:
            seen_ids.append(item.item_id)
    deduped_seen_ids = list(dict.fromkeys(seen_ids))
    return {
        "seen_ids": deduped_seen_ids[-MAX_SEEN_IDS:],
        "updated_at": generated_at,
    }


def build_results_payload(results: list[SourceResult], generated_at: str, state: dict[str, Any]) -> dict[str, Any]:
    total_new_items = sum(len(source.new_items) for source in results)
    successful_sources = [source.key for source in results if source.error is None]
    failed_sources = [source.key for source in results if source.error is not None]
    return {
        "failed_sources": failed_sources,
        "generated_at": generated_at,
        "has_updates": total_new_items > 0,
        "sources": [
            {
                "error": source.error,
                "fetch_url": source.fetch_url,
                "items": [asdict(item) for item in source.items],
                "key": source.key,
                "name": source.name,
                "new_items": [asdict(item) for item in source.new_items],
                "page_url": source.page_url,
            }
            for source in results
        ],
        "state": state,
        "successful_sources": successful_sources,
        "total_new_items": total_new_items,
    }


def write_report(path: Path | None, report: str) -> None:
    if path is None:
        return
    path.write_text(report, encoding="utf-8")


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description="Check Cursor product updates.")
    parser.add_argument(
        "--state-in",
        type=Path,
        help="Existing JSON state file containing previously seen item ids.",
    )
    parser.add_argument(
        "--state-out",
        type=Path,
        help="Destination JSON state file.",
    )
    parser.add_argument(
        "--report-out",
        type=Path,
        help="Destination Markdown report.",
    )
    parser.add_argument(
        "--results-out",
        type=Path,
        help="Destination JSON summary file.",
    )
    parser.add_argument(
        "--item-limit",
        type=int,
        default=DEFAULT_ITEM_LIMIT,
        help="Maximum number of recent items to inspect per source.",
    )
    return parser.parse_args()


def main() -> int:
    args = parse_args()
    previous_state = load_state(args.state_in)
    seen_ids = {
        item_id for item_id in previous_state.get("seen_ids", []) if isinstance(item_id, str)
    }
    generated_at = datetime.now(UTC).strftime("%Y-%m-%d %H:%M UTC")
    results = collect_results(seen_ids, args.item_limit)
    state = build_state(previous_state, results, generated_at)
    report = render_report(results, generated_at)
    payload = build_results_payload(results, generated_at, state)

    write_report(args.report_out, report)
    write_json(args.state_out, state)
    write_json(args.results_out, payload)

    print(report)

    return 0 if payload["successful_sources"] else 1


if __name__ == "__main__":
    sys.exit(main())
