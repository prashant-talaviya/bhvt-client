import { test, expect } from "@playwright/test";
const pixel = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/aX8AAAAASUVORK5CYII=",
  "base64",
);
test.beforeEach(async ({ page }) => {
  await page.route("https://res.cloudinary.com/**", (route) =>
    route.fulfill({ body: pixel, contentType: "image/png" }),
  );
  await page.route("**/_next/image?**", (route) =>
    route.request().url().includes("test-cloud")
      ? route.fulfill({ body: pixel, contentType: "image/png" })
      : route.continue(),
  );
});
test("storefront and mobile navigation", async ({ page }) => {
  await page.route("**/api/v1/**", (route) =>
    route.request().url().startsWith("http://localhost:3310/")
      ? route.continue()
      : route.abort(),
  );
  const authRequests: string[] = [];
  page.on("request", (req) => {
    const path = new URL(req.url()).pathname;
    if (/\/auth\/(me|refresh-token)$/.test(path)) authRequests.push(path);
  });
  await page.goto("/");
  await page.waitForLoadState("networkidle");
  const hero = page.locator(".hero");
  await expect(hero).toHaveAttribute("data-side", "left");
  expect(
    await hero.evaluate(
      (el) =>
        el.clientWidth === document.documentElement.clientWidth &&
        el.querySelector("img")?.clientWidth === el.clientWidth,
    ),
  ).toBeTruthy();
  await page.screenshot({ path: "test-results/desktop.jpg" });
  await page.getByRole("button", { name: "Next slide" }).click();
  await expect(page.getByText("Test campaign two")).toBeVisible();
  await expect(hero).toHaveAttribute("data-side", "right");
  await expect(hero).toHaveCSS("text-align", "right");
  expect(
    await hero
      .locator("img")
      .evaluate((el) => (el as HTMLImageElement).currentSrc),
  ).toContain("banner-two");
  await page.context().addCookies(
    ["access", "refresh"].map((name) => ({
      name,
      value: "stale",
      url: "http://localhost:3310",
    })),
  );
  await page.setViewportSize({ width: 390, height: 844 });
  await page.reload();
  await page.waitForLoadState("networkidle");
  await page.screenshot({ path: "test-results/mobile.jpg" });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    390,
  );
  await page.getByRole("button", { name: "Next slide" }).click();
  await expect(hero).toHaveAttribute("data-mobile", "top");
  await expect
    .poll(() =>
      hero.locator("img").evaluate((el) => (el as HTMLImageElement).currentSrc),
    )
    .toContain("phone-two");
  expect(
    await hero.evaluate(
      (el) =>
        el.querySelector("h1")!.getBoundingClientRect().top -
        el.getBoundingClientRect().top,
    ),
  ).toBeLessThan(50);
  await page.getByLabel("Menu", { exact: true }).click();
  await page
    .locator("header")
    .getByRole("link", { name: "Shop", exact: true })
    .click();
  await expect(page).toHaveURL(/shop/);
  await page.waitForLoadState("networkidle");
  expect(authRequests).toEqual([]);
});
test("admin creates a product, buyer signs up and places a COD order", async ({
  page,
  request,
}) => {
  test.slow();
  page.on("pageerror", (e) => console.log(e.message));
  const button = (name: string) =>
    page.getByRole("button", { name, exact: true });
  const fill = (name: string, value: string) =>
    page.getByLabel(name, { exact: true }).fill(value);
  await page.goto("/admin/dashboard");
  await expect(page).toHaveURL(/admin\/login/);
  await fill("Email address", "staff@example.org");
  await fill("Password", "fixture-only-password");
  await button("Sign in").click();
  await expect(page.getByText("Signed in successfully")).toBeVisible();
  await expect(page.getByText("Net revenue", { exact: false })).toBeVisible();
  const visitor = await page.context().browser()!.newContext({
    userAgent: "Mozilla/5.0 (Android 13) Chrome/131.0 Mobile Safari/537.36",
  });
  const store = await visitor.newPage();
  const sent = store.waitForResponse(
    (r) => r.url().endsWith("/traffic") && r.request().method() === "POST",
  );
  await store.goto("http://localhost:3311/shop?q=private-search", {
    referer: "https://www.google.com/search?q=private",
  });
  const event = await sent;
  expect(event.ok()).toBeTruthy();
  expect(event.request().postDataJSON()).toMatchObject({
    path: "/shop",
    source: "google.com",
  });
  expect(event.request().postData()).not.toContain("private");
  await page.goto("/admin/analytics");
  await expect(page.getByText("google.com", { exact: true })).toBeVisible();
  await expect(page.getByText("Mobile", { exact: true })).toBeVisible();
  await expect(page.getByText("Live visitors").locator("..")).toContainText(
    "1",
  );
  await page.getByLabel("Traffic period").selectOption("today");
  await expect(page.getByText("Unique visitors")).toBeVisible();
  await checkWidth(page, "analytics");
  await store.goto("http://localhost:3311/privacy");
  await store
    .getByRole("button", { name: "Turn off analytics on this browser" })
    .click();
  await expect(
    store.getByText("Allow analytics on this browser"),
  ).toBeVisible();
  expect(
    await store.evaluate(() =>
      localStorage.getItem("bhavyta.analytics.visitor"),
    ),
  ).toBeNull();
  await visitor.close();
  await page.goto("/admin/dashboard");
  await expect(page.getByText("Net revenue", { exact: false })).toBeVisible();
  await page.keyboard.press("Control+k");
  const finder = page.getByRole("dialog", { name: "Quick find" });
  await expect(finder).toBeVisible();
  await expect(finder.locator('a[href="/admin/settings"]')).toHaveCount(0);
  await page.keyboard.press("Escape");
  await page.goto("/admin/settings");
  await expect(
    page.getByText("Super administrator access required."),
  ).toBeVisible();
  await page.goto("/admin/categories");
  await button("Add category").click();
  await fill("name *", "Kitchen");
  await fill("slug *", "kitchen");
  await button("Save changes").click();
  await expect(
    page.getByRole("cell", { name: "Kitchen", exact: true }),
  ).toBeVisible();
  await page.goto("/admin/products");
  await button("Add product").click();
  await page.getByRole("link", { name: "Pricing & inventory" }).click();
  await expect(page.locator("#fields-1")).toBeInViewport();
  await page.getByLabel("Upload Product photos").setInputFiles(
    ["first.png", "second.png"].map((name) => ({
      name,
      buffer: pixel,
      mimeType: "image/png",
    })),
  );
  await page.getByLabel("Move image 2 left").click();
  await expect(page.locator(".mediaTile img").first()).toHaveAttribute(
    "alt",
    "second.png",
  );
  await page.getByLabel("Remove Product photos 1").click();
  await expect(page.locator(".mediaTile img")).toHaveCount(1);
  await button("Add specification").click();
  await fill("Attribute", "Material");
  await fill("Value", "Stainless steel");
  await fill("name *", "Test kettle");
  await fill("sku *", "KET-1");
  await page
    .getByRole("combobox", { name: /^category/ })
    .selectOption({ label: "Kitchen" });
  await fill("regular price (₹) *", "500");
  await fill("price (₹) *", "450");
  await fill("stock *", "3");
  await page.locator('input[name="dealOfTheDay"]').check();
  await page.locator('input[name="topTag"]').fill("New arrival");
  await expect(page.locator(".editor .productCard")).toContainText("₹450");
  await expect(page.locator(".editor .featureStrip")).toContainText(
    "Stainless steel",
  );
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.screenshot({ path: "test-results/editor.jpg", fullPage: true });
  const opened = page.waitForEvent("popup");
  await button("Live preview").click();
  const preview = await opened;
  await expect(preview.locator("h1")).toHaveText("Test kettle");
  await expect(preview.locator("code")).toHaveText(
    "http://localhost:3311/product/test-kettle",
  );
  await expect(
    preview.getByRole("button", { name: "Add to cart" }),
  ).toBeDisabled();
  await expect(preview.locator(".productDetails img").first()).toHaveAttribute(
    "src",
    /^blob:/,
  );
  await expect(preview.getByText("Stainless steel")).toBeVisible();
  await fill("name *", "Test kettle updated");
  await expect(preview.locator("h1")).toHaveText("Test kettle updated");
  await expect(preview.locator("code")).toContainText(
    "/product/test-kettle-updated",
  );
  await fill("name *", "Test kettle");
  expect(
    (
      await request.get(
        "http://localhost:3310/api/v1/products/slug?slug=test-kettle",
      )
    ).status(),
  ).toBe(404);
  await button("Save changes").click();
  await expect(preview.getByText(/This preview has ended/)).toBeVisible();
  await preview.close();
  await expect(page.getByRole("cell", { name: "Test kettle" })).toBeVisible();
  await expect(
    page.getByLabel("Deals of the Day for Test kettle"),
  ).toBeChecked();
  const productSearch = page.getByRole("searchbox", {
    name: "Product name, SKU or brand",
  });
  await productSearch.fill("KET-1");
  await button("Search").click();
  await expect(page.getByText("1 record matching filters")).toBeVisible();
  await productSearch.fill("KET.*");
  await button("Search").click();
  await expect(page.getByText("No records found.")).toBeVisible();
  await button("Clear filters").click();
  const exclusive = page.getByLabel("Exclusive Offers for Test kettle");
  await exclusive.click();
  await expect(exclusive).toBeChecked();
  await page.goto("/");
  for (const title of ["Deals of the Day", "Exclusive Offers"]) {
    const section = page
      .locator("section")
      .filter({ has: page.getByRole("heading", { name: title }) });
    await expect(section.locator(".productCard")).toHaveCount(1);
    await expect(section.locator(".productCard")).toContainText("Test kettle");
    await section.getByRole("link", { name: /View all/ }).click();
    await expect(
      page.getByRole("heading", { name: title, level: 1 }),
    ).toBeVisible();
    await expect(page.locator(".productCard")).toContainText("Test kettle");
    await page.goto("/");
  }
  await page.goto("/admin/products");
  await button("Edit").click();
  await expect(page.locator('input[name="exclusiveOffer"]')).toBeChecked();
  const tag = page.locator('input[name="topTag"]');
  await expect(tag).toHaveValue("New arrival");
  await tag.fill("Limited edition");
  const strip = page.getByLabel("Bottom tag (yellow strip)");
  await strip.fill("Silicone texture");
  await expect(page.locator(".editor .yellowCaption")).toHaveText(
    "Silicone texture",
  );
  await expect(page.locator(".editor .productBadge")).toHaveText(
    "Limited edition",
  );
  await button("Save changes").click();
  await expect(
    page.getByText("Limited edition", { exact: true }),
  ).toBeVisible();
  await page.reload();
  await button("Edit").click();
  await expect(tag).toHaveValue("Limited edition");
  await expect(strip).toHaveValue("Silicone texture");
  await expect(page.locator(".mediaTile img")).toHaveCount(1);
  await button("Browse uploaded images").click();
  await expect(page.getByAltText("Select image 1")).toBeVisible();
  await page.goto("/admin/reviews");
  await button("Add review").click();
  await page.locator('select[name="product"]').selectOption({ index: 1 });
  await fill("Display name", "Test reviewer");
  await fill("City (optional)", "Pune");
  await page.locator('select[name="rating"]').selectOption("4");
  await fill("Feedback", "Test feedback for the kettle");
  await page.getByLabel("Publish immediately").check();
  await button("Save review").click();
  await expect(page.getByText("Test reviewer")).toBeVisible();
  await page.goto("/");
  await expect(page.getByText("Test feedback for the kettle")).toBeVisible();
  await expect(page.getByText("Added by staff")).toBeVisible();
  const adminCookies = await page.context().cookies();
  await page.context().clearCookies();
  await page.goto("/login");
  await fill("Email address", "buyer@example.org");
  await button("Send login code").click();
  await expect(button("Verify code")).toBeVisible();
  const otp = page.getByLabel("Verification code", { exact: true });
  await expect(page.locator("[data-otp-slot]")).toHaveCount(6);
  await otp.pressSequentially("01a2");
  await expect(otp).toHaveValue("012");
  await otp.press("Backspace");
  await expect(otp).toHaveValue("01");
  const code = await (
    await request.get("http://localhost:3310/test-code")
  ).text();
  await page.context().grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.evaluate(
    (value) =>
      navigator.clipboard.writeText(value.slice(0, 3) + "-" + value.slice(3)),
    code,
  );
  await otp.press("Control+v");
  await expect(otp).toHaveValue(code);
  await expect(page.locator("[data-otp-slot]")).toHaveText(code.split(""));
  await button("Verify code").click();
  await fill("Full name", "Test Buyer");
  await fill("Mobile number", "9876543210");
  await fill("Flat / house number", "12");
  await fill("Street address", "Main Road");
  await page.route("https://api.postalpincode.in/pincode/**", (route) =>
    route.fulfill({
      headers: { "access-control-allow-origin": "*" },
      json: route.request().url().endsWith("560001")
        ? [
            {
              Status: "Success",
              PostOffice: [
                {
                  Pincode: "560001",
                  District: "Bangalore",
                  State: "Karnataka",
                },
              ],
            },
          ]
        : [{ Status: "Error", PostOffice: null }],
    }),
  );
  await fill("Pincode", "560001");
  await expect(page.getByLabel("City", { exact: true })).toHaveValue(
    "Bangalore",
  );
  await expect(page.getByLabel("State", { exact: true })).toHaveValue(
    "Karnataka",
  );
  await fill("Pincode", "110001");
  await expect(page.getByText(/Enter city and state manually/)).toBeVisible();
  await expect(page.getByLabel("City", { exact: true })).toHaveValue("");
  await fill("City", "Delhi");
  await fill("State", "Delhi");
  await button("Create account").click();
  await expect(page.getByText("Account created")).toBeVisible();
  await expect(page.getByText("My profile")).toBeVisible();
  await expect(page.getByText(/12, Main Road/)).toBeVisible();
  await checkWidth(page, "profile");
  await fill("Full name", "Unsaved edit");
  await button("Discard changes").click();
  await expect(page.getByLabel("Full name", { exact: true })).toHaveValue(
    "Test Buyer",
  );
  await page.getByText("Offers and promotions by email").click();
  await fill("Mobile number", "9876543212");
  await button("Save profile").click();
  await expect(page.getByText("Profile saved")).toBeVisible();
  await page.reload();
  await expect(page.getByLabel("Mobile number", { exact: true })).toHaveValue(
    "9876543212",
  );
  await expect(page.getByLabel("Verification code")).toHaveCount(0);
  await expect(page.getByRole("switch")).toBeChecked();
  await button("Sign out everywhere").click();
  await button("Go back").click();
  await page.getByRole("link", { name: "Manage addresses" }).click();
  await expect(page.getByText("Delivery addresses")).toBeVisible();
  await checkWidth(page, "addresses");
  await page.goto("/account");
  await expect(page.getByText("My profile")).toBeVisible();
  await page.context().clearCookies({ name: "access" });
  await page.reload();
  await expect(page.getByText("My profile")).toBeVisible();
  await page.goto("/shop");
  await expect(
    page.getByLabel("Profile", { exact: true }).first(),
  ).toBeVisible();

  await page.getByRole("button", { name: "Add to wishlist" }).click();
  await expect(
    page.getByRole("button", { name: "Remove from wishlist" }),
  ).toBeVisible();
  await expect(page.locator(".productBadge")).toHaveText("Limited edition");
  await expect(page.locator(".featureStrip.yellowCaption")).toContainText(
    "Silicone texture",
  );
  await expect(page.locator(".productCard")).toContainText("10% off");
  await page
    .locator(".productCard")
    .filter({ hasText: "Test kettle" })
    .getByRole("link")
    .click();
  await expect(
    page.getByRole("heading", { name: "Test kettle" }),
  ).toBeVisible();
  await expect(
    page.locator(".productDetails .yellowCaption").first(),
  ).toHaveText("Silicone texture");
  await checkWidth(page, "product");
  const cartRequest = page.waitForRequest(
    (request) =>
      request.url().endsWith("/api/v1/cart/items") &&
      request.method() === "POST",
  );
  await button("Add to cart").click();
  expect((await cartRequest).postDataJSON()).not.toHaveProperty("variant");
  const drawer = page.getByRole("dialog", { name: "Your Cart" });
  await expect(drawer).toBeVisible();
  await expect(drawer).toContainText("Test kettle");
  await drawer.getByRole("button", { name: "Remove Test kettle" }).click();
  const removal = page.getByRole("dialog", { name: /Remove Test kettle/ });
  await expect(removal).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(removal).toBeHidden();
  await expect(drawer).toBeVisible();
  await expect(page).toHaveURL(/product\/test-kettle/);
  await drawer.getByRole("link", { name: "View full cart" }).click();
  await expect(page.getByRole("heading", { name: /Your cart/i })).toBeVisible();
  const summary = page.getByRole("complementary", { name: "Order summary" });
  await page.setViewportSize({ width: 375, height: 740 });
  await page
    .getByRole("button", { name: "Increase Test kettle quantity" })
    .click();
  await expect(page.getByText("2 items", { exact: true })).toBeVisible();
  await expect(summary).toContainText("900");
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  await page
    .getByRole("button", { name: "Decrease Test kettle quantity" })
    .click();
  await expect(summary).toContainText("450");
  await page.setViewportSize({ width: 1280, height: 720 });
  await summary.getByRole("link", { name: "Checkout" }).click();

  await expect(page.getByText("\u20b9450").first()).toBeVisible();

  await expect(page.getByRole("dialog", { name: "Checkout" })).toBeVisible();
  await expect(page.getByLabel("Cash on delivery")).toBeChecked();
  const checkout = page.getByRole("dialog", { name: "Checkout" });
  const place = checkout.getByRole("button", { name: /Place order/ });
  await checkout
    .getByRole("button", { name: "Edit", exact: true })
    .first()
    .click();
  await expect(place).toBeDisabled();
  await checkout.getByRole("button", { name: "Close", exact: true }).click();
  await page.setViewportSize({ width: 375, height: 720 });
  await expect(place).toBeInViewport();
  expect(
    await checkout.evaluate((el) => el.scrollWidth <= el.clientWidth),
  ).toBe(true);
  await page.setViewportSize({ width: 1280, height: 720 });

  await page.getByRole("button", { name: /Place order ·/ }).click();
  await expect(page.locator(".success-banner .success-tick")).toBeVisible();
  await expect(page.getByText("Order placed", { exact: true })).toBeVisible();
  const orderImage = page.getByRole("img", {
    name: "Test kettle",
    exact: true,
  });
  await expect(orderImage).toBeVisible();
  await expect
    .poll(() =>
      orderImage.evaluate((img) => (img as HTMLImageElement).naturalWidth),
    )
    .toBeGreaterThan(0);
  await button("Cancel order").click();
  const prompt = page.getByRole("dialog", { name: /Cancel order/ });
  await expect(prompt.getByRole("button", { name: "Go back" })).toBeFocused();
  await prompt.getByRole("button", { name: "Go back" }).click();
  await expect(prompt).toBeHidden();
  await button("Cancel order").click();
  await prompt.getByRole("button", { name: "Yes, cancel" }).click();
  await expect(page.getByText(/CANCELLED/).first()).toBeVisible();
  const number = (await page.locator("main p").first().innerText()).split(
    " \u00b7 ",
  )[0];
  await page.goto("/account/orders");
  await expect(orderImage).toBeVisible();
  await checkWidth(page, "order-list");
  await page.goto("/wishlist");
  await expect(page.getByRole("heading", { name: "Wishlist" })).toBeVisible();
  await checkWidth(page, "wishlist");
  await page.goto("/track-order");
  await checkWidth(page, "tracking");
  await fill("Order number", number);
  await button("Track order").click();
  await expect(page.getByText(/CANCELLED/).first()).toBeVisible();
  await expect(orderImage).toBeVisible();
  await checkWidth(page, "order-detail");
  await page.goto("/contact");
  await fill("Full name", "Test Buyer");
  await fill("Email address", "buyer@example.org");
  await fill("Mobile number", "9876543210");
  await fill("Subject", "Availability");
  await fill("Message", "Is this item available?");
  await button("Send enquiry").click();
  await expect(page.getByText("Enquiry received")).toBeVisible();
  const buyerCookies = await page.context().cookies();
  await page.context().clearCookies();
  await page.context().addCookies(adminCookies);
  await page.goto("/admin/dashboard");
  await expect(orderImage.first()).toBeVisible();
  await page.getByLabel("Reporting period").selectOption("7d");
  await page
    .locator(".statusMeter")
    .filter({ hasText: /cancelled/i })
    .click();
  await expect(
    page.getByRole("button", { name: "Remove reporting period" }),
  ).toBeVisible();
  await expect(page.locator("select[name=status]")).toHaveValue("CANCELLED");
  await expect(orderImage).toBeVisible();
  await page.keyboard.press("Control+k");
  await finder.getByRole("searchbox").fill(number);
  await finder.getByRole("searchbox").press("Enter");
  await expect(page.getByLabel("Exact order number")).toHaveValue(number);
  await expect(orderImage).toBeVisible();
  await button("View").first().click();
  await expect(page.getByText("Order items", { exact: true })).toBeVisible();
  await expect(orderImage.first()).toBeVisible();
  await page.goto("/admin/enquiries");
  await expect(page.getByText("Is this item available?")).toBeVisible();
  await button("Mark resolved").click();
  await expect(button("Reopen")).toBeVisible();
  await page.reload();
  await button("Reopen").click();
  await expect(button("Mark resolved")).toBeVisible();
  await page.goto("/admin/products");
  await button("Edit").click();
  await button("Add specification").click();
  await page.getByLabel("Attribute", { exact: true }).last().fill("Colour");
  await page.getByLabel("Value", { exact: true }).last().fill("Red, Blue");
  await button("Convert to variants").last().click();
  const prices = page.getByLabel(/^Selling price/);
  await prices.first().fill("390");
  await prices.last().fill("620");
  await page
    .getByLabel(/^Regular price \(/i)
    .last()
    .fill("700");
  for (const n of [1, 2]) {
    await page.getByLabel("Upload Variant " + n + " photos").setInputFiles({
      name: n + ".png",
      buffer: pixel,
      mimeType: "image/png",
    });
  }
  const defaultVariant = page.getByLabel("Default variant");
  await defaultVariant.selectOption({ label: "Colour: Blue" });
  await checkWidth(page, "variant-editor");
  await button("Save changes").click();
  await expect(button("Edit")).toBeVisible();
  await page.reload();
  await button("Edit").click();
  await expect(prices.last()).toHaveValue("620");
  await expect(defaultVariant.locator("option:checked")).toHaveText(
    "Colour: Blue",
  );
  await expect(page.locator(".mediaTile img")).toHaveCount(3);
  await page.context().clearCookies();
  await page.context().addCookies(buyerCookies);
  await page.goto("/shop");
  const card = page
    .locator(".productCard")
    .filter({ hasText: "Test kettle" })
    .first();
  await expect(card).toContainText("620");
  await card.getByRole("button", { name: "Add to cart" }).click();
  const confirmation = page.getByRole("dialog", {
    name: /Continue with this variant/,
  });
  await expect(confirmation).toContainText("Colour: Blue");
  await confirmation.getByRole("button", { name: "Go back" }).click();
  await expect(drawer).toBeHidden();
  await page.goto("/product/test-kettle");
  await expect(
    page.getByRole("button", { name: /Colour: Blue/ }),
  ).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("button", { name: /Colour: Red/ }).click();
  await button("Buy now").click();
  await expect(confirmation).toContainText("Colour: Red");
  await confirmation.getByRole("button", { name: "Go back" }).click();
  const red = await page
    .getByAltText("Test kettle Colour: Red")
    .getAttribute("src");
  await expect(
    page.locator(".productDetails [aria-live=polite]").first(),
  ).toContainText("390");
  await page.getByRole("button", { name: /Colour: Blue/ }).click();
  const blue = await page
    .getByAltText("Test kettle Colour: Blue")
    .getAttribute("src");
  expect(blue).toBeTruthy();
  expect(blue).not.toEqual(red);
  await button("Add to cart").click();
  await expect(confirmation).toContainText("Colour: Blue");
  await confirmation.getByRole("button", { name: "Add to cart" }).click();
  await expect(drawer).toContainText("Colour: Blue");
  await expect(drawer).toContainText("620");
  await expect(drawer.locator("img").first()).toHaveAttribute("src", blue!);
  await drawer.getByRole("link", { name: "View full cart" }).click();
  await summary.getByRole("link", { name: "Checkout" }).click();
  await expect(checkout).toContainText("Colour: Blue");
  await place.click();
  await expect(page.getByText("Order placed", { exact: true })).toBeVisible();
  await expect(orderImage).toHaveAttribute("src", blue!);
  await expect(page.locator("main")).toContainText("620");
});

async function checkWidth(
  page: import("@playwright/test").Page,
  label: string,
) {
  const original = page.viewportSize()!;
  for (const width of [360, 1280]) {
    await page.setViewportSize({ width, height: 800 });
    await page.evaluate(() => document.fonts.ready.then(() => true));
    await expect.soft
      .poll(() => page.evaluate(() => document.documentElement.scrollWidth), {
        message: label + " at " + width,
        timeout: 1500,
      })
      .toBe(width);
    if (process.env.UI_PREVIEW || label === "profile")
      await page.screenshot({
        path: "test-results/" + label + "-" + width + ".jpg",
        animations: "disabled",
      });
  }
  await page.setViewportSize(original);
}

test("public pages, product filters and staff workspaces fit small and large screens", async ({
  page,
}) => {
  test.slow();
  await page.emulateMedia({ reducedMotion: "reduce" });
  for (const slug of [
    "shop",
    "best-sellers",
    "deals",
    "contact",
    "about",
    "privacy",
    "terms",
    "returns",
    "shipping",
    "security",
    "grievance",
    "login",
    "admin/login",
  ]) {
    const response = await page.goto("/" + slug);
    expect(response?.ok(), slug).toBeTruthy();
    await expect(page.locator("main h1").first()).toBeVisible();
    await checkWidth(page, slug.replace("/", "-"));
    if (slug === "shop") {
      await page.goto("/shop?available=true");
      await page.getByRole("button", { name: "Remove In stock" }).click();
      await expect(page).not.toHaveURL(/available/);
    }
  }
  await page
    .getByLabel("Email address", { exact: true })
    .fill("owner@example.org");
  await page
    .getByLabel("Password", { exact: true })
    .fill("fixture-only-password");
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(page.locator(".metrics")).toBeVisible();
  await page.setViewportSize({ width: 360, height: 800 });
  await page.getByRole("button", { name: /Quick find/ }).click();
  await page
    .getByRole("dialog", { name: "Quick find" })
    .getByRole("link", { name: /Low stock/ })
    .click();
  await expect(page.locator("select[name=stock]")).toHaveValue("low");
  await page.locator(".staffToggle").click();
  await expect(page.locator("#admin-navigation")).toBeVisible();
  await page.locator("#admin-navigation [href='/admin/settings']").click();
  await expect(page.locator(".editor")).toBeVisible();
  await page.keyboard.press("Control+k");
  const dialog = page.getByRole("dialog", { name: "Quick find" });
  await dialog.getByRole("searchbox").fill("Add coupon");
  await page.keyboard.press("ArrowDown");
  await expect(
    dialog.getByRole("link", { name: /^Add coupon/i }),
  ).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("heading", { name: "New coupon" })).toBeVisible();
  if (process.env.UI_PREVIEW) {
    const { readFileSync } = await import("node:fs");
    const script = readFileSync("../mobile/Drawer.tsx", "utf8")
      .split("export const menuScript = `")[1]
      .split("`;")[0];
    await page.evaluate(
      () =>
        Object.assign(window, {
          ReactNativeWebView: {
            postMessage: (value: string) => {
              document.body.dataset.native = value;
            },
          },
        }) && true,
    );
    await page.evaluate(script);
    await expect(page.locator(".adminShell>aside")).toBeHidden();
    await expect(page.locator(".adminShell>aside button").first()).toHaveText(
      "Sign out",
    );
    await expect(page.locator("body")).toHaveAttribute(
      "data-native",
      /settings/,
    );
  }
  for (const section of [
    "settings",
    "dashboard",
    "products",
    "orders",
    "categories",
    "coupons",
    "deals",
    "banners",
    "customers",
    "enquiries",
    "reviews",
    "inventory",
  ]) {
    await page.goto("/admin/" + section);
    await expect(page.locator(".staffContent>h1")).toHaveText(section);
    await expect(page.locator(".staffContent .loadingSurface")).toHaveCount(0);
    await expect(page.getByText("Retry", { exact: true })).toHaveCount(0);
    await checkWidth(page, "admin-" + section);
    if (section === "products" || section === "orders") {
      for (const width of [360, 820, 1280]) {
        await page.setViewportSize({ width, height: 800 });
        if (section === "products") {
          const grid = page.locator(".recordGrid");
          await expect
            .poll(() => grid.evaluate((el) => el.scrollWidth - el.clientWidth))
            .toBeLessThanOrEqual(1);
          const active = grid.locator('[data-field="active"] span').first();
          await expect(active).toBeVisible();
          expect(
            await active.evaluate((el) => {
              const a = el.getBoundingClientRect(),
                b = el
                  .closest("tr")!
                  .querySelector(".recordActions")!
                  .getBoundingClientRect();
              return a.right <= b.left || a.bottom <= b.top;
            }),
          ).toBeTruthy();
        }
        const actions = page.locator(".recordActions").first();
        await expect(actions).toBeVisible();
        const bounds = await actions.evaluate((el) =>
          Array.from(el.children, (btn) => {
            const r = btn.getBoundingClientRect();
            return [r.top, r.bottom, r.left, r.right];
          }),
        );
        expect(new Set(bounds.map((r) => r[0])).size).toBe(1);
        expect(new Set(bounds.map((r) => r[1])).size).toBe(1);
        for (const r of bounds) {
          expect(r[2]).toBeGreaterThanOrEqual(0);
          expect(r[3]).toBeLessThanOrEqual(width);
        }
      }
    }
    if (section === "banners") {
      await page
        .locator(".recordGrid tr")
        .filter({ hasText: "Test campaign one" })
        .getByRole("button", { name: "Edit" })
        .click();
      const desktop = page.locator("select[name=desktopPosition]");
      const mobile = page.locator("select[name=mobilePosition]");
      await desktop.selectOption("right");
      await mobile.selectOption("top");
      await page.locator("input[name=cta]").fill("Browse now");
      await expect(
        page.locator(".bannerMock[data-device=desktop]"),
      ).toHaveAttribute("data-side", "right");
      await expect(
        page.locator(".bannerMock[data-device=mobile]"),
      ).toHaveAttribute("data-mobile", "top");
      await page.getByRole("button", { name: "Save changes" }).click();
      await expect(page.getByText("Changes saved")).toBeVisible();
      await page.reload();
      await page
        .locator(".recordGrid tr")
        .filter({ hasText: "Test campaign one" })
        .getByRole("button", { name: "Edit" })
        .click();
      await expect(desktop).toHaveValue("right");
      await expect(mobile).toHaveValue("top");
    }
  }
  await page.goto("/admin/products");
  const kettle = page.locator(".recordGrid tr").filter({ hasText: "KET-1" });
  await kettle.getByRole("button", { name: "Delete product" }).click();
  const confirmDelete = page.getByRole("dialog", {
    name: /Delete Test kettle/,
  });
  await confirmDelete.getByRole("button", { name: "Go back" }).click();
  await kettle.getByRole("button", { name: "Edit", exact: true }).click();
  await page.getByRole("button", { name: "Delete product" }).first().click();
  await confirmDelete.getByRole("button", { name: "Delete product" }).click();
  await expect(
    page.getByText("Product deleted", { exact: true }),
  ).toBeVisible();
  await expect(kettle).toHaveCount(0);
  await page.goto("/admin/orders");
  await expect(page.locator(".recordGrid")).toContainText("Test kettle");
});
