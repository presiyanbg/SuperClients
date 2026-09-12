# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: calendar.spec.ts >> unassigned jobs can be dropped into the calendar
- Location: e2e/calendar.spec.ts:63:1

# Error details

```
Error: expect(locator).toBeVisible() failed

Locator: getByLabel('Job calendar').getByText('Seeded Unassigned Job')
Expected: visible
Timeout: 5000ms
Error: element(s) not found

Call log:
  - Expect "toBeVisible" getByLabel('Job calendar').getByText('Seeded Unassigned Job') with timeout 5000ms
  - waiting for getByLabel('Job calendar').getByText('Seeded Unassigned Job')

```

```yaml
- complementary:
  - text: Stickly client care, crafted
  - button "Collapse navigation"
  - navigation:
    - link "Dashboard":
      - /url: /dashboard
    - link "Clients":
      - /url: /clients
    - link "Calendar":
      - /url: /calendar
    - link "Jobs":
      - /url: /jobs
    - link "Finances":
      - /url: /finances
    - link "Statistics":
      - /url: /statistics
    - link "Settings":
      - /url: /settings
    - text: E2E Owner
    - button "Sign out"
- banner:
  - heading "Calendar" [level=1]
  - paragraph: Working hours schedule.
- region "Job calendar":
  - button "Expand calendar"
  - button "New job"
  - button "New moment"
  - button "Previous week"
  - text: Sep · Mon 7 – Fri 11
  - tablist:
    - tab "Day"
    - tab "Week" [selected]
    - tab "Month"
  - button "Next week"
  - text: Mon 7 Tue 8 Wed 9 Thu 10 Fri 11 8am 9am 10am 11am 12pm 1pm 2pm 3pm 4pm
- region "Unassigned weekly jobs":
  - heading "Unassigned jobs" [level=2]
  - text: 1 jobs
  - button "Job number 102 for Seeded Client":
    - heading "Seeded Client" [level=3]
    - paragraph: "#102"
    - paragraph: Seeded Unassigned Job
    - text: High Due Sep 12
- region "Notifications alt+T"
```

# Test source

```ts
  6   | 
  7   | test("calendar renders seeded job and moment in the current work week", async ({
  8   |   page,
  9   | }) => {
  10  |   await page.goto("/calendar");
  11  |   await page.getByRole("tab", { name: "Week" }).click();
  12  |   await expect(
  13  |     page.getByLabel("Job calendar").getByText("Seeded Calendar Job"),
  14  |   ).toBeVisible();
  15  |   await expect(
  16  |     page.getByLabel("Job calendar").getByText("Seeded Medication"),
  17  |   ).toBeVisible();
  18  |   await page.getByRole("tab", { name: "Day" }).click();
  19  |   await expect(page.getByText("Seeded Calendar Job")).toBeVisible();
  20  |   await page.getByRole("tab", { name: "Month" }).click();
  21  |   await expect(page.getByText("Seeded Medication")).toBeVisible();
  22  | });
  23  | 
  24  | test("Pencil long press enters and exits resize mode without console errors", async ({
  25  |   page,
  26  | }) => {
  27  |   const consoleErrors: string[] = [];
  28  |   const captureConsoleError = (message: {
  29  |     type: () => string;
  30  |     text: () => string;
  31  |   }) => {
  32  |     if (message.type() === "error") consoleErrors.push(message.text());
  33  |   };
  34  |   page.on("console", captureConsoleError);
  35  | 
  36  |   await page.goto("/calendar");
  37  |   await page.getByRole("tab", { name: "Week" }).click();
  38  |   const job = page
  39  |     .getByText("Seeded Calendar Job")
  40  |     .locator("xpath=ancestor::button");
  41  |   await job.dispatchEvent("pointerdown", {
  42  |     pointerId: 1,
  43  |     pointerType: "pen",
  44  |   });
  45  |   await page.waitForTimeout(500);
  46  | 
  47  |   const resizeStart = job.getByLabel("Resize job start");
  48  |   await expect(resizeStart).toHaveClass(/opacity-100/);
  49  | 
  50  |   await page.locator("[data-calendar-column]").first().dispatchEvent(
  51  |     "pointerdown",
  52  |     {
  53  |       pointerId: 2,
  54  |       pointerType: "pen",
  55  |     },
  56  |   );
  57  |   await expect(resizeStart).toHaveClass(/opacity-0/);
  58  |   page.off("console", captureConsoleError);
  59  | 
  60  |   expect(consoleErrors).toEqual([]);
  61  | });
  62  | 
  63  | test("unassigned jobs can be dropped into the calendar", async ({ page }) => {
  64  |   await page.goto("/calendar");
  65  |   await page.getByRole("tab", { name: "Week" }).click();
  66  | 
  67  |   const unassignedJob = page.getByText("Seeded Unassigned Job");
  68  |   const source = await unassignedJob.boundingBox();
  69  |   const column = await page.locator("[data-calendar-column]").first().boundingBox();
  70  |   expect(source).not.toBeNull();
  71  |   expect(column).not.toBeNull();
  72  | 
  73  |   const sourcePoint = {
  74  |     clientX: source!.x + source!.width / 2,
  75  |     clientY: source!.y + source!.height / 2,
  76  |   };
  77  |   const destinationPoint = {
  78  |     clientX: column!.x + column!.width / 2,
  79  |     clientY: column!.y + 12,
  80  |   };
  81  | 
  82  |   for (const [phase, point] of [
  83  |     ["start", sourcePoint],
  84  |     ["move", destinationPoint],
  85  |     ["end", destinationPoint],
  86  |   ] as const) {
  87  |     await page.evaluate(
  88  |       ({ phase, point }) => {
  89  |         window.dispatchEvent(
  90  |           new CustomEvent("calendar-unassigned-drag", {
  91  |             detail: {
  92  |               phase,
  93  |               id: "10000000-0000-4000-8000-000000000006",
  94  |               pointerId: 1,
  95  |               ...point,
  96  |             },
  97  |           }),
  98  |         );
  99  |       },
  100 |       { phase, point },
  101 |     );
  102 |   }
  103 | 
  104 |   await expect(
  105 |     page.getByLabel("Job calendar").getByText("Seeded Unassigned Job"),
> 106 |   ).toBeVisible();
      |     ^ Error: expect(locator).toBeVisible() failed
  107 |   await expect(page.getByLabel("Unassigned weekly jobs").getByText("Seeded Unassigned Job")).toHaveCount(0);
  108 | });
  109 | 
```