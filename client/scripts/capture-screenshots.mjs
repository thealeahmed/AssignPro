import { chromium } from "playwright";

const baseUrl = "http://localhost:5173";
const screenshotDir = "D:/EDM Project/screenshots";

const clickAndSettle = async (page, selector) => {
  await page.click(selector);
  await page.waitForTimeout(1500);
};

const run = async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  page.on("dialog", async (dialog) => {
    await dialog.accept();
  });

  await page.goto(baseUrl);
  await page.screenshot({ path: `${screenshotDir}/01-product-catalog.png`, fullPage: true });

  await page.goto(`${baseUrl}/login`);
  await page.screenshot({ path: `${screenshotDir}/02-login-page.png`, fullPage: true });

  await page.goto(`${baseUrl}/register`);
  await page.screenshot({ path: `${screenshotDir}/03-register-page.png`, fullPage: true });

  await page.goto(`${baseUrl}/login`);
  await page.fill('input[name="email"]', "admin@gasp.com");
  await page.fill('input[name="password"]', "Admin@123");
  await clickAndSettle(page, 'button:has-text("Login")');

  await page.click('a:has-text("View details")');
  await page.waitForURL(/\/products\//);
  await page.screenshot({ path: `${screenshotDir}/04-product-details.png`, fullPage: true });

  await page.click('button:has-text("Add to order cart")');
  await page.waitForTimeout(800);
  await page.evaluate(async () => {
    const token = localStorage.getItem("token");
    if (!token) return;
    const productsRes = await fetch("http://localhost:5000/api/products");
    const products = await productsRes.json();
    if (!products?.length) return;
    await fetch("http://localhost:5000/api/cart/add", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        authorization: `Bearer ${token}`
      },
      body: JSON.stringify({ productId: products[0]._id, quantity: 1 })
    });
  });
  await page.goto(`${baseUrl}/cart`);
  await page.screenshot({ path: `${screenshotDir}/05-cart-with-item.png`, fullPage: true });

  await page.evaluate(async () => {
    const token = localStorage.getItem("token");
    if (!token) return;
    await fetch("http://localhost:5000/api/orders", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        authorization: `Bearer ${token}`
      }
    });
  });
  await page.reload();
  await page.waitForTimeout(700);
  await page.screenshot({ path: `${screenshotDir}/06-order-placed-cart.png`, fullPage: true });

  await page.goto(`${baseUrl}/orders`);
  await page.screenshot({ path: `${screenshotDir}/07-orders-page.png`, fullPage: true });

  await page.goto(`${baseUrl}/`);
  await clickAndSettle(page, 'button:has-text("Logout")');
  await page.goto(`${baseUrl}/login`);
  await page.fill('input[name="email"]', "admin@gasp.com");
  await page.fill('input[name="password"]', "Admin@123");
  await clickAndSettle(page, 'button:has-text("Login")');

  await page.goto(`${baseUrl}/admin/products`);
  await page.screenshot({ path: `${screenshotDir}/08-admin-products-page.png`, fullPage: true });

  await page.fill('input[name="name"]', "Computer Networks Lab Assignment");
  await page.fill('textarea[name="description"]', "Packet tracing, OSI model mapping, and topology report support.");
  await page.fill('input[name="category"]', "IT");
  await page.fill('input[name="price"]', "66");
  await page.fill('input[name="stock"]', "50");
  await page.click('button:has-text("Add service")');
  await page.waitForTimeout(900);
  await page.screenshot({ path: `${screenshotDir}/09-admin-add-product.png`, fullPage: true });

  const firstEditButton = page.locator('button:has-text("Edit")').first();
  await firstEditButton.click();
  await page.fill('input[placeholder="Base fee"]', "69");
  await page.click('button:has-text("Update service")');
  await page.waitForTimeout(900);
  await page.screenshot({ path: `${screenshotDir}/10-admin-update-product.png`, fullPage: true });

  await page.click('button:has-text("Delete")');
  await page.waitForTimeout(900);
  await page.screenshot({ path: `${screenshotDir}/11-admin-delete-product.png`, fullPage: true });

  await browser.close();
};

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
