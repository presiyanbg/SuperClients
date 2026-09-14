export type ClientStatus = string;

export type Payment = {
  id: string;
  color?: number;
  label: string;
  amount: number;
  date: string;
  paid?: boolean;
  status?: "due" | "paid";
};

export type ClientExpense = {
  id: string;
  label: string;
  amount: number;
  date: string;
  category?: string;
  status?: "due" | "paid";
};

export type Client = {
  id: string;
  name: string;
  company: string;
  email: string;
  phone: string;
  status: ClientStatus;
  spotted?: boolean;
  project: string;
  about: string;
  payments: Payment[];
  expenses?: ClientExpense[];
  timeDreamer?: boolean;
  archived?: boolean;
};

export const statusLabels: Record<string, string> = {
  "pending-work": "Pending Work",
  "pending-payment": "Pending Payment",
  completed: "Completed",
};

export const demoClients: Client[] = [
  {
    id: "c1",
    name: "Pip Harlow",
    company: "Harlow Bakes",
    email: "pip@harlowbakes.com",
    phone: "+1 (555) 013-2288",
    status: "pending-work",
    project: "Bakery brand refresh",
    about: "Loves warm tones. Wants the new packaging mockups by end of month.",
    payments: [
      {
        id: "p1",
        label: "Deposit",
        amount: 800,
        date: "2026-06-02",
        paid: true,
      },
      {
        id: "p2",
        label: "Final invoice",
        amount: 1200,
        date: "2026-08-14",
        paid: false,
      },
    ],
  },
  {
    id: "c2",
    name: "Marnie Vale",
    company: "Vale Studio",
    email: "marnie@valestudio.co",
    phone: "+1 (555) 077-4410",
    status: "pending-payment",
    project: "Portfolio website",
    about: "Invoice sent, awaiting bank transfer. Follow up next Tuesday.",
    payments: [
      {
        id: "p3",
        label: "Milestone 1",
        amount: 1500,
        date: "2026-05-19",
        paid: true,
      },
      {
        id: "p4",
        label: "Milestone 2",
        amount: 1500,
        date: "2026-07-21",
        paid: false,
      },
    ],
  },
  {
    id: "c3",
    name: "Otis Brine",
    company: "Brine & Co.",
    email: "otis@brineandco.com",
    phone: "+1 (555) 220-9931",
    status: "completed",
    spotted: true,
    project: "Menu illustration set",
    about: "Delivered 12 illustrations. Happy to be a reference client.",
    payments: [
      {
        id: "p5",
        label: "Full project",
        amount: 2400,
        date: "2026-04-30",
        paid: true,
      },
    ],
  },
  {
    id: "c4",
    name: "Juno Fields",
    company: "Fieldnotes Press",
    email: "juno@fieldnotes.press",
    phone: "+1 (555) 664-1207",
    status: "pending-work",
    project: "Zine layout, issue 04",
    about: "Needs print-ready spreads. Paper stock still undecided.",
    payments: [
      {
        id: "p6",
        label: "Deposit",
        amount: 450,
        date: "2026-07-08",
        paid: true,
      },
      {
        id: "p7",
        label: "Balance",
        amount: 950,
        date: "2026-09-01",
        paid: false,
      },
    ],
  },
  {
    id: "c5",
    name: "Reeve Ashby",
    company: "Ashby Ceramics",
    email: "reeve@ashbyceramics.com",
    phone: "+1 (555) 341-7752",
    status: "pending-payment",
    project: "Shop photography",
    about: "Second reminder sent. Prefers to pay by card.",
    payments: [
      {
        id: "p8",
        label: "Session fee",
        amount: 700,
        date: "2026-07-12",
        paid: false,
      },
    ],
  },
  {
    id: "c6",
    name: "Wren Solby",
    company: "Solby Tea Rooms",
    email: "wren@solbytea.com",
    phone: "+1 (555) 908-3345",
    status: "completed",
    project: "Seasonal menu design",
    about: "Repeat client — check in about the winter menu in October.",
    payments: [
      {
        id: "p9",
        label: "Full project",
        amount: 1100,
        date: "2026-06-27",
        paid: true,
      },
    ],
  },
  {
    id: "c7",
    name: "Tam Okafor",
    company: "Okafor Bikes",
    email: "tam@okaforbikes.com",
    phone: "+1 (555) 512-8890",
    status: "pending-work",
    project: "Storefront signage",
    about: "Waiting on the sign-maker's spec sheet before final artwork.",
    payments: [
      {
        id: "p10",
        label: "Deposit",
        amount: 600,
        date: "2026-07-25",
        paid: true,
      },
    ],
  },
];
