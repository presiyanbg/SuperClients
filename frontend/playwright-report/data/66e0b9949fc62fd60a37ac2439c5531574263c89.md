# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: notebook.spec.ts >> completion reflections appear in the client notebook and inform estimates
- Location: e2e/notebook.spec.ts:7:1

# Error details

```
Error: expect(locator).toBeVisible() failed

Locator: getByRole('heading', { name: 'How did it go?' })
Expected: visible
Timeout: 5000ms
Error: element(s) not found

Call log:
  - Expect "toBeVisible" getByRole('heading', { name: 'How did it go?' }) with timeout 5000ms
  - waiting for getByRole('heading', { name: 'How did it go?' })

```

```yaml
- region "Notifications alt+T"
- 'dialog "Seeded Client · #101"':
  - button "Close"
  - 'heading "Seeded Client · #101" [level=2]'
  - paragraph: Seeded Calendar Task
  - text: In Progress High
  - button "Edit task"
  - text: Scheduled Monday, September 7 · 10am–1pm Due Monday, September 7
  - heading "Add payment" [level=4]
  - textbox "Payment label":
    - /placeholder: Deposit
  - textbox "Payment amount":
    - /placeholder: "500.00"
  - textbox "Payment date": 2026-09-07
  - checkbox "Mark as paid"
  - text: Mark as paid
  - button "Add payment"
  - heading "Payments" [level=4]
  - list:
    - listitem:
      - text: Seeded Payment 2026-06-15 $150.00
      - button "Paid" [pressed]
      - button "Remove Seeded Payment"
  - heading "Add expense" [level=4]
  - textbox "Expense label":
    - /placeholder: Paper stock
  - textbox "Amount":
    - /placeholder: "48.00"
  - textbox "Date": 2026-09-07
  - button "Materials"
  - button "Travel"
  - button "Printing"
  - button "Software"
  - button "Other"
  - button "Add expense"
  - heading "Expenses" [level=4]
  - list:
    - listitem:
      - text: Seeded Expense Materials · 2026-06-16 $40.00
      - button "Due"
      - button "Remove Seeded Expense"
  - paragraph: Spend
  - paragraph: $40.00
```

# Test source

```ts
  1  | import { test, expect, resetDatabase } from "./fixtures";
  2  | 
  3  | test.beforeAll(async ({ browserName: _browserName }, testInfo) =>
  4  |   resetDatabase(testInfo.project.use.baseURL as string),
  5  | );
  6  | 
  7  | test("completion reflections appear in the client notebook and inform estimates", async ({
  8  |   page,
  9  | }) => {
  10 |   await page.goto("/calendar");
  11 |   await page
  12 |     .getByRole("checkbox", { name: "Mark Seeded Calendar Task as done" })
  13 |     .click();
  14 |   await expect(
  15 |     page.getByRole("heading", { name: "How did it go?" }),
> 16 |   ).toBeVisible();
     |     ^ Error: expect(locator).toBeVisible() failed
  17 |   await page
  18 |     .getByLabel("Was the time as planned?")
  19 |     .selectOption({ label: "More than planned (3.5h)" });
  20 |   await page
  21 |     .getByLabel("Add a note (optional)")
  22 |     .fill("Needed an extra revision.");
  23 |   await page.getByRole("button", { name: "Save note" }).click();
  24 |   await expect(
  25 |     page.getByRole("heading", { name: "How did it go?" }),
  26 |   ).toHaveCount(0);
  27 | 
  28 |   await page.goto("/clients");
  29 |   await expect(page.getByRole("button", { name: "Time Dreamer" })).toBeVisible();
  30 |   await page.getByRole("button", { name: "Time Dreamer" }).click();
  31 |   await expect(
  32 |     page.getByText(
  33 |       "Always expecting the task to take less time than it actually does. 😅",
  34 |     ),
  35 |   ).toBeVisible();
  36 |   await page
  37 |     .getByRole("button", { name: "Open details for Seeded Client" })
  38 |     .click();
  39 |   await expect(page.getByRole("button", { name: "Time Dreamer" })).toBeVisible();
  40 |   await expect(page.getByText("Needed an extra revision.")).toBeVisible();
  41 |   await page.getByRole("link", { name: "View all" }).click();
  42 |   await expect(page).toHaveURL(/\/clients\/.*\/notebook/);
  43 |   await expect(
  44 |     page.getByText("Client Insights & Task Reflections"),
  45 |   ).toBeVisible();
  46 |   await expect(page.getByText("Actual 3.5h")).toBeVisible();
  47 | 
  48 |   await page.getByRole("button", { name: "Add note" }).click();
  49 |   await page
  50 |     .getByRole("textbox", { name: "Note" })
  51 |     .fill("Remember the revised approval process.");
  52 |   await page.getByRole("button", { name: "Save note" }).click();
  53 |   await expect(
  54 |     page.getByText("Remember the revised approval process."),
  55 |   ).toBeVisible();
  56 | 
  57 |   await page.getByRole("link", { name: "Notebook" }).click();
  58 |   await expect(page).toHaveURL(/\/notebook$/);
  59 |   await expect(page.getByLabel("Filter by client")).toHaveValue("all");
  60 |   await page
  61 |     .getByLabel("Filter by client")
  62 |     .selectOption({ label: "Seeded Client" });
  63 |   await expect(
  64 |     page.getByText("Remember the revised approval process."),
  65 |   ).toBeVisible();
  66 | 
  67 |   await page.goto("/tasks");
  68 |   await page.getByRole("button", { name: "New task" }).click();
  69 |   const taskDialog = page.getByRole("dialog", { name: "New task" });
  70 |   await taskDialog
  71 |     .locator("select")
  72 |     .first()
  73 |     .selectOption({ label: "Seeded Client" });
  74 |   await taskDialog.getByLabel("Title").fill("Seeded Calendar Task");
  75 |   await expect(
  76 |     page.getByText("Past tasks like this took ~3.5h for this client."),
  77 |   ).toBeVisible();
  78 |   await taskDialog.getByRole("button", { name: "Use 3.5h" }).click();
  79 |   await expect(
  80 |     taskDialog.getByRole("spinbutton", { name: /Duration/ }),
  81 |   ).toHaveValue("3.5");
  82 | });
  83 | 
```