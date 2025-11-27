export async function onRequest(context) {
  const { request, env } = context;
  const url = new URL(request.url);

  // Handle POST - Create/Update links
  if (request.method === "POST") {
    try {
      const formData = await request.formData();
      const shortCode = formData.get("shortCode")?.trim();
      const destination = formData.get("destination")?.trim();
      const action = formData.get("action") || "create";

      if (!shortCode || !destination) {
        return new Response("Missing required fields", { status: 400 });
      }

      // Get current links
      let currentLinks = {};
      try {
        const stored = await env.SHORTLINKS.get("links");
        currentLinks = stored ? JSON.parse(stored) : {};
      } catch (e) {
        currentLinks = {};
      }

      if (action === "delete") {
        delete currentLinks[shortCode];
        await env.SHORTLINKS.put("links", JSON.stringify(currentLinks));
        return Response.redirect(`${url.origin}/admin?success=Link+deleted`);
      } else if (action === "bulk_delete") {
        const linksToDelete = formData.get("linksToDelete")?.split(",") || [];
        linksToDelete.forEach((code) => delete currentLinks[code]);
        await env.SHORTLINKS.put("links", JSON.stringify(currentLinks));
        return Response.redirect(
          `${url.origin}/admin?success=Bulk+delete+completed`
        );
      } else {
        // Create or update
        currentLinks[shortCode] = destination;
        await env.SHORTLINKS.put("links", JSON.stringify(currentLinks));
        const message =
          currentLinks[shortCode] === destination ? "created" : "updated";
        return Response.redirect(`${url.origin}/admin?success=Link+${message}`);
      }
    } catch (error) {
      return new Response("Error processing request", { status: 500 });
    }
  }

  // Handle GET - Show admin panel
  let currentLinks = {};
  try {
    const stored = await env.SHORTLINKS.get("links");
    currentLinks = stored ? JSON.parse(stored) : {};
  } catch (e) {
    currentLinks = {};
  }

  const createCode = url.searchParams.get("create");
  const html = `
  <!DOCTYPE html>
  <html>
  <head>
    <title>Bosking ShortLink Admin</title>
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <style>
      * { box-sizing: border-box; margin: 0; padding: 0; }
      body { font-family: -apple-system, BlinkMacSystemFont, sans-serif; line-height: 1.6; padding: 20px; background: #f5f5f5; }
      .container { max-width: 1000px; margin: 0 auto; background: white; padding: 30px; border-radius: 10px; box-shadow: 0 2px 10px rgba(0,0,0,0.1); }
      h1 { color: #333; margin-bottom: 20px; text-align: center; }
      .form-group { margin-bottom: 20px; }
      label { display: block; margin-bottom: 5px; font-weight: 600; color: #555; }
      input[type="text"], input[type="url"] { width: 100%; padding: 10px; border: 2px solid #ddd; border-radius: 5px; font-size: 16px; }
      input:focus { border-color: #007cba; outline: none; }
      .btn { background: #007cba; color: white; padding: 12px 24px; border: none; border-radius: 5px; cursor: pointer; font-size: 16px; display: inline-block; text-decoration: none; }
      .btn:hover { background: #005a87; }
      .btn-delete { background: #dc3545; margin-left: 10px; }
      .btn-delete:hover { background: #c82333; }
      .btn-success { background: #28a745; }
      .btn-success:hover { background: #218838; }
      .alert { padding: 10px; border-radius: 5px; margin-bottom: 20px; }
      .alert-success { background: #d4edda; color: #155724; border: 1px solid #c3e6cb; }
      .alert-error { background: #f8d7da; color: #721c24; border: 1px solid #f5c6cb; }
      .link-item { background: #f8f9fa; padding: 15px; border-radius: 5px; margin-bottom: 10px; border-left: 4px solid #007cba; display: flex; justify-content: between; align-items: center; }
      .link-info { flex: 1; }
      .short-url { font-weight: bold; color: #007cba; font-size: 18px; }
      .destination { color: #666; word-break: break-all; margin-top: 5px; }
      .link-actions { display: flex; gap: 10px; }
      .stats { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 15px; margin-bottom: 20px; }
      .stat-card { background: #e9ecef; padding: 15px; border-radius: 8px; text-align: center; }
      .stat-number { font-size: 24px; font-weight: bold; color: #007cba; }
      .bulk-actions { background: #fff3cd; padding: 15px; border-radius: 8px; margin: 20px 0; }
      .checkbox-item { margin: 5px 0; }
    </style>
  </head>
  <body>
    <div class="container">
      <h1>🔗 Bosking ShortLink Manager</h1>
      
      <!-- Stats -->
      <div class="stats">
        <div class="stat-card">
          <div class="stat-number">${Object.keys(currentLinks).length}</div>
          <div>Total Links</div>
        </div>
        <div class="stat-card">
          <div class="stat-number">${
            Object.keys(currentLinks).filter((k) => k === "").length
          }</div>
          <div>Homepage Links</div>
        </div>
      </div>
      
      <!-- Success/Error Messages -->
      ${
        url.searchParams.get("success")
          ? `<div class="alert alert-success">✅ ${url.searchParams.get(
              "success"
            )}</div>`
          : ""
      }
      ${
        url.searchParams.get("error")
          ? `<div class="alert alert-error">❌ ${url.searchParams.get(
              "error"
            )}</div>`
          : ""
      }
      
      <!-- Create Link Form -->
      <div class="form-group">
        <h2>${
          createCode
            ? "Create Link for: " + createCode
            : "Create New Short Link"
        }</h2>
        <form method="POST">
          <div style="display: grid; grid-template-columns: 1fr 2fr auto; gap: 10px; align-items: end;">
            <div>
              <label>Short Code:</label>
              <input type="text" name="shortCode" value="${
                createCode || ""
              }" placeholder="home, promo, login" required>
              <small>Use empty code "" for homepage</small>
            </div>
            <div>
              <label>Destination URL:</label>
              <input type="url" name="destination" placeholder="https://your-new-domain.com" required>
            </div>
            <div>
              <button type="submit" class="btn">${
                currentLinks[createCode || ""] ? "Update" : "Create"
              }</button>
            </div>
          </div>
        </form>
        <p style="margin-top: 10px; color: #666; font-size: 14px;">
          <strong>URL Format:</strong> https://bosking.pages.dev/[short-code]
        </p>
      </div>
      
      <!-- Bulk Actions -->
      ${
        Object.keys(currentLinks).length > 0
          ? `
      <div class="bulk-actions">
        <h3>Bulk Actions</h3>
        <form method="POST" onsubmit="return confirm('Delete selected links?')">
          <input type="hidden" name="action" value="bulk_delete">
          <div id="bulkCheckboxes">
            ${Object.entries(currentLinks)
              .map(
                ([code, url]) => `
              <div class="checkbox-item">
                <input type="checkbox" name="linksToDelete" value="${code}" id="check_${code}">
                <label for="check_${code}">${
                  code || "(homepage)"
                } → ${url}</label>
              </div>
            `
              )
              .join("")}
          </div>
          <button type="submit" class="btn btn-delete" style="margin-top: 10px;">Delete Selected</button>
        </form>
      </div>
      `
          : ""
      }
      
      <!-- Existing Links -->
      <div class="form-group">
        <h2>Managed Links (${Object.keys(currentLinks).length})</h2>
        <div id="linksList">
          ${
            Object.keys(currentLinks).length === 0
              ? "<p>No links created yet. Use the form above to create your first short link!</p>"
              : Object.entries(currentLinks)
                  .map(
                    ([code, destination]) => `
              <div class="link-item">
                <div class="link-info">
                  <div class="short-url">
                    https://bosking.pages.dev/${code || ""}
                    ${code === "" ? " <em>(homepage)</em>" : ""}
                  </div>
                  <div class="destination">→ ${destination}</div>
                </div>
                <div class="link-actions">
                  <a href="/admin?create=${code}" class="btn btn-success">Edit</a>
                  <form method="POST" style="display: inline;" onsubmit="return confirm('Delete this link?')">
                    <input type="hidden" name="action" value="delete">
                    <input type="hidden" name="shortCode" value="${code}">
                    <button type="submit" class="btn btn-delete">Delete</button>
                  </form>
                </div>
              </div>
            `
                  )
                  .join("")
          }
        </div>
      </div>
    </div>
    
    <script>
      // Auto-focus on create field
      const createField = document.querySelector('input[name="shortCode"]');
      if (createField && !createField.value) {
        createField.focus();
      }
    </script>
  </body>
  </html>
  `;

  return new Response(html, {
    headers: { "Content-Type": "text/html" },
  });
}
