# Crafty Clients

Here's a ready-to-paste prompt for lovable.dev:

Prompt for Lovable.dev:

Build a sweet, minimalistic client management web app with a playful, handcrafted feel inspired by popsicle-stick animal crafts.

Overall aesthetic:
Warm, cheerful, minimalist — like colorful wooden craft sticks standing upright against soft pastel/bright background blocks. Rounded shapes, soft shadows, plenty of whitespace, no harsh lines. Think "cute stationery app" rather than corporate SaaS.

Layout:

Left sidebar navigation (fixed width, ~240px): logo/app name at top, then nav items (Dashboard, Clients, Payments, Settings) as simple icon + label rows with a soft rounded-pill highlight on the active item. Background slightly off-white or pale pastel, separated from main content by a subtle vertical divider or soft shadow.

Main content area: a horizontal background split into 3–4 soft color bands (like the reference image — e.g. pale green top, warm orange/peach middle, mint green lower, magenta/pink footer strip) OR a single soft neutral background with the color bands only as a subtle decorative header strip — pick whichever feels cleaner, default to a light neutral canvas with a thin colorful gradient accent bar at the top of the page.

Client cards displayed in a responsive grid, centered in the main area.

Client card design ("stick card"):

Shape: tall vertical rounded rectangle (like a popsicle stick) — narrow width, tall height, fully rounded bottom corners (like the rounded tip of a craft stick), slightly rounded top.

Each card has its own solid color (assign a color per client from a friendly palette: terracotta brown, cream/white with spots, soft rose, muted blue, etc.) — like each stick is painted differently.

Top of the card: two simple minimalistic "googly eyes" (white circle with smaller dark pupil, subtle drop shadow) placed side by side near the top — purely decorative, gives personality.

Below the eyes: client name in a friendly rounded sans-serif font, bold, centered.

Below the name: a small status pill/badge — e.g. "Pending Work" (amber/orange pill) or "Pending Payment" (red/pink pill) or "Completed" (green pill) — soft rounded background, small text.

Optional: a small circular "button" element (like the pig's nose button) as a subtle accent shape near the bottom of the card, could double as a click/menu indicator.

On hover: card lifts slightly (translateY + shadow increase), eyes could subtly shift/bounce for charm.

Clicking a card opens client details (slide-over panel or modal) with more info: contact details, project status, payment history, notes.

Typography: Rounded, friendly sans-serif (e.g. Quicksand, Nunito, or Poppins), generous letter spacing for headers.

Color palette: Soft, warm, and varied — terracotta, mustard, sage green, dusty pink, cream, charcoal for text/icons — avoid harsh primary colors, keep it muted and cozy like natural wood tones plus craft-paint pastels.

Additional pages/features:

Dashboard: quick stats (total clients, pending payments, pending work) shown as small rounded stat cards using the same soft palette.

Clients page: the stick-card grid described above, with a search bar and filter chips (by status) styled as soft rounded pills.

Add Client: a simple modal with rounded input fields, soft borders, playful "+" button styled as a rounded pastel button.

Overall vibe: Cozy, tactile, handmade — like a craft table, not a spreadsheet. Minimal icons, soft drop shadows, no sharp corners anywhere, generous padding.

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/e8677c5b-2ea7-4dab-91c3-c46e3fcab970).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
