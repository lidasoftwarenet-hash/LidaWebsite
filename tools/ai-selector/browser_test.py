"""Optional UI smoke test. Requires Python Playwright and Chromium, no server."""
from pathlib import Path
from shutil import which
from urllib.parse import urlsplit

from playwright.sync_api import sync_playwright


ROOT = Path(__file__).resolve().parents[2]


def serve_local(route):
    url = urlsplit(route.request.url)
    path = (ROOT / url.path.lstrip("/")).resolve()
    if url.hostname == "localhost" and path.is_relative_to(ROOT) and path.is_file():
        route.fulfill(path=path)
    else:
        route.abort()


def exercise(page, width):
    page.set_viewport_size({"width": width, "height": 880})
    page.reload()
    find = page.locator
    assert find(".chart-row").count() == 5 and find(".chart-row").first.is_visible()
    assert find("#status").input_value() == "GA"
    find("[data-preset=coding]").click()
    assert find("#profile").input_value() == "coding"
    find("#provider").select_option("Mistral")
    find("#status").select_option("Preview")
    assert find(".model-card").count() == 2
    find("#requirements summary").click()
    find("[value=audio]").check()
    assert not find(".model-card").count() and not find("#chartArea").is_visible()
    find("[value=audio]").uncheck()
    find("#provider").select_option("OpenAI")
    find("#status").select_option("GA")
    find("#sort").select_option("cost")
    find("[data-view=providers]").click()
    assert find("#resultsArea h2").inner_text() == "OpenAI"
    find("[data-view=list]").click()
    find("[data-mode=text]").click()
    find("#textInput").fill("abcdefgh" * 500)
    find("#runsInput").fill("3")
    find("#cache").fill("50")
    assert find("#card-gpt-6-luna .stat-val").first.inner_text() == "$0.0017"
    for index in range(4):
        find("[data-compare]").nth(index).click()
    assert find("#compareCount").inner_text() == "3"
    find("#compare").click()
    assert find("#compareContent thead th").count() == 4
    assert "$0.0017" in find("#compareContent").inner_text()
    page.keyboard.press("Escape")
    find("#clear").click()
    find("#provider").select_option("Anthropic")
    find("#card-claude-opus-5-6 [data-api]").click()
    assert "x-api-key" in find("#modalCode").inner_text()
    for lang in ["python", "node", "curl"]:
        find(f"button[data-lang={lang}]").click()
        assert "claude-opus-5-6" in find("#modalCode").inner_text()
    page.keyboard.press("Escape")
    find("#tab-legacy-count").click()
    assert find(".model-card").count() == 2 and not find("[data-api]").count()
    find("#provider").select_option("")
    find("#status").select_option("Retired")
    assert find("#card-gpt-5").count() == 1
    print(f"Interactions passed at {width}px")


if __name__ == "__main__":
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(executable_path=which("chromium"))
        page = browser.new_page()
        errors = []
        page.on("pageerror", lambda error: errors.append(str(error)))
        page.route("**/*", serve_local)
        page.goto("http://localhost/tools/ai-selector/index.html")
        for width in [1440, 1280, 1025, 900, 768, 390, 320]:
            page.set_viewport_size({"width": width, "height": 850})
            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth"), width
            assert page.locator("main, .model-card, .card-actions, .panel, .tabs, .fields").evaluate_all(
                "nodes => nodes.every(el => el.scrollWidth <= el.clientWidth + 2)"
            ), width
            print(f"Layout passed at {width}px")
        for width in [390, 1440]:
            exercise(page, width)
        assert not errors, errors
        browser.close()
