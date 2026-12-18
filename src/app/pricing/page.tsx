export default function PricingPage() {
  return (
    <div className="max-w-5xl mx-auto p-4">
      <h1 className="text-3xl font-bold mb-2">Pricing</h1>
      <p className="text-lg text-[#5A5854] mb-8">
        Simple, transparent pricing. No hidden fees. No Stripe required.
      </p>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-10">
        {/* Free tier */}
        <div className="border border-[#DCD9D0] rounded-xl p-6 bg-[#F7F6F2]">
          <h3 className="text-lg font-bold mb-2">Free</h3>
          <p className="text-2xl font-bold mb-4">$0</p>
          <p className="text-xs text-[#5A5854] mb-6">/month, forever</p>
          <ul className="space-y-2 mb-6 text-sm text-[#5A5854]">
            <li>• Up to 3 workspaces</li>
            <li>• Up to 10 source documents</li>
            <li>• 100 questions per month</li>
            <li>• Citations included</li>
            <li>• Gap detection</li>
          </ul>
          <button className="w-full py-3 rounded-lg border border-[#DCD9D0] text-[#161614] hover:bg-[#ECEAE4]">
            Get started free
          </button>
        </div>

        {/* Pro tier */}
        <div className="border-2 border-[#DF1377] rounded-xl p-6 bg-[#F7F6F2] relative">
          <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-[#DF1377] text-white text-xs font-bold px-2 py-1 rounded">
            Most popular
          </div>
          <h3 className="text-lg font-bold mb-2">Pro</h3>
          <p className="text-2xl font-bold mb-4">$19</p>
          <p className="text-xs text-[#5A5854] mb-6">/month</p>
          <ul className="space-y-2 mb-6 text-sm text-[#5A5854]">
            <li>• Up to 10 workspaces</li>
            <li>• Up to 100 source documents</li>
            <li>• 1,000 questions per month</li>
            <li>• Citations included</li>
            <li>• Gap detection + weekly brief</li>
            <li>• Priority support</li>
          </ul>
          <button className="w-full py-3 rounded-lg bg-[#DF1377] text-white hover:bg-[#C20E66]">
            Start Pro trial
          </button>
        </div>

        {/* Team tier */}
        <div className="border border-[#DCD9D0] rounded-xl p-6 bg-[#F7F6F2]">
          <h3 className="text-lg font-bold mb-2">Team</h3>
          <p className="text-2xl font-bold mb-4">$49</p>
          <p className="text-xs text-[#5A5854] mb-6">/month</p>
          <ul className="space-y-2 mb-6 text-sm text-[#5A5854]">
            <li>• Unlimited workspaces</li>
            <li>• Unlimited source documents</li>
            <li>• 5,000 questions per month</li>
            <li>• Citations included</li>
            <li>• Gap detection + weekly brief</li>
            <li>• Team seats &amp; shared sources</li>
            <li>• Priority support</li>
          </ul>
          <button className="w-full py-3 rounded-lg border border-[#DCD9D0] text-[#161614] hover:bg-[#ECEAE4]">
            Contact sales
          </button>
        </div>
      </div>

      <div className="bg-[#ECEAE4] rounded-xl p-6 border border-[#DCD9D0]">
        <h3 className="text-lg font-bold mb-2">How Citable pays for itself</h3>
        <p className="text-sm text-[#5A5854] mb-4">
          Every gap your bot finds is a missing document. Every approved draft
          makes your support team faster. The weekly brief shows you exactly
          what’s improving — no silent failures, no guesswork.
        </p>
        <ul className="space-y-1 text-sm text-[#5A5854]">
          <li>• Powered by OpenRouter models</li>
          <li>• Bring your own docs — we never train on your data</li>
          <li>• Read-only access to your knowledge base</li>
          <li>• Cancel anytime, no commitment</li>
        </ul>
      </div>
    </div>
  );
}
