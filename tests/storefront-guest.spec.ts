import { test, expect } from "@playwright/test";
test("guest verifies email only after delivery and payment", async ({
  page,
  request,
}) => {
  const api = "http://localhost:3310/api/v1/";
  async function post(path: string, data: object) {
    const r = await request.post(api + path, {
      headers: { "x-bhavyta": "1" },
      data,
    });
    const result = await r.json();
    expect(r.ok(), JSON.stringify(result)).toBeTruthy();
    return result.data;
  }
  await post("admin/auth/login", {
    email: "owner@example.org",
    password: "fixture-only-password",
  });
  const category = await post("admin/categories", {
    name: "Guest category",
    slug: "guest-category",
  });
  const settings = await request.put(api + "admin/settings", {
    headers: { "x-bhavyta": "1" },
    data: {
      delivery: 4000,
      freeAbove: 20000,
      lowStock: 1,
      taxBps: 0,
      cod: true,
      codMinimum: 15000,
      rewardMinimum: 15000,
      rewardPercent: 10,
      onlinePercent: 10,
      suggestionCount: 1,
    },
  });
  expect(settings.ok()).toBeTruthy();
  await post("admin/products", {
    category: category._id,
    name: "Guest soap",
    sku: "GST002",
    price: 3000,
    regularPrice: 3500,
    stock: 2,
  });
  await post("admin/products", {
    category: category._id,
    name: "Guest towel",
    slug: "guest-towel",
    sku: "GST001",
    price: 12000,
    regularPrice: 13000,
    stock: 3,
  });
  await page.route("https://api.postalpincode.in/**", (r) => r.abort());
  const homeHtml = await (await request.get("/")).text();
  expect(homeHtml).toContain(
    "<title>Kitchen Tools &amp; Home Essentials | Bhavyta Enterprises</title>",
  );
  expect(homeHtml).toContain('"@type":"OnlineStore"');
  const productHtml = await (
    await request.get("/product/guest-towel?move=1")
  ).text();
  expect(productHtml).toContain("<h1>Guest towel</h1>");
  expect(productHtml).toContain(
    'rel="canonical" href="http://localhost:3311/product/guest-towel"',
  );
  const schema = productHtml.match(
    /<script type="application\/ld\+json">(.*?)<\/script>/,
  );
  expect(JSON.parse(schema![1])["@graph"][0]).toMatchObject({
    "@type": "Product",
    sku: "GST001",
    offers: {
      price: "120.00",
      priceCurrency: "INR",
      availability: "https://schema.org/InStock",
    },
  });
  const shopHtml = await (
    await request.get("/shop?category=" + category._id)
  ).text();
  expect(shopHtml).toContain('href="/product/guest-towel"');
  expect(shopHtml).toContain("Guest category");
  expect(await (await request.get("/shop?q=towel")).text()).toContain(
    "noindex",
  );
  const sitemap = await (await request.get("/sitemap.xml")).text();
  expect(sitemap).toContain("/product/guest-towel</loc>");
  expect(sitemap).toContain("/shop?category=" + category._id + "</loc>");
  let sent = 0;
  page.on("request", (r) => {
    if (r.url().endsWith("auth/send-otp")) sent++;
  });
  await page.goto("/product/guest-towel");
  await page.waitForLoadState("networkidle");
  await page
    .getByRole("button", { name: "Add to cart", exact: true })
    .first()
    .click();
  const drawer = page.getByRole("dialog", { name: "Your Cart" });
  await expect(
    drawer.getByRole("status").filter({ hasText: /30 more/ }),
  ).toBeVisible();
  await drawer.screenshot({ path: "test-results/cart-progress.jpg" });
  await drawer
    .getByRole("button", { name: "Increase Guest towel quantity" })
    .click();
  await expect(drawer.getByText(/Free shipping unlocked/)).toBeVisible();
  await expect(drawer.getByText(/You save .*24/)).toBeVisible();
  await drawer
    .getByRole("button", { name: "Decrease Guest towel quantity" })
    .click();
  await expect(drawer.getByText(/30 more/)).toBeVisible();
  await drawer.getByRole("link", { name: "Checkout", exact: true }).click();
  await page.setViewportSize({ width: 360, height: 740 });
  await expect(page.getByLabel("Full name", { exact: true })).toBeInViewport();
  await expect(page.getByText("Continue to payment")).toBeInViewport();
  await page.screenshot({
    path: "test-results/delivery-mobile.jpg",
    animations: "disabled",
  });
  for (const [field, value] of Object.entries({
    fullName: "Guest Buyer",
    mobile: "9876543211",
    house: "12",
    address: "Test Road",
    pincode: "400001",
    city: "Mumbai",
    state: "Maharashtra",
  }))
    await page.locator('input[name="' + field + '"]').fill(value);
  await page.getByText("Continue to payment").click();
  await page.getByText("Edit details").click();
  await expect(page.getByLabel("Full name", { exact: true })).toHaveValue(
    "Guest Buyer",
  );
  await page.getByText("Continue to payment").click();
  await expect(page.getByText("Cash on delivery")).toBeVisible();
  await expect(
    page.getByRole("radio", { name: /Cash on delivery/ }),
  ).toBeDisabled();
  await expect(page.getByText(/more for 10% off/)).toBeVisible();
  await page.getByRole("button", { name: "Add Guest soap" }).click();
  await expect(page.getByText(/10% off unlocked/)).toBeVisible();
  await expect(page.getByText(/50 more for free shipping/)).toBeVisible();
  await expect(
    page.getByRole("radio", { name: /Cash on delivery/ }),
  ).toBeChecked();
  await page.getByText("Continue to email verification").click();
  await page
    .getByLabel("Email address", { exact: true })
    .fill("guest@example.org");
  expect(sent).toBe(0);
  await page.getByText("Send verification code").click();
  const otp = page.getByLabel("Verification code", { exact: true });
  await expect(otp).toBeVisible();
  const code = await (
    await request.get("http://localhost:3310/guest-code")
  ).text();
  await otp.fill(code);
  await page.getByRole("button", { name: /Verify & Place order/ }).click();
  await expect(page).toHaveURL(/account\/orders\//);
  await expect(page.getByText(/Test Road/).first()).toBeVisible();
});
