export async function onRequest(context) {
  const { request, env } = context;
  const url = new URL(request.url);
  const shortCode = url.pathname.slice(1); // Get "xxx" from /xxx

  // Skip for admin routes and assets
  if (shortCode.startsWith("admin/") || shortCode.startsWith("assets/")) {
    return await context.next();
  }

  try {
    // Get ALL links from KV storage (no more default links)
    let allLinks = {};
    try {
      const stored = await env.SHORTLINKS.get("links");
      allLinks = stored ? JSON.parse(stored) : {};
    } catch (e) {
      allLinks = {};
    }

    // Find destination
    const destination = allLinks[shortCode];

    if (destination) {
      // Track analytics (optional)
      try {
        await env.ANALYTICS.put(`click_${Date.now()}_${shortCode}`, "1");
      } catch (e) {
        // Skip analytics if error
      }

      return Response.redirect(destination, 302);
    }

    // If not found, redirect to admin with create form
    if (shortCode) {
      return Response.redirect(`${url.origin}/admin?create=${shortCode}`, 302);
    } else {
      // If root domain, go to admin panel
      return Response.redirect(`${url.origin}/admin`, 302);
    }
  } catch (error) {
    return new Response("Server Error", { status: 500 });
  }
}
