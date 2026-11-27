import { test, expect, type Page } from "@playwright/test";

const stamp = Date.now();
const email = `owner${stamp}@e2e.pk`;

async function signUp(page: Page) {
  await page.goto("/register");
  await page.getByLabel("Business name").fill(`E2E Traders ${stamp}`);
  await page.getByLabel("Your name").fill("Eve Tester");
  await page.getByLabel("Work email").fill(email);
  await page.getByLabel("Password").fill("StrongPass123");
  await page.getByRole("button", { name: "Create workspace" }).click();
  await expect(page).toHaveURL(/dashboard/);
}

test("unauthenticated users are sent to sign in", async ({ page }) => {
  await page.goto("/dashboard");
  await expect(page).toHaveURL(/login/);
});

test("wrong password shows a clear error", async ({ page }) => {
  await page.goto("/login");
  await page.getByLabel("Email").fill("nobody@example.com");
  await page.getByLabel("Password").fill("wrongpassword");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByRole("alert").filter({ hasText: "incorrect" })).toBeVisible();
});

test.describe.serial("full workflow", () => {
  let page: Page;
  test.beforeAll(async ({ browser }) => { page = await (await browser.newContext()).newPage(); await signUp(page); });
  test.afterAll(async () => { await page.close(); });

  test("add a product through the UI", async () => {
    await page.goto("/products");
    await page.getByRole("button", { name: "Add product" }).first().click();
    await page.getByLabel("Product name").fill("Zenith Air Cooler");
    await page.getByLabel("Price").fill("32500");
    await page.getByLabel("Units in stock").fill("9");
    await page.getByRole("button", { name: "Add product" }).last().click();
    await expect(page.getByText("Product added")).toBeVisible();
    await expect(page.getByRole("cell", { name: /Zenith Air Cooler/ })).toBeVisible();
  });

  test("configure an inbound number", async () => {
    await page.goto("/inbound");
    await page.getByRole("button", { name: "Add number" }).first().click();
    await page.getByLabel("Phone number").fill(`+9221${String(stamp).slice(-8)}`);
    await page.getByLabel("Opens (hour, 0 to 23)").fill("0");
    await page.getByLabel("Closes (hour, 1 to 24)").fill("24");
    await page.getByRole("button", { name: "Add number" }).last().click();
    await expect(page.getByText("Number added")).toBeVisible();
  });

  test("take an incoming test call: price comes from the product record, Urdu is understood, opt-out ends the call", async () => {
    await page.goto("/monitor/incoming");
    await page.getByRole("button", { name: "Receive call" }).click();
    const log = page.getByRole("log", { name: "Call transcript" });
    await expect(log).toContainText("AI assistant");
    const say = async (t: string) => { await page.getByLabel("Caller says").fill(t); await page.getByLabel("Send").click(); };
    await say("What is the price of Zenith Air Cooler?");
    await expect(log).toContainText("32,500");
    await expect(log).toContainText("Read product record");
    await say("Zenith Air Cooler ki qeemat kya hai");
    await expect(log).toContainText("qeemat 32,500 PKR hai");
    await say("Do you sell flying carpets?");
    await expect(log).toContainText(/verified information|not sure I understood/);
    await say("please do not call me again");
    await expect(page.getByText("Call finished")).toBeVisible();
    await page.goto("/suppression");
    await expect(page.getByRole("cell", { name: /\+92/ }).first()).toBeVisible();
  });

  test("call appears in history with its transcript", async () => {
    await page.goto("/calls");
    await page.getByRole("link", { name: /Unknown caller|Caller/ }).first().click();
    await expect(page.getByRole("heading", { name: "Transcript" })).toBeVisible();
    await expect(page.getByText("Simulated call")).toBeVisible();
  });

  test("pipeline and knowledge pages render empty states without errors", async () => {
    await page.goto("/pipeline");
    await expect(page.getByText("No leads yet")).toBeVisible();
    await page.goto("/knowledge");
    await expect(page.getByText("No documents yet")).toBeVisible();
  });

  test("viewer role cannot see admin pages or write controls", async ({ browser }) => {
    await page.goto("/admin/users");
    await page.getByRole("button", { name: "Add user" }).click();
    await page.getByLabel("Full name").fill("Vic Viewer");
    await page.getByLabel("Email").fill(`viewer${stamp}@e2e.pk`);
    await page.getByLabel("Temporary password").fill("StrongPass123");
    await page.getByLabel("Role", { exact: true }).selectOption("viewer");
    await page.getByRole("button", { name: "Add user" }).last().click();
    await expect(page.getByText("User added")).toBeVisible();
    const ctx = await browser.newContext(); const v = await ctx.newPage();
    await v.goto("/login"); await v.getByLabel("Email").fill(`viewer${stamp}@e2e.pk`); await v.getByLabel("Password").fill("StrongPass123"); await v.getByRole("button", { name: "Sign in" }).click();
    await expect(v).toHaveURL(/dashboard/);
    await expect(v.getByRole("link", { name: "Audit logs" })).toHaveCount(0);
    await v.goto("/customers");
    await expect(v.getByRole("button", { name: /Add customer/ })).toHaveCount(0);
    await ctx.close();
  });
});
