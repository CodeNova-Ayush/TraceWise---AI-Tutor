import { expect, test } from "@playwright/test";

test("explores the official card and carries self-marked reading progress to the dashboard", async ({ page }) => {
  const thirdParties = new Set<string>();
  page.on("request", request => {
    const url = new URL(request.url());
    if (url.protocol.startsWith("http") && url.hostname !== "127.0.0.1") thirdParties.add(url.hostname);
  });
  await page.goto("/");
  await expect(page.getByRole("heading", {level: 1})).toHaveText(/Trace your\s*thinking/);
  await page.getByRole("button", {name: "Next figure"}).click();
  await expect(page.getByRole("heading", {name: /Midpoint Halving/i})).toBeVisible();
  await page.getByRole("button", {name: "Next figure"}).click();
  await expect(page.getByRole("button", {name: "Next figure"})).toBeDisabled();
  await page.getByRole("button", {name: "Previous figure"}).click();
  await page.getByRole("link", {name: "Read the Concept Card"}).click();
  await page.getByRole("button", {name: "Mark section as read"}).first().click();
  await page.getByText("Search procedure", {exact:true}).click();
  await expect(page.getByText(/Calculate the middle index/)).toBeVisible();
  const slider = page.getByRole("slider").first();
  await slider.focus();
  await slider.press("ArrowRight");
  await expect(slider).toHaveValue("1");
  await page.getByRole("navigation", { name: "Main navigation" }).getByRole("link", { name: /Dashboard/i }).click();
  await expect(page.getByText("1 / 3", {exact:true})).toBeVisible();
  await page.getByRole("link", {name:"Start Practice",exact:true}).click();
  await expect(page.getByRole("heading", {name:"Reasoning Studio"})).toBeVisible();
  expect([...thirdParties]).toEqual([]);
});

test("browses all 16 DSA problems, opens Visualizer & Pattern Flowchart, and switches problems in Studio with Code Lab", async ({page}) => {
  await page.goto("/problems");
  await expect(page.getByRole("heading", { name: /DSA Pattern Sheet \(16 Problems\)/i })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Number of Islands (Grid BFS Flood Fill)" })).toBeVisible();
  await page.goto("/visualizer");
  await expect(page.getByRole("heading", { name: /Algorithm Visualizer & Pattern Flowchart/i })).toBeVisible();
  await page.goto("/practice?problem=tp-two-sum-sorted");
  await expect(page.getByText(/Two Sum II \(Sorted Two Pointers\)/).first()).toBeVisible();
  await expect(page.getByRole("heading", { name: "AI Learning Tutor" })).toBeVisible();
  await page.getByRole("button", { name: "Explain Pattern" }).click();
  await expect(page.getByRole("button", { name: "Ask AI Chat" })).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByLabel("Ask live AI tutor any question")).toBeVisible();
  await page.getByRole("button", { name: "Graded Check (3 Turns)" }).click();
  await expect(page.getByText("Turn 0 / 3", { exact: true })).toBeVisible();
  await page.getByLabel("Reply directly in tutor chat").fill("I will use nested loops for pairs.");
  await page.getByRole("button", { name: "Send chat reply to tutor" }).click();
  await expect(page.getByText("Turn 1 / 3", { exact: true })).toBeVisible({ timeout: 20_000 });
  await expect(page.getByRole("heading", { name: /Hint 1/i })).toBeVisible();
  await page.getByRole("button", { name: "Code Lab" }).click();
  await page.getByRole("button", { name: "Run Sample Tests" }).click();
  await expect(page.getByText(/Test Results \(0\/2 Passed\)/i)).toBeVisible();
});

for (const width of [1440,1024,820,768,390,320]) {
  test(`fits the learning surfaces at ${width}px`, async ({page}) => {
    await page.setViewportSize({width,height:900});
    for (const path of ["/","/learn","/dashboard","/problems","/visualizer","/practice"]) {
      await page.goto(path);
      await expect(page.locator("h1").first()).toBeVisible();
      expect(await page.locator("h1").count(), `single h1 on ${path}`).toBe(1);
      expect(await page.evaluate(()=>document.documentElement.scrollWidth <= document.documentElement.clientWidth),path).toBe(true);
    }
    if(width===390) {
      await page.getByRole("button",{name:"Open navigation menu"}).click();
      await page.getByRole("navigation",{name:"Mobile navigation"}).getByRole("link",{name:"Dashboard"}).click();
      await expect(page.getByRole("heading",{name:"Your learning dashboard"})).toBeVisible();
    }
  });
}

test("persists the selected theme on navigation and reload", async ({page}) => {
  await page.goto("/");
  await page.getByRole("button",{name:"Switch to dark theme"}).click();
  await page.reload();
  await expect(page.getByRole("button",{name:"Switch to light theme"})).toBeVisible();
  await expect(page.locator('meta[name="color-scheme"]')).toHaveAttribute("content","dark");
});

test("completes full Signature Jury Flow with live AI, Confidence Reflection, Cognitive Reasoning Map, Trace Replay, and Reset", async ({
  page,
}) => {
  await page.goto("/practice");

  // Voice button shows graceful unsupported/permission status without consuming turns
  await page.getByRole("button", { name: /^Voice$/i }).click();
  await expect(
    page.getByText(/Voice dictation is unavailable|Microphone permission denied|Listening/i),
  ).toBeVisible();
  await expect(page.getByText("Turn 0 / 3", { exact: true })).toBeVisible();

  // Turn 1: high confidence with linear search misconception -> Hint 1
  await page.getByLabel(/How confident are you/i).selectOption("quite");
  await page
    .getByLabel("Binary Search reasoning explanation")
    .fill("The target is at index 5 because Binary Search checks every element one by one.");
  await page.getByRole("button", { name: "Submit Attempt" }).click();

  await expect(page.getByText("Turn 1 / 3")).toBeVisible({ timeout: 25_000 });
  await expect(page.getByRole("heading", { name: "Hint 1 · Guided Discovery" })).toBeVisible();

  // Turn 2: repair reasoning -> Developing Understanding Report
  await page
    .getByLabel("Binary Search reasoning explanation")
    .fill(
      "low = 0, high = 8. Iteration 1: mid = 4, array[4] = 23, 31 > 23 so low = 5. Iteration 2: mid = 6, array[6] = 38, 31 < 38 so high = 5. Iteration 3: mid = 5, array[5] = 31, found at index 5. 3 middle elements inspected.",
    );
  await page.getByRole("button", { name: "Submit Attempt" }).click();

  await expect(page.getByRole("heading", { name: "Understanding Report" })).toBeVisible({
    timeout: 25_000,
  });
  await expect(page.getByText("Developing")).toBeVisible();

  // Inspect all report views: Reasoning Map, Repair History, Trace Replay, Session Timeline
  await expect(page.getByRole("heading", { name: "Cognitive Reasoning Map" })).toBeVisible();
  await page.getByRole("button", { name: "Repair history" }).click();
  await expect(page.getByRole("heading", { name: "Misconception repair history" })).toBeVisible();
  await page.getByRole("button", { name: "Trace replay" }).click();
  await expect(page.getByRole("heading", { name: "Reasoning replay" })).toBeVisible();
  await page.getByRole("button", { name: "Session timeline" }).click();
  await expect(page.getByText("Confidence reflection")).toBeVisible();
  await expect(page.getByText(/Quite confident/i)).toBeVisible();

  // Dashboard reflects completed run & Start New Run resets completely
  await page.goto("/dashboard");
  await expect(page.getByText("Completed").first()).toBeVisible();
  await page.getByRole("link", { name: "Open Understanding Report" }).click();
  await page.getByRole("button", { name: "Start New Run" }).click();
  await expect(page.getByText("Turn 0 / 3", { exact: true })).toBeVisible();
});

test("reveals authorized Show Solution playback without premature leakage and reports /api/health", async ({
  page,
  request,
}) => {
  const healthRes = await request.get("/api/health");
  expect(healthRes.ok()).toBe(true);
  const health = (await healthRes.json()) as { ok: boolean; providerConfigured: boolean };
  expect(health.ok).toBe(true);
  expect(typeof health.providerConfigured).toBe("boolean");

  await page.goto("/practice");
  await page.getByRole("button", { name: "Show Solution" }).click();
  await expect(page.getByRole("heading", { name: "Understanding Report" })).toBeVisible();
  await expect(page.locator(".report-outcome-label")).toContainText("Getting Started");
  await expect(page.getByRole("heading", { name: "Reasoning replay" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Iteration 1" })).toBeVisible();
  await page.locator(".playback-controls").getByRole("button", { name: "Next step" }).click();
  await expect(page.getByRole("heading", { name: "Iteration 2" })).toBeVisible();
});

test("separates Feature Guide chatbot cleanly from Learning Session turns, enforces security headers, and renders zero console errors", async ({
  page,
  request,
}) => {
  const consoleErrors: string[] = [];
  page.on("pageerror", (err) => consoleErrors.push(err.message));
  page.on("console", (msg) => {
    if (msg.type() === "error") consoleErrors.push(msg.text());
  });

  const homeRes = await request.get("/");
  expect(homeRes.headers()["x-content-type-options"]).toBe("nosniff");
  expect(homeRes.headers()["x-frame-options"]).toBe("DENY");

  await page.goto("/practice");

  // Open Ask TraceWise Feature Guide
  await page.getByRole("button", { name: /Ask TraceWise/i }).click();
  const drawer = page.getByRole("dialog", { name: "TraceWise Product & Feature Guide" });
  await expect(drawer).toBeVisible();

  // Ask a feature question via suggested chip
  await drawer.getByRole("button", { name: "How does the Trace Builder work?" }).click();
  await expect(drawer.getByRole("heading", { name: /Structured Trace Builder/i })).toBeVisible();

  // Ask a Binary Search tutoring question inside Feature Guide -> redirects cleanly without leaking or consuming turns
  await drawer.getByLabel("Ask a TraceWise product feature question").fill("What is array[4] for target 31?");
  await drawer.getByRole("button", { name: "Send guide question" }).click();
  await expect(drawer.getByText("ROUTE TO LEARNING SESSION")).toBeVisible();

  // Ask an unavailable feature question
  await drawer.getByLabel("Ask a TraceWise product feature question").fill("How do I create a login password?");
  await drawer.getByRole("button", { name: "Send guide question" }).click();
  await expect(drawer.getByText("NOT CURRENTLY AVAILABLE")).toBeVisible();

  // Click "Try it" on Structured Trace Builder card -> switches studio cleanly to Trace Table tab
  await drawer.getByRole("button", { name: "Try it" }).first().click();
  await expect(page).toHaveURL(/\/practice\?tab=table/);
  await expect(page.getByRole("button", { name: "Trace Table" })).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByText("Turn 0 / 3", { exact: true })).toBeVisible();

  await drawer.getByRole("button", { name: "Close Feature Guide" }).click();

  // Verify hero RangePlate O(log n) graph + Visualizer complexity cards
  await page.goto("/");
  await expect(page.getByText("COMPLEXITY // O(LOG N) vs O(N)")).toBeVisible();
  await page.goto("/visualizer");
  await expect(page.getByText("TIME COMPLEXITY GRAPH")).toBeVisible();
  await expect(page.getByText("SPACE COMPLEXITY PROFILE")).toBeVisible();
  expect(consoleErrors).toEqual([]);
});

test("opens step-by-step AI Question Explainer side panel on question select, syncs steps, and shows accurate graphs", async ({
  page,
}) => {
  await page.goto("/visualizer");

  // Setup & Side Explainer Bot are visible immediately
  await expect(page.getByRole("heading", { name: "Binary Search on Sorted Array" })).toBeVisible();
  const explainer = page.getByRole("complementary", { name: "Step-by-Step AI Question Explainer" });
  await expect(explainer).toBeVisible();
  await expect(explainer.getByText("STEP-BY-STEP EXPLAINER · LIVE")).toBeVisible();
  await expect(explainer.getByRole("button", { name: "Narrate All Steps" })).toBeVisible();

  // Clicking Step 2 inside the Side Explainer syncs AlgorithmVisualizer to Iteration 2
  await explainer.getByRole("button", { name: /Step 2 · Iteration 2/i }).click();
  await expect(page.getByText(/Iteration 2 of 3 · low=5, high=8, mid=6/i)).toBeVisible();

  // Ask the explainer about Complexity
  await explainer.getByRole("button", { name: "Why Time & Space?" }).click();
  await expect(explainer.getByText("ACCURATE COMPLEXITY BREAKDOWN")).toBeVisible();

  // Switch to #3 Koko Eating Bananas -> setup updates, Side Explainer resets open for #3, graph updates accurately
  await page.getByRole("button", { name: /#3 Koko Eating Bananas/i }).click();
  await expect(page.getByRole("heading", { name: "Koko Eating Bananas (Search Space)" })).toBeVisible();
  await expect(explainer.getByText("#3 Koko Eating Bananas (Search Space)")).toBeVisible();
  await expect(page.getByText("O(n log M) · Exact Input Scaling")).toBeVisible();
  await expect(page.getByText("Brute Speed Scan O(n·M)", { exact: true })).toBeVisible();
  await expect(page.getByText("44 ops", { exact: true })).toBeVisible();
  await expect(page.getByText("16 ops", { exact: true })).toBeVisible();
});
