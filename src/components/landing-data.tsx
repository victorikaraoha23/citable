export const navLinks = [
  { name: "Dashboard", href: "/dashboard" },
  { name: "Chat", href: "/dashboard/chat" },
  { name: "Gaps", href: "/dashboard/gaps" },
  { name: "Brief", href: "/dashboard/brief" },
  { name: "Sources", href: "/dashboard/sources" },
  { name: "Pricing", href: "/pricing" },
] as const;

export const features = [
  {
    name: "Citations on every answer",
    description:
      "See exactly which document chunk supports each claim. No black-box answers.",
    icon: "📎",
  },
  {
    name: "Gap detection",
    description:
      "When the bot isn't sure, it flags the gap and drafts the missing doc for you.",
    icon: "⚠️",
  },
  {
    name: "Self-improving knowledge base",
    description:
      "Every approved draft becomes a source document, so the bot gets smarter over time.",
    icon: "📈",
  },
  {
    name: "Weekly gap brief",
    description:
      "A summary of what your team asked, what was missing, and what you added.",
    icon: "📋",
  },
] as const;

export const pricingTiers = [
  {
    name: "Free",
    price: "$0",
    period: "/month",
    description: "For individuals and small teams",
    features: [
      "3 workspaces",
      "10 source documents",
      "100 questions/month",
      "Citations included",
      "Gap detection",
    ],
    button: "Get started free",
    variant: "outline" as const,
    popular: false,
  },
  {
    name: "Pro",
    price: "$19",
    period: "/month",
    description: "For growing teams",
    features: [
      "10 workspaces",
      "100 source documents",
      "1,000 questions/month",
      "Citations included",
      "Gap detection + weekly brief",
      "Priority support",
    ],
    button: "Start Pro trial",
    variant: "default" as const,
    popular: true,
  },
  {
    name: "Team",
    price: "$49",
    period: "/month",
    description: "For larger organizations",
    features: [
      "Unlimited workspaces",
      "Unlimited sources",
      "5,000 questions/month",
      "Team seats & shared sources",
      "Priority support",
    ],
    button: "Contact sales",
    variant: "outline" as const,
    popular: false,
  },
] as const;
