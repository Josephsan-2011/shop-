

const PRODUCTS = {
  1: { name: "Classic Everyday Watch", price: 8900 },
  2: { name: "Minimal Headphones", price: 12900 },
  3: { name: "Essential Backpack", price: 6500 },
  4: { name: "Modern Sneakers", price: 11000 },
  5: { name: "Classic Sunglasses", price: 4500 },
  6: { name: "Modern Desk Lamp", price: 7500 },
  7: { name: "Everyday Hoodie", price: 7000 },
  8: { name: "Wireless Speaker", price: 9500 }
};

module.exports = async (req, res) => {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    const secret = process.env.STRIPE_SECRET_KEY;
    const siteUrl = process.env.SITE_URL;
    const items = req.body?.items;

    if (!secret || !siteUrl) {
      return res.status(500).json({ error: "Payment system not configured." });
    }

    if (!Array.isArray(items) || items.length === 0 || items.length > 30) {
      return res.status(400).json({ error: "Invalid cart." });
    }

    const params = new URLSearchParams();

    params.set("mode", "payment");
    params.set("success_url", `${siteUrl}/success.html?session_id={CHECKOUT_SESSION_ID}`);
    params.set("cancel_url", `${siteUrl}/?checkout=cancelled`);
    params.set("shipping_address_collection[allowed_countries][0]", "US");

    items.forEach((item, index) => {
      const product = PRODUCTS[item.id];
      const quantity = item.quantity;

      if (!product || !Number.isInteger(quantity) || quantity < 1 || quantity > 10) {
        throw new Error("Invalid product or quantity.");
      }

      params.set(`line_items[${index}][price_data][currency]`, "usd");
      params.set(`line_items[${index}][price_data][unit_amount]`, String(product.price));
      params.set(`line_items[${index}][price_data][product_data][name]`, product.name);
      params.set(`line_items[${index}][quantity]`, String(quantity));
    });

    const response = await fetch("https://api.stripe.com/v1/checkout/sessions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${secret}`,
        "Content-Type": "application/x-www-form-urlencoded"
      },
      body: params
    });

    const data = await response.json();

    if (!response.ok) {
      console.error(data.error?.message);
      return res.status(502).json({ error: "Checkout unavailable." });
    }

    return res.status(200).json({ url: data.url });

  } catch (error) {
    console.error(error);
    return res.status(400).json({ error: error.message });
  }
};
