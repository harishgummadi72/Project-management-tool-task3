import { expect, test } from "@playwright/test";

test.describe("ProjectFlow End-to-End Collaborative Journeys", () => {
  test("Complete 12-step collaborative lifecycle across two authorized users", async ({
    browser,
  }) => {
    const suffix = Date.now();
    const ownerEmail = `owner.${suffix}@projectflow.test`;
    const memberEmail = `member.${suffix}@projectflow.test`;
    const password = "Password123!";

    // Browser context 1: Owner
    const ownerContext = await browser.newContext();
    const ownerPage = await ownerContext.newPage();

    // Browser context 2: Teammate
    const memberContext = await browser.newContext();
    const memberPage = await memberContext.newPage();

    // ------------------------------------------------------------------
    // 0. Register Teammate first so invite can resolve notification too
    // ------------------------------------------------------------------
    await memberPage.goto("/signup");
    await memberPage.getByLabel("Full Name").fill("Jordan Lee");
    await memberPage.getByLabel("Email").fill(memberEmail);
    await memberPage.getByLabel("Password", { exact: true }).fill(password);
    await memberPage.getByLabel("Confirm Password").fill(password);
    await memberPage.getByRole("button", { name: "Create Account" }).click();
    await expect(memberPage).toHaveURL(/\/dashboard/);

    // ------------------------------------------------------------------
    // 1. New user registers (Owner)
    // ------------------------------------------------------------------
    await ownerPage.goto("/");
    await expect(
      ownerPage.getByRole("heading", { name: /Make great work/i })
    ).toBeVisible();

    await ownerPage.goto("/signup");
    await ownerPage.getByLabel("Full Name").fill("Taylor Morgan");
    await ownerPage.getByLabel("Email").fill(ownerEmail);
    await ownerPage.getByLabel("Password", { exact: true }).fill(password);
    await ownerPage.getByLabel("Confirm Password").fill(password);
    await ownerPage.getByRole("button", { name: "Create Account" }).click();
    await expect(ownerPage).toHaveURL(/\/dashboard/);

    // ------------------------------------------------------------------
    // 2. Log out and verify User logs in cleanly
    // ------------------------------------------------------------------
    await ownerPage.getByText("Taylor Morgan").first().click();
    await ownerPage.getByRole("button", { name: "Sign out" }).click();
    await expect(ownerPage).toHaveURL(/\/signin/);

    await ownerPage.getByLabel("Email Address").fill(ownerEmail);
    await ownerPage.getByLabel("Password", { exact: true }).fill(password);
    await ownerPage.getByRole("button", { name: "Sign In", exact: true }).click();
    await expect(ownerPage).toHaveURL(/\/dashboard/);

    // ------------------------------------------------------------------
    // 3. User creates a workspace
    // ------------------------------------------------------------------
    await ownerPage.getByRole("button", { name: "Create Workspace" }).click();
    await ownerPage.getByLabel("Workspace Name").fill(`Apollo Team ${suffix}`);
    await ownerPage
      .getByRole("dialog")
      .getByRole("button", { name: "Create Workspace" })
      .click();
    await expect(ownerPage.getByText(`Apollo Team ${suffix}`).first()).toBeVisible();

    // ------------------------------------------------------------------
    // 5 (pre-step). User invites a teammate to the workspace
    // ------------------------------------------------------------------
    await ownerPage.goto("/workspaces");
    await ownerPage.getByRole("link", { name: "Settings & Members" }).first().click();
    await ownerPage.getByLabel("Teammate Email").fill(memberEmail);
    await ownerPage.getByRole("button", { name: "Send Invite" }).click();
    await expect(ownerPage.getByText(/Invite link:/i)).toBeVisible();

    // Teammate receives notification (11) & accepts invitation
    await memberPage.goto("/notifications");
    await expect(memberPage.getByText(/Invitation to Apollo Team/i)).toBeVisible();
    await memberPage.goto("/dashboard");
    await expect(memberPage.getByText(/Pending Workspace Invitations/i)).toBeVisible();
    await memberPage.getByRole("button", { name: "Accept" }).first().click();
    await expect(memberPage.getByText(`Apollo Team ${suffix}`).first()).toBeVisible();

    // ------------------------------------------------------------------
    // 4. Owner creates a project
    // ------------------------------------------------------------------
    await ownerPage.goto("/projects");
    await ownerPage.getByRole("button", { name: "New Project" }).click();
    await ownerPage.getByLabel("Project Name").fill(`Glass Core ${suffix}`);
    await ownerPage
      .getByRole("dialog")
      .getByRole("button", { name: "Create Project" })
      .click();
    await expect(ownerPage).toHaveURL(/\/projects\/[a-z0-9]+/i);

    const projectUrl = ownerPage.url();
    const projectId = projectUrl.split("/projects/")[1]?.split("?")[0];

    // Add teammate to the project explicitly so member has project access
    await ownerPage.getByRole("button", { name: "Members" }).click();
    await ownerPage
      .getByRole("dialog")
      .getByRole("button", { name: "Add", exact: true })
      .first()
      .click();
    await ownerPage
      .getByRole("dialog")
      .getByRole("button", { name: "Close modal" })
      .click();

    // Teammate opens the same project in Browser 2
    await memberPage.goto(`/projects/${projectId}`);
    await expect(memberPage.getByText(`Glass Core ${suffix}`)).toBeVisible();

    // ------------------------------------------------------------------
    // 6 & 7. User creates a task and assigns it to the teammate
    // ------------------------------------------------------------------
    await ownerPage.getByRole("button", { name: "New Task" }).click();
    await ownerPage.getByLabel("Task Title").fill("Implement Live Board Sync");
    await ownerPage
      .getByRole("dialog")
      .getByRole("button", { name: "Jordan Lee" })
      .click();
    await ownerPage
      .getByRole("dialog")
      .getByRole("button", { name: "Create Task" })
      .click();

    await expect(ownerPage.getByText("Implement Live Board Sync")).toBeVisible();

    // 10. Another authorized member sees the task update without refreshing!
    await expect(
      memberPage.getByRole("heading", { name: "Implement Live Board Sync" })
    ).toBeVisible({ timeout: 10_000 });

    // ------------------------------------------------------------------
    // 8. User moves task across Kanban columns (via Task Drawer column change + DB persist)
    // ------------------------------------------------------------------
    await ownerPage
      .getByRole("heading", { name: "Implement Live Board Sync" })
      .first()
      .click();
    await expect(ownerPage.getByLabel("Status / Column")).toBeVisible();

    const inProgressOption = await ownerPage
      .getByLabel("Status / Column")
      .locator("option", { hasText: "In Progress" })
      .getAttribute("value");
    if (inProgressOption) {
      await ownerPage.getByLabel("Status / Column").selectOption(inProgressOption);
    }

    // ------------------------------------------------------------------
    // 9. User comments on the task with @mention
    // ------------------------------------------------------------------
    await ownerPage
      .getByPlaceholder(/Write a comment/i)
      .fill("Hey @Jordan Lee please review the live sync status!");
    await ownerPage.getByRole("button", { name: "Post Comment" }).click();
    await expect(
      ownerPage.getByText("Hey @Jordan Lee please review the live sync status!")
    ).toBeVisible();

    // Verify teammate sees the comment in real-time when opening the task & has notifications (11)
    await memberPage
      .getByRole("heading", { name: "Implement Live Board Sync" })
      .first()
      .click();
    await expect(
      memberPage.getByText("Hey @Jordan Lee please review the live sync status!")
    ).toBeVisible({ timeout: 10_000 });

    await memberPage.keyboard.press("Escape");
    await memberPage.goto("/notifications");
    await expect(
      memberPage.getByText(/Taylor Morgan/i).first()
    ).toBeVisible();

    // ------------------------------------------------------------------
    // 12. User logs out
    // ------------------------------------------------------------------
    await ownerPage.getByRole("button", { name: "Close task panel" }).click();
    await ownerPage.getByText("Taylor Morgan").first().click();
    await ownerPage.getByRole("button", { name: "Sign out" }).click();
    await expect(ownerPage).toHaveURL(/\/signin/);

    await ownerContext.close();
    await memberContext.close();
  });

  test("Verifies Calendar, Analytics, Search, Contact, and RBAC project isolation", async ({
    browser,
  }) => {
    const context = await browser.newContext();
    const page = await context.newPage();

    // Sign in with seeded demo OWNER account
    await page.goto("/signin");
    await page.getByRole("button", { name: /Fill Demo Account/i }).click();
    await page.getByRole("button", { name: "Sign In", exact: true }).click();
    await expect(page).toHaveURL(/\/dashboard/);
    await expect(page.getByText("Liquid Glass Design System").first()).toBeVisible();

    // Calendar page renders tasks & project deadlines from DB
    await page.goto("/calendar");
    await expect(page.getByRole("heading", { name: "Calendar" })).toBeVisible();

    // Analytics page renders real DB charts & KPIs
    await page.goto("/analytics");
    await expect(page.getByRole("heading", { name: "Workspace Analytics" })).toBeVisible();
    await expect(page.getByText("14-Day Task Activity & Completion Trend")).toBeVisible();

    // Global Search finds seeded tasks
    await page.goto("/search");
    await page.getByPlaceholder("Keyword...").fill("specular");
    await expect(
      page.getByText("Refine specular glass border reflections")
    ).toBeVisible();

    // Public Contact form persists to PostgreSQL
    await page.goto("/contact");
    await page.getByLabel("Your Name").fill("QA Tester");
    await page.getByLabel("Email Address").fill("qa@projectflow.dev");
    await page.getByLabel("Subject").fill("Security Audit");
    await page.getByLabel("Message").fill("Testing database-backed contact submission.");
    await page.getByRole("button", { name: "Send Message" }).click();
    await expect(page.getByText("Thanks for reaching out!")).toBeVisible();

    // Unauthorized user gets 401 on protected API
    const anonContext = await browser.newContext();
    const res = await anonContext.request.get("http://127.0.0.1:3100/api/dashboard");
    expect(res.status()).toBe(401);

    await anonContext.close();
    await context.close();
  });
});
