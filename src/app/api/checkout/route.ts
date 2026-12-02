import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";
import { PlanTier } from "@/lib/types";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const plan: PlanTier =
      body?.plan === "desk" ? "desk" : body?.plan === "pro" ? "pro" : "free";
    const billingCycle = body?.billing === "annual" ? "annual" : "monthly";

    const cookieStore = await cookies();

    if (plan === "free") {
      cookieStore.set("pulsealpha_plan", "free", {
        httpOnly: false,
        sameSite: "lax",
        path: "/",
        maxAge: 60 * 60 * 24 * 30,
      });
      return NextResponse.json({ mode: "downgraded", plan: "free" });
    }

    const stripeSecret = process.env.STRIPE_SECRET_KEY?.trim();
    const priceId =
      plan === "pro"
        ? billingCycle === "annual"
          ? process.env.STRIPE_PRO_ANNUAL_PRICE_ID
          : process.env.STRIPE_PRO_MONTHLY_PRICE_ID
        : billingCycle === "annual"
        ? process.env.STRIPE_DESK_ANNUAL_PRICE_ID
        : process.env.STRIPE_DESK_MONTHLY_PRICE_ID;

    // Live Stripe Checkout Session creation when Stripe credentials are configured
    if (stripeSecret && priceId) {
      const appUrl =
        process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3088";
      const params = new URLSearchParams();
      params.set("mode", "subscription");
      params.set("success_url", `${appUrl}/?checkout=success&plan=${plan}`);
      params.set("cancel_url", `${appUrl}/?checkout=canceled`);
      params.set("line_items[0][price]", priceId);
      params.set("line_items[0][quantity]", "1");
      params.set("allow_promotion_codes", "true");

      const stripeRes = await fetch(
        "https://api.stripe.com/v1/checkout/sessions",
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${stripeSecret}`,
            "Content-Type": "application/x-www-form-urlencoded",
          },
          body: params.toString(),
        }
      );

      if (stripeRes.ok) {
        const session = await stripeRes.json();
        return NextResponse.json({
          mode: "stripe_redirect",
          checkoutUrl: session.url,
          plan,
        });
      }
    }

    // Preview / Sandbox Trial Activation when Stripe keys are not yet configured
    cookieStore.set("pulsealpha_plan", plan, {
      httpOnly: false,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 30,
    });

    return NextResponse.json({
      mode: "sandbox_activated",
      plan,
      billingCycle,
      message: `Activated ${
        plan === "desk" ? "Trading Desk ($99/mo)" : "Professional ($29/mo)"
      } edition preview. Add STRIPE_SECRET_KEY in .env.local to enable live card billing.`,
    });
  } catch {
    return NextResponse.json(
      { error: "Unable to initialize checkout." },
      { status: 400 }
    );
  }
}
