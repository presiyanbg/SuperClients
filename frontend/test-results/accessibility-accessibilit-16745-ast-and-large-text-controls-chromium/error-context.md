# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: accessibility.spec.ts >> accessibility themes provide high contrast and large text controls
- Location: e2e/accessibility.spec.ts:124:1

# Error details

```
Error: expect(received).toEqual(expected) // deep equality

- Expected  - 1
+ Received  + 1

  Object {
    "background": "rgb(0, 0, 0)",
    "foreground": "rgb(255, 255, 255)",
-   "ring": "#ffff00",
+   "ring": "#ff0",
  }

Call Log:
- Timeout 5000ms exceeded while waiting on the predicate
```

# Page snapshot

```yaml
- generic [ref=e1]:
  - complementary [ref=e2]:
    - generic [ref=e3]:
      - generic [ref=e11]:
        - generic [ref=e12]: Stickly
        - generic [ref=e13]: client care, crafted
      - button "Collapse navigation" [ref=e14]
    - navigation [ref=e18]:
      - link "Dashboard" [ref=e19] [cursor=pointer]:
        - /url: /dashboard
      - link "Clients" [ref=e26] [cursor=pointer]:
        - /url: /clients
      - link "Calendar" [ref=e33] [cursor=pointer]:
        - /url: /calendar
      - link "Tasks" [ref=e39] [cursor=pointer]:
        - /url: /tasks
      - link "Finances" [ref=e44] [cursor=pointer]:
        - /url: /finances
      - link "Statistics" [ref=e49] [cursor=pointer]:
        - /url: /statistics
      - link "Settings" [ref=e53] [cursor=pointer]:
        - /url: /settings
      - generic [ref=e58]:
        - generic [ref=e60]:
          - button "Report a problem" [ref=e61]
          - button "Report notifications" [ref=e71]
          - button "Accessibility options" [ref=e75]
        - button "Sign out" [ref=e82]
  - generic [ref=e89]:
    - banner [ref=e91]:
      - generic [ref=e92]:
        - heading "Settings" [level=1] [ref=e93]
        - paragraph [ref=e94]: Tidy up your corner of the craft table.
    - generic [ref=e96]:
      - heading "Your account" [level=2] [ref=e98]
      - generic [ref=e99]:
        - heading "Your details" [level=2] [ref=e100]
        - generic [ref=e102]:
          - text: Display name
          - generic [ref=e103]:
            - textbox "Display name Save" [ref=e104]: Wilma Crafts
            - button "Save" [ref=e105]
        - button "Sign out" [ref=e106]
      - generic [ref=e110]:
        - heading "Password" [level=2] [ref=e111]
        - paragraph [ref=e112]: Set a password to add email and password sign-in to this account.
        - generic [ref=e113]:
          - generic [ref=e114]:
            - text: New password
            - textbox "New password" [ref=e115]
          - generic [ref=e116]:
            - text: Confirm new password
            - textbox "Confirm new password" [ref=e117]
          - button "Update password" [ref=e118]
      - generic [ref=e119]:
        - heading "Linked accounts" [level=2] [ref=e120]
        - paragraph [ref=e121]: Add another way to sign in. Provider-only accounts must keep one linked provider connected.
        - paragraph [ref=e122]: Could not load linked accounts.
        - generic [ref=e123]:
          - generic [ref=e124]:
            - generic [ref=e125]: google
            - button "Link" [ref=e126]
          - generic [ref=e127]:
            - generic [ref=e128]: apple
            - button "Link" [ref=e129]
          - generic [ref=e130]:
            - generic [ref=e131]: yahoo
            - button "Link" [ref=e132]
      - heading "Work-life balance" [level=2] [ref=e134]
      - generic [ref=e135]:
        - heading "Workday boundaries" [level=2] [ref=e136]
        - paragraph [ref=e137]: Keep client work visible without crowding out personal time.
        - generic [ref=e138]:
          - generic [ref=e139]:
            - generic [ref=e140]:
              - text: Calendar starts
              - textbox "Calendar starts" [ref=e141]: 08:00
            - generic [ref=e142]:
              - text: Calendar ends
              - textbox "Calendar ends" [ref=e143]: 17:00
          - generic [ref=e144]:
            - text: Daily work-hours alert
            - spinbutton "Daily work-hours alert" [ref=e145]: "8"
          - button "Save workday" [ref=e146]
      - generic [ref=e147]:
        - heading "Gentle reminders" [level=2] [ref=e148]
        - generic [ref=e149]:
          - generic [ref=e150]:
            - generic [ref=e151]:
              - paragraph [ref=e152]: Payment nudges
              - paragraph [ref=e153]: Remind me when an invoice has been due for a week.
            - switch "Payment nudges" [checked] [ref=e154] [cursor=pointer]
          - generic [ref=e155]:
            - generic [ref=e156]:
              - paragraph [ref=e157]: Weekly digest
              - paragraph [ref=e158]: A Monday summary of pending work across all clients.
            - switch "Weekly digest" [ref=e159] [cursor=pointer]
      - heading "Look and feel" [level=2] [ref=e161]
      - generic [ref=e162]:
        - heading "Color theme" [level=2] [ref=e163]
        - paragraph [ref=e164]: Choose the colors used across the app and on client cards. Choosing a color theme returns accessibility options to their default.
        - radiogroup "Color theme" [ref=e165]:
          - radio "Pink 50 card shades" [ref=e166]:
            - generic [ref=e172]:
              - generic [ref=e173]: Pink
              - generic [ref=e174]: 50 card shades
          - radio "Blue 50 card shades" [ref=e175]:
            - generic [ref=e181]:
              - generic [ref=e182]: Blue
              - generic [ref=e183]: 50 card shades
          - radio "Brown 50 card shades" [ref=e184]:
            - generic [ref=e190]:
              - generic [ref=e191]: Brown
              - generic [ref=e192]: 50 card shades
          - radio "Black 50 card shades" [ref=e193]:
            - generic [ref=e199]:
              - generic [ref=e200]: Black
              - generic [ref=e201]: 50 card shades
          - radio "White 50 card shades" [ref=e202]:
            - generic [ref=e207]:
              - generic [ref=e208]: White
              - generic [ref=e209]: 50 card shades
          - radio "Green 50 card shades" [ref=e210]:
            - generic [ref=e216]:
              - generic [ref=e217]: Green
              - generic [ref=e218]: 50 card shades
          - radio "Purple 50 card shades" [ref=e219]:
            - generic [ref=e225]:
              - generic [ref=e226]: Purple
              - generic [ref=e227]: 50 card shades
          - radio "Orange 50 card shades" [ref=e228]:
            - generic [ref=e234]:
              - generic [ref=e235]: Orange
              - generic [ref=e236]: 50 card shades
          - radio "Teal 50 card shades" [ref=e237]:
            - generic [ref=e243]:
              - generic [ref=e244]: Teal
              - generic [ref=e245]: 50 card shades
          - radio "Yellow 50 card shades" [ref=e246]:
            - generic [ref=e252]:
              - generic [ref=e253]: Yellow
              - generic [ref=e254]: 50 card shades
        - heading "Accessibility" [level=3] [ref=e255]
        - paragraph [ref=e256]: These options keep your color theme and are saved on this device.
        - radiogroup "Accessibility theme" [ref=e257]:
          - radio "Default Keep your selected color theme and text size." [ref=e258]:
            - generic [ref=e263]:
              - generic [ref=e264]: Default
              - generic [ref=e265]: Keep your selected color theme and text size.
          - radio "High contrast Black, white, and a bright focus indicator." [checked] [active] [ref=e266]:
            - generic [ref=e271]:
              - generic [ref=e272]: High contrast
              - generic [ref=e273]: Black, white, and a bright focus indicator.
          - radio "Large text Larger type with more generous line spacing." [ref=e276]:
            - generic [ref=e281]:
              - generic [ref=e282]: Large text
              - generic [ref=e283]: Larger type with more generous line spacing.
      - heading "Categories and workflow" [level=2] [ref=e285]
      - generic [ref=e286]:
        - heading "Client Statuses" [level=2] [ref=e287]
        - paragraph [ref=e288]: Create and order the statuses used only by your clients.
        - generic [ref=e289]:
          - textbox "New status" [ref=e290]
          - button "Add client status" [ref=e291]
        - list
      - generic [ref=e293]:
        - heading "Task Priorities" [level=2] [ref=e294]
        - paragraph [ref=e295]: Create and order the priorities used only by your tasks.
        - generic [ref=e296]:
          - textbox "New status" [ref=e297]
          - button "Add task priority" [ref=e298]
        - list
      - generic [ref=e300]:
        - heading "Expense categories" [level=2] [ref=e301]
        - paragraph [ref=e302]: Create and order the categories used by your expenses.
        - generic [ref=e303]:
          - textbox "New category" [ref=e304]
          - button "Add expense category" [ref=e305]
        - list
  - region "Notifications alt+T"
```

# Test source

```ts
  52  |       await expect(page.locator("h1")).toBeVisible();
  53  |       await target.open?.(page);
  54  | 
  55  |       const results = await new AxeBuilder({ page })
  56  |         .withTags(["wcag2a", "wcag2aa"])
  57  |         .analyze();
  58  | 
  59  |       expect(results.violations).toEqual([]);
  60  |     });
  61  |   }
  62  | }
  63  | 
  64  | test("keyboard navigation reaches the theme control and shows focus", async ({
  65  |   page,
  66  | }) => {
  67  |   await page.goto("/settings");
  68  |   const themeToggle = page.getByTestId("theme-quick-toggle");
  69  |   await themeToggle.focus();
  70  |   await expect(themeToggle).toBeFocused();
  71  |   await expect(themeToggle).toHaveCSS("outline-style", "solid");
  72  | 
  73  |   await themeToggle.press("Enter");
  74  |   await expect(
  75  |     page.getByRole("menuitemradio", { name: "High contrast" }),
  76  |   ).toBeVisible();
  77  |   await page.keyboard.press("Tab");
  78  |   await expect(page.locator(":focus-visible")).toBeVisible();
  79  | 
  80  |   await page.keyboard.press("Escape");
  81  |   await page.getByRole("radio", { name: "Large text" }).focus();
  82  |   await expect(page.getByRole("radio", { name: "Large text" })).toBeFocused();
  83  |   await expect(page.locator(":focus-visible")).toBeVisible();
  84  | });
  85  | 
  86  | const colorThemes = [
  87  |   ["Pink", "pink", "oklch(66% .16 12)"],
  88  |   ["Blue", "blue", "oklch(52% .15 255)"],
  89  |   ["Brown", "brown", "oklch(52% .11 45)"],
  90  |   ["Black", "black", "oklch(92% .004 260)"],
  91  |   ["White", "white", "oklch(32% .008 260)"],
  92  |   ["Green", "green", "oklch(48% .1 155)"],
  93  |   ["Purple", "purple", "oklch(45% .16 300)"],
  94  |   ["Orange", "orange", "oklch(58% .16 45)"],
  95  |   ["Teal", "teal", "oklch(42% .09 205)"],
  96  |   ["Yellow", "yellow", "oklch(62% .14 85)"],
  97  | ] as const;
  98  | 
  99  | for (const [label, name, primary] of colorThemes) {
  100 |   test(`${label} applies its semantic color tokens`, async ({ page }) => {
  101 |     await page.goto("/settings");
  102 |     const colorThemeGroup = page.getByRole("radiogroup", {
  103 |       name: "Color theme",
  104 |     });
  105 | 
  106 |     await colorThemeGroup.getByRole("radio", { name: label }).click();
  107 | 
  108 |     await expect(page.locator("html")).toHaveAttribute("data-theme", name);
  109 |     await expect
  110 |       .poll(() =>
  111 |         page.evaluate(() =>
  112 |           getComputedStyle(document.documentElement)
  113 |             .getPropertyValue("--primary")
  114 |             .trim(),
  115 |         ),
  116 |       )
  117 |       .toBe(primary);
  118 |     await expect
  119 |       .poll(() => page.evaluate(() => localStorage.getItem("stickly-theme")))
  120 |       .toBe(name);
  121 |   });
  122 | }
  123 | 
  124 | test("accessibility themes provide high contrast and large text controls", async ({
  125 |   page,
  126 | }) => {
  127 |   await page.addInitScript(() => {
  128 |     localStorage.setItem("stickly-theme", "pink");
  129 |   });
  130 |   await page.goto("/settings");
  131 |   const accessibilityGroup = page.getByRole("radiogroup", {
  132 |     name: "Accessibility theme",
  133 |   });
  134 | 
  135 |   await accessibilityGroup
  136 |     .getByRole("radio", { name: "High contrast" })
  137 |     .click();
  138 |   await expect(page.locator("html")).toHaveAttribute(
  139 |     "data-theme",
  140 |     "high-contrast",
  141 |   );
  142 |   await expect
  143 |     .poll(() =>
  144 |       page.evaluate(() => ({
  145 |         background: getComputedStyle(document.body).backgroundColor,
  146 |         foreground: getComputedStyle(document.body).color,
  147 |         ring: getComputedStyle(document.documentElement)
  148 |           .getPropertyValue("--focus-ring")
  149 |           .trim(),
  150 |       })),
  151 |     )
> 152 |     .toEqual({
      |      ^ Error: expect(received).toEqual(expected) // deep equality
  153 |       background: "rgb(0, 0, 0)",
  154 |       foreground: "rgb(255, 255, 255)",
  155 |       ring: "#ffff00",
  156 |     });
  157 |   await page.getByTestId("theme-quick-toggle").focus();
  158 |   await expect(page.getByTestId("theme-quick-toggle")).toHaveCSS(
  159 |     "outline-style",
  160 |     "solid",
  161 |   );
  162 | 
  163 |   await accessibilityGroup.getByRole("radio", { name: "Large text" }).click();
  164 |   await expect(page.locator("html")).toHaveAttribute(
  165 |     "data-theme",
  166 |     "large-text",
  167 |   );
  168 |   await expect(page.locator("html")).toHaveCSS("font-size", "18px");
  169 |   await expect(page.locator("body")).toHaveCSS("line-height", "27px");
  170 | });
  171 | 
```