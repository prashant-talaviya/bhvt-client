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
  await page.screenshot({ path: "test-results/desktop.jpg" });
  await page.getByRole("button", { name: "Next slide" }).click();
  await expect(page.getByText("Test campaign two")).toBeVisible();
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
  await button("Save changes").click();
  await expect(page.getByRole("cell", { name: "Test kettle" })).toBeVisible();
  await expect(
    page.getByLabel("Deals of the Day for Test kettle"),
  ).toBeChecked();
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
  await expect(page.locator(".featureStrip")).toContainText("Stainless steel");
  await expect(page.locator(".productCard")).toContainText("10% off");
  await page
    .locator(".productCard")
    .filter({ hasText: "Test kettle" })
    .getByRole("link")
    .click();
  await expect(
    page.getByRole("heading", { name: "Test kettle" }),
  ).toBeVisible();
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
  await page.goto("/track-order");
  await fill("Order number", number);
  await button("Track order").click();
  await expect(page.getByText(/CANCELLED/).first()).toBeVisible();
  await expect(orderImage).toBeVisible();
  await page.goto("/contact");
  await fill("Full name", "Test Buyer");
  await fill("Email address", "buyer@example.org");
  await fill("Mobile number", "9876543210");
  await fill("Subject", "Availability");
  await fill("Message", "Is this item available?");
  await button("Send enquiry").click();
  await expect(page.getByText("Enquiry received")).toBeVisible();
  await page.context().clearCookies();
  await page.context().addCookies(adminCookies);
  await page.goto("/admin/dashboard");
  await expect(orderImage.first()).toBeVisible();
  await page.goto("/admin/orders");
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
});
