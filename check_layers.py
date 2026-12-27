"""Optional Chromium smoke check against the running local launcher, with synthetic feeds."""
import os
import time
from playwright.sync_api import sync_playwright, expect

url = "http://127.0.0.1:5173"
headers = {"Access-Control-Allow-Origin": "*"}
with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=os.getenv("CHROMIUM"),
                                args=["--enable-unsafe-swiftshader"])
    page = browser.new_page(color_scheme="light", viewport={"width": 1280, "height": 760})
    page.set_default_timeout(9000)
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.route("https://tiles.openfreemap.org/**", lambda r: r.fulfill(headers=headers,
               json=dict(version=8, sources={}, layers=[dict(id="base", type="background")])))
    page.route("**/api/v1/forecast?*", lambda r: r.fulfill(status=503))
    page.route("**/api/v1/river-levels/*", lambda r: r.fulfill(json=dict(
        status="recent", level=0.322, band="green", rise_cm_h=8, trend="rising",
        observed_at="2026-12-26T14:00:00Z", retrieved_at="2026-12-26T14:05:00Z")))
    page.route("**/api/v1/radar/frames", lambda r: r.fulfill(status=503))
    page.route("**/api/v1/river-levels/*/history", lambda r: r.fulfill(json=dict(
        end=1800000000, stale=False, points=[[1799999100, 0.3], [1800000000, 0.322]])))
    page.goto(url)
    find = page.locator
    click = lambda name: page.get_by_text(name, exact=True).click()
    def toggle(name):
        click("Layers")
        page.get_by_label(name, exact=True).click()

    click("Layers")
    click("Centre on my location")
    expect(find(".location small")).to_contain_text("Location unavailable")
    page.context.set_geolocation({"latitude": 53.74, "longitude": -2.01})
    page.context.grant_permissions(["geolocation"], origin=url)
    click("Centre on my location")
    expect(find(".location")).to_be_hidden()
    click("Reset view")
    for name in ["Forecast", "River levels", "Rate of river rise", "Rain radar"]:
        toggle(name)
    expect(find(".forecast")).to_contain_text("Forecast unavailable")
    expect(find(".radar")).to_contain_text("Radar feed unavailable")
    expect(find(".gauge.green")).to_have_count(9)
    expect(find(".rise-key")).to_contain_text("9/9 reporting")
    page.route("**/api/v1/forecast?*", lambda r: r.fulfill(json=dict(
        stale=True, grid=[-2, 53.74], retrieved_at="2026-12-26T12:00:00Z",
        hours=[dict(valid_at=f"2026-12-26T{h}:00:00Z", temperature_c=5,
                    wind_mph=7, precipitation_mm=1) for h in [13, 14]])))
    find(".forecast button").last.click()
    expect(find(".forecast")).to_contain_text("Stale")
    page.route("**/api/v1/radar/frames", lambda r: r.fulfill(json=dict(stale=False,
        frames=[dict(time=int(time.time())-600*i, path=f"/v2/radar/{i}") for i in [1, 0]])))
    import base64
    pixel = base64.b64decode("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=")
    page.route("https://tilecache.rainviewer.com/**", lambda r:
               r.fulfill(headers=headers, content_type="image/png", body=pixel))
    click("Retry")
    expect(find(".radar-controls b")).to_contain_text(":")
    page.get_by_label("Forecast hour").press("End")
    click("Play")
    click("Pause")
    click("Dark mode")
    for w, h in [(1280, 760), (390, 800), (800, 390)]:
        page.set_viewport_size({"width": w, "height": h})
        click("Reset view")
        click("Layers")
        expect(find(".location")).to_be_visible()
        click("Layers")
        find(".river summary").click()
        find(".station").first.click()
        expect(find(".heights")).to_contain_text("0.322")
        expect(find(".river-graph svg")).to_be_visible()
        assert find(".river-body").evaluate("e => e.getBoundingClientRect().bottom <= document.querySelector('.radar').getBoundingClientRect().top")
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
        click("‹ All in view")
        find(".river summary").click()
        expect(page.get_by_label("Forecast hour")).to_have_value("1")
        expect(find(".rise-key")).to_be_visible()
        print("Passed", w, h)
    page.get_by_label("Close radar").click()
    expect(find(".radar")).to_have_count(0)
    assert not errors, errors
    browser.close()
