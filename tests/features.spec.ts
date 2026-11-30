import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { projects } from "../src/data/portfolio";
test.setTimeout(180000);

const sizes = [1440, 1024, 768, 390, 360];
for (const width of sizes) {
  test(`all routes, section anchors and evidence at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    const errors: string[] = [];
    page.on("pageerror", error => errors.push(error.message));
    for (const project of projects) {
      await page.goto(`/work/${project.slug}`);
      const nav = page.getByRole("navigation", { name: "Case study sections" });
      const anchors = await nav.locator("a").evaluateAll(links => links.map(link => link.getAttribute("href")!));
      expect(new Set(anchors).size).toBe(anchors.length);
      for (const anchor of anchors) expect(await page.locator(anchor).count()).toBe(1);
      expect(anchors.includes("#case-evidence")).toBe(Boolean(project.evidence));
      expect(anchors.includes("#role-scope")).toBe(Boolean(project.roleScope));
      for (const id of ["approach", "takeaway", "challenge"]) {
        await nav.locator(`[href="#${id}"]`).click();
        await expect(nav.locator(`[href="#${id}"]`)).toHaveAttribute("aria-current", "location");
        await expect.poll(async () => page.locator(`#${id}`).evaluate(el => Math.round(el.getBoundingClientRect().top))).toBeGreaterThan(130);
        await expect.poll(async () => page.locator(`#${id}`).evaluate(el => Math.round(el.getBoundingClientRect().top))).toBeLessThan(230);
      }
      await page.goBack();
      await expect(page).toHaveURL(/#takeaway$/);
      await expect(nav.locator('[href="#takeaway"]')).toHaveAttribute("aria-current", "location");
      await page.goForward();
      await expect(page).toHaveURL(/#challenge$/);
      await page.goto(`/work/${project.slug}#takeaway`);
      await expect(nav.locator('[href="#takeaway"]')).toHaveAttribute("aria-current", "location");
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
      const items = [ ...(project.evidence?.video ? [project.evidence.video] : []), ...(project.evidence?.images ?? []) ];
      if (items.length) {
        await nav.getByRole("link", { name: "Evidence", exact: true }).click();
        const viewer = page.getByRole("region", { name: "Evidence viewer" });
        const current = viewer.locator(".carousel-slide:not([aria-hidden])");
        if (items.length > 1) {
          for (let i = 0; i <= items.length; i++) {
            await expect(current).toHaveAttribute("data-evidence-id", items[i % items.length].src);
            await viewer.getByRole("button", { name: "Next evidence" }).click();
            await expect(viewer.locator(".carousel-controls")).toContainText(`${String((i + 1) % items.length + 1).padStart(2, "0")} / ${String(items.length).padStart(2, "0")}`);
          }
          await viewer.getByRole("button", { name: "Previous evidence" }).click();
          await expect(current).toHaveAttribute("data-evidence-id", items[0].src);
          await viewer.getByRole("button", { name: "Previous evidence" }).click();
          await expect(current).toHaveAttribute("data-evidence-id", items.at(-1)!.src);
        } else await expect(viewer.locator(".carousel-controls")).toHaveCount(0);
        const image = current.getByRole("button", { name: /^Enlarge/ });
        await image.click();
        await expect(page.getByRole("dialog")).toBeVisible();
        await page.keyboard.press("Escape");
        await expect(page.getByRole("dialog")).not.toBeVisible();
        await expect(image).toBeFocused();
        await page.screenshot({ path: `tmp/screenshots/${project.slug}-${width}.png` });
      } else await expect(page.locator(".evidence-carousel")).toHaveCount(0);
    }
    expect(errors).toEqual([]);
  });

  test(`stack and recruiter forward/reverse coverage at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/");
    await page.evaluate(() => document.fonts.ready);
    const stack = page.locator(".project-stack");
    await expect(stack).toHaveClass(/is-enhanced/);
    const geometry = await stack.evaluate(el => ({ top: el.getBoundingClientRect().top + scrollY - parseFloat((el as HTMLElement).style.getPropertyValue("--stack-top")), step: parseFloat((el as HTMLElement).style.getPropertyValue("--stack-travel")) / 6 }));
    for (const i of [0, 1, 2, 3, 4, 5, 6, 3, 0]) {
      await page.evaluate(y => scrollTo({ top: y, behavior: "instant" }), geometry.top + geometry.step * i);
      await expect(stack.locator(".stack-controls")).toContainText(`${String(i + 1).padStart(2, "0")} / 07`);
      await expect(stack.locator(".stack-card:not([inert]) .project-link")).toHaveAttribute("href", `/work/${projects[i].slug}`);
    }
    await page.evaluate(y => scrollTo({ top: y, behavior: "instant" }), geometry.top + geometry.step * .6);
    await expect.poll(async () => stack.locator(".stack-card").nth(1).evaluate(el => el.getBoundingClientRect().top)).toBeGreaterThan(110);
    const positions = await stack.locator(".stack-card").evaluateAll(cards => cards.slice(0,2).map(card => card.getBoundingClientRect().top));
    expect(positions[0]).toBeLessThan(110); expect(positions[1]).toBeGreaterThan(positions[0]);
    await page.screenshot({ path: `tmp/screenshots/stack-transition-${width}.png` });
    await page.evaluate(y => scrollTo({ top: y, behavior: "instant" }), geometry.top + geometry.step * 6 + 500);
    expect(await stack.locator(".stack-stage").evaluate(el => el.getBoundingClientRect().top)).toBeLessThan(0);
    await page.goto("/profile");
    const lists = page.locator(".contextual-section");
    const mappings = [["austridge", "nextstep", "narrativex", "rockwell", "metalabs", "actualize"], projects.map(p => p.theme)];
    for (let n = 0; n < 2; n++) {
      const section = lists.nth(n), rows = section.locator("[data-context]");
      for (const i of [...mappings[n].keys(), 0]) {
        await rows.nth(i).evaluate(el => {
          const section = el.closest(".contextual-section")!;
          const header = document.querySelector(".site-header")!.getBoundingClientRect().height;
          const line = innerWidth <= 700 ? header + section.querySelector(".context-rail")!.getBoundingClientRect().height + 36 : Math.max(header + 80,innerHeight * .37);
          scrollTo({ top: scrollY + el.getBoundingClientRect().top - line + 2, behavior: "instant" });
        });
        await expect(section.locator(".context-art")).toHaveAttribute("data-active-art", mappings[n][i]);
        await expect.poll(() => section.locator("img.is-active").evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0)).toBe(true);
      }
      await page.screenshot({ path: `tmp/screenshots/recruiter-${n}-${width}.png` });
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  });
}

test("carousel gestures, video pause, failed media and reduced motion", async ({ page }) => {
  await page.goto("/work/creative-scoring#case-demo");
  const viewer = page.getByRole("region", { name: "Evidence viewer" });
  const video = viewer.locator("video");
  await expect(video).toBeVisible();
  await video.evaluate(async (el: HTMLVideoElement) => { await el.play(); });
  await expect.poll(() => video.evaluate((el: HTMLVideoElement) => el.paused)).toBe(false);
  await viewer.getByRole("button", { name: "Next evidence" }).click();
  await expect(video).toHaveCount(0);
  const window = viewer.locator(".carousel-window");
  await window.focus(); await page.keyboard.press("ArrowRight");
  await expect(viewer.locator(".carousel-controls")).toContainText("03 / 05");
  await window.scrollIntoViewIfNeeded();
  const rect = (await window.boundingBox())!;
  await page.mouse.move(rect.x + rect.width * .7, rect.y + 130);
  await page.mouse.down(); await page.mouse.move(rect.x + rect.width * .2, rect.y + 140, {steps:10}); await page.mouse.up();
  await expect(viewer.locator(".carousel-controls")).toContainText("04 / 05");
  await page.mouse.wheel(130, 0);
  await expect(viewer.locator(".carousel-controls")).toContainText("05 / 05");
  const before = await page.evaluate(() => scrollY);
  await page.mouse.wheel(0, 300);
  await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(before);
  await page.emulateMedia({reducedMotion:"reduce"});
  await page.goto("/"); await expect(page.locator(".project-stack")).not.toHaveClass(/is-enhanced/);
  await expect(page.locator(".stack-card[inert]")).toHaveCount(0);
  await page.route("**/evidence/rockwell/*.webp", route => route.abort());
  await page.goto("/work/rockwell#case-evidence");
  await expect(page.getByText("This media could not be loaded.")).toBeVisible();
  await expect(page.getByRole("link", {name:"Open the original file"})).toHaveAttribute("href",/internship-certificate.webp/);
});

test("new interaction accessibility", async ({page}) => {
  for (const width of [1440,390]) {
    await page.setViewportSize({width,height:900});
    for (const route of ["/profile", "/work/creative-scoring#case-evidence", "/work/austridge#role-scope"]) {
      await page.goto(route);
      await page.evaluate(() => document.fonts.ready);
      await page.locator(".case-explorer-body").evaluateAll(elements =>
        Promise.all(elements.flatMap(element => element.getAnimations().map(animation => animation.finished.catch(() => {})))),
      );
      const audit = await new AxeBuilder({page}).withTags(["wcag2a","wcag2aa","wcag21aa"]).analyze();
      expect(audit.violations).toEqual([]);
    }
  }
});

test("touch swipes preserve vertical scrolling and mobile section strip", async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  const page = await context.newPage();
  const baseURL = process.env.PLAYWRIGHT_BASE_URL ?? "http://127.0.0.1:3000";
  const touch = await context.newCDPSession(page);
  const swipe = async (x: number, y: number, dx: number, dy: number) => {
    await touch.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{x,y}] });
    for (let i=1; i<=8; i++) await touch.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{x:x+dx*i/8,y:y+dy*i/8}] });
    await touch.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  };
  await page.goto(`${baseURL}/work/narrativex#case-evidence`);
  const viewer = page.getByRole("region", {name:"Evidence viewer"});
  const current = viewer.locator(".carousel-slide:not([aria-hidden])");
  const rect = (await current.locator(".carousel-media").boundingBox())!;
  await swipe(rect.x+rect.width*.85,rect.y+100,-180,4);
  await expect(viewer.locator(".carousel-controls")).toContainText("02 / 05");
  const before = await page.evaluate(()=>scrollY);
  await swipe(rect.x+rect.width*.5,rect.y+140,3,-150);
  await expect.poll(()=>page.evaluate(()=>scrollY)).toBeGreaterThan(before);
  await expect(viewer.locator(".carousel-controls")).toContainText("02 / 05");
  const nav = page.getByRole("navigation",{name:"Case study sections"});
  // A tap during a native touch fling stops the fling instead of activating a link.
  await page.evaluate(() => new Promise(resolve => {
    let previous = scrollY, stable = 0;
    const tick = () => { stable = Math.abs(scrollY - previous) < .1 ? stable + 1 : 0; previous = scrollY; if (stable >= 8) resolve(true); else requestAnimationFrame(tick); };
    tick();
  }));
  await nav.getByRole("link",{name:"Takeaway",exact:true}).tap();
  await expect(page).toHaveURL(/#takeaway$/);
  await expect(nav.getByRole("link",{name:"Takeaway",exact:true})).toHaveAttribute("aria-current","location");
  expect(await nav.evaluate(el => el.scrollWidth > el.clientWidth)).toBe(true);
  await page.goto(baseURL);
  await expect(page.locator(".project-stack")).toHaveClass(/is-enhanced/);
  await context.close();
});
