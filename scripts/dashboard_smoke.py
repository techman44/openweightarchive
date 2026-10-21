"""Read-only UI smoke: uv run --with playwright python scripts/dashboard_smoke.py [URL]."""
import os
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright

url = sys.argv[1] if len(sys.argv) > 1 else 'https://openweightarchive-v2.dean-mcintosh.workers.dev'
screenshots = Path(os.environ.get('TMPDIR', str(Path.home() / '.hermes/cache/scratch')))
with sync_playwright() as p:
    browser = p.chromium.launch(headless=True)
    page = browser.new_page(viewport={'width': 1440, 'height': 1000})
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    response = page.goto(url)
    assert response is not None and response.status == 200
    page.wait_for_load_state('networkidle')
    assert page.locator('[data-record]').count() == 13
    assert page.locator('.kpi-value').all_text_contents() == ['01', '04', '00', '102.0', '—']
    assert page.locator('meta[name="robots"]').get_attribute('content') == 'noindex, nofollow'
    assert page.evaluate('getComputedStyle(document.body).fontSize') == '14px'
    rail = page.locator('.site-header').bounding_box()
    assert rail is not None and rail['width'] == 240
    assert 'Reference 8B' not in page.locator('body').inner_text()
    page.locator('[data-suite]').select_option('Decode speed')
    assert page.locator('[data-record]:visible').count() == 6
    page.locator('[data-search]').fill('structured')
    assert page.locator('[data-record]:visible').count() == 2
    page.locator('[data-search]').fill('nothing matches this')
    assert page.locator('[data-empty]').is_visible()
    page.locator('[data-search]').fill('')
    page.locator('[data-suite]').select_option('')
    page.locator('[data-sort="score"]').click()
    scores = page.locator('[data-record]').evaluate_all('(rs) => rs.map(r => r.dataset.score)')
    assert scores[-3:] == ['', '', '']
    assert list(map(float, scores[:-3])) == sorted(map(float, scores[:-3]))
    page.locator('[data-sort="score"]').click()
    scores = page.locator('[data-record]').evaluate_all('(rs) => rs.map(r => r.dataset.score)')
    assert scores[-3:] == ['', '', '']
    assert list(map(float, scores[:-3])) == sorted(map(float, scores[:-3]), reverse=True)
    page.locator('[data-evidence]').first.click()
    assert page.locator('[data-evidence]').first.get_attribute('aria-expanded') == 'true'
    assert page.locator('.drawer-row:visible').count() == 1
    assert 'TensorFlash' in page.locator('.drawer-row:visible').inner_text()
    page.locator('[data-evidence]').first.click()
    speed = page.locator('[data-record][data-unit="tok/s"] [data-compare]')
    speed.nth(0).check()
    assert page.locator('[data-tray]').is_hidden()
    speed.nth(1).check()
    assert page.locator('[data-tray]').is_visible()
    assert page.locator('.bar-fill').count() == 2
    speed.nth(2).check()
    assert page.locator('[data-compare]:checked').count() == 3
    assert page.locator('[data-compare]:not(:checked):not(:disabled)').count() == 0
    page.locator('[data-clear]').click()
    assert page.locator('[data-tray]').is_hidden()
    speed.nth(0).check()
    page.locator('[data-record][data-unit="s"] [data-compare]').check()
    assert page.locator('.bar-fill').count() == 0
    assert 'mixed units' in page.locator('[data-comparison-note]').inner_text()
    page.locator('[data-clear]').click()
    page.screenshot(path=str(screenshots / 'owa-desktop.png'), full_page=True)
    for width in [375, 390, 760]:
        page.set_viewport_size({'width': width, 'height': 844})
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
        rail = page.locator('.site-header').bounding_box()
        nav = page.locator('.nav').bounding_box()
        assert rail is not None and rail['width'] == width
        assert nav is not None and nav['y'] > 700
    page.set_viewport_size({'width': 390, 'height': 844})
    page.screenshot(path=str(screenshots / 'owa-mobile.png'), full_page=True)
    for path in ['/fixtures/styles01-classics.json', '/fixtures/styles01-speed.json', '/fixtures/miaai-speed.json', '/fixtures/styles01-needle.json', '/evidence/classics-1024.json', '/evidence/needle-styles01.log', '/benchmarks', '/models/deepseek-v4-1-flash-1017', '/blog', '/submit']:
        assert page.request.get(url + path).status == 200, path
    assert page.request.get(url + '/admin').status == 503  # No admin secrets in isolated preview.
    assert not errors, errors
    browser.close()
print('PASS: real records, KPIs, filtering, sorting, evidence, compare limits/units, mobile 375/390/760, public routes, fail-closed admin; no browser errors.')
